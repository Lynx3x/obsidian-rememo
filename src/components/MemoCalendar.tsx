import React, { useCallback, useContext, useMemo, useState } from 'react';
import { moment } from 'obsidian';
import appContext from '../stores/appContext';
import { locationService } from '../services';
import utils from '../helpers/utils';
import { t } from '../translations/helper';
import '../less/memo-calendar.less';
import ArrowLeft from '../icons/arrow-left.svg?component';
import ArrowRight from '../icons/arrow-right.svg?component';

type CalLevel = 'month' | 'year' | 'years';
type MomentLike = ReturnType<typeof moment>;

const YEARS_PER_PAGE = 12;

interface Props {
  onClose: () => void;
}

/**
 * 日期日历弹层（2026-12-12）：
 * - 月视图：日格显示条数 + 热度底色；点某天 = 筛那一天
 * - 年视图：12 个月统计；点月份名 = 进月视图，点数字 = 筛整月
 * - 多年视图：年份统计；点年份 = 进年视图，点数字 = 筛整年
 * - 点标题逐级上升；‹ › 按层级翻页；筛选走与热力图相同的 duration 查询并收起日历
 */
const MemoCalendar: React.FC<Props> = ({ onClose }) => {
  const {
    memoState: { memos },
    settingsState: { settings },
    locationState: { query },
  } = useContext(appContext);
  const weekStart = settings.HeatMapStartDay === 'monday' ? 1 : 0;

  const [level, setLevel] = useState<CalLevel>('month');
  const [anchor, setAnchor] = useState(() => moment().startOf('month'));
  const [yearsPageStart, setYearsPageStart] = useState(() => Math.floor(moment().year() / YEARS_PER_PAGE) * YEARS_PER_PAGE);

  // 计数口径与统计行/热力图一致：排除回收站已删与旧评论
  const counts = useMemo(() => {
    const days = new Map<string, number>();
    const months = new Map<string, number>();
    const years = new Map<string, number>();
    for (const memo of memos) {
      if (memo.isDeleted || memo.linkId) continue;
      const timestamp = utils.getTimeStampByDate(memo.createdAt);
      if (!timestamp) continue;
      const date = moment(timestamp);
      const dayKey = date.format('YYYY-MM-DD');
      const monthKey = date.format('YYYY-MM');
      const yearKey = date.format('YYYY');
      days.set(dayKey, (days.get(dayKey) ?? 0) + 1);
      months.set(monthKey, (months.get(monthKey) ?? 0) + 1);
      years.set(yearKey, (years.get(yearKey) ?? 0) + 1);
    }
    return { days, months, years };
  }, [memos]);

  const duration = query.duration && query.duration.from < query.duration.to ? query.duration : null;

  const applyRange = useCallback(
    (from: MomentLike, to: MomentLike) => {
      if (!['/', '/recycle'].includes(locationService.getState().pathname)) {
        locationService.setPathname('/');
      }
      locationService.setFromAndToQuery(from.valueOf(), to.valueOf());
      onClose();
    },
    [onClose],
  );

  const applyDay = (day: MomentLike) => applyRange(day.clone().startOf('day'), day.clone().endOf('day'));
  const applyMonth = (year: number, monthIndex: number) => {
    const start = moment([year, monthIndex, 1]);
    applyRange(start, start.clone().endOf('month'));
  };
  const applyYear = (year: number) => {
    const start = moment([year, 0, 1]);
    applyRange(start, start.clone().endOf('year'));
  };

  const dayInRange = (day: MomentLike) => {
    if (!duration) return false;
    const start = day.clone().startOf('day').valueOf();
    const end = day.clone().endOf('day').valueOf();
    return end >= duration.from && start <= duration.to;
  };

  const monthInRange = (year: number, monthIndex: number) => {
    if (!duration) return false;
    const start = moment([year, monthIndex, 1]);
    return start.clone().endOf('month').valueOf() >= duration.from && start.valueOf() <= duration.to;
  };

  const yearInRange = (year: number) => {
    if (!duration) return false;
    const start = moment([year, 0, 1]);
    return start.clone().endOf('year').valueOf() >= duration.from && start.valueOf() <= duration.to;
  };

  const heatClass = (count: number, max: number): string =>
    count > 0 && max > 0 ? ` memo-cal-heat-${Math.min(4, Math.ceil((count / max) * 4))}` : '';

  const shiftPage = (dir: -1 | 1) => {
    if (level === 'month') {
      setAnchor((current) => current.clone().add(dir, 'month'));
    } else if (level === 'year') {
      setAnchor((current) => current.clone().add(dir, 'year'));
    } else {
      setYearsPageStart((current) => current + dir * YEARS_PER_PAGE);
    }
  };

  const handleTitleClick = () => {
    if (level === 'month') {
      setLevel('year');
    } else if (level === 'year') {
      setYearsPageStart(Math.floor(anchor.year() / YEARS_PER_PAGE) * YEARS_PER_PAGE);
      setLevel('years');
    }
  };

  const titleText =
    level === 'month'
      ? anchor.format('MMMM YYYY')
      : level === 'year'
        ? String(anchor.year())
        : `${yearsPageStart} – ${yearsPageStart + YEARS_PER_PAGE - 1}`;

  const renderMonthView = () => {
    const monthStart = anchor.clone().startOf('month');
    const monthPrefix = anchor.format('YYYY-MM');
    const daysInMonth = anchor.daysInMonth();
    let monthMax = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      monthMax = Math.max(monthMax, counts.days.get(`${monthPrefix}-${String(d).padStart(2, '0')}`) ?? 0);
    }
    const offset = (monthStart.day() - weekStart + 7) % 7;
    const cells: Array<MomentLike | null> = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(anchor.clone().date(d));
    while (cells.length < 42) cells.push(null);

    return (
      <>
        <div className="memo-cal-weekdays">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <span key={i}>{t('weekDaysShort')[(weekStart + i) % 7]}</span>
          ))}
        </div>
        <div className="memo-cal-days">
          {cells.map((day, idx) => {
            if (!day) {
              return <span key={`empty-${idx}`} className="memo-cal-day empty" />;
            }
            const count = counts.days.get(day.format('YYYY-MM-DD')) ?? 0;
            const classes = [
              'memo-cal-day',
              heatClass(count, monthMax),
              day.isSame(moment(), 'day') ? 'today' : '',
              dayInRange(day) ? 'in-range' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button type="button" key={day.format('YYYY-MM-DD')} className={classes} onClick={() => applyDay(day)}>
                <span className="memo-cal-day-num">{day.date()}</span>
                {count > 0 ? <span className="memo-cal-day-count">{count}</span> : null}
              </button>
            );
          })}
        </div>
      </>
    );
  };

  const renderYearView = () => {
    const year = anchor.year();
    const months = Array.from({ length: 12 }, (_, index) => {
      const key = moment([year, index, 1]).format('YYYY-MM');
      return {
        index,
        key,
        name: moment().month(index).format('MMM'),
        count: counts.months.get(key) ?? 0,
      };
    });
    const yearMax = Math.max(0, ...months.map((m) => m.count));

    return (
      <div className="memo-cal-tiles">
        {months.map((m) => {
          const classes = [
            'memo-cal-tile',
            heatClass(m.count, yearMax),
            monthInRange(year, m.index) ? 'in-range' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <div
              key={m.key}
              className={classes}
              onClick={() => {
                setAnchor(moment([year, m.index, 1]));
                setLevel('month');
              }}
            >
              <span className="memo-cal-tile-label">{m.name}</span>
              {m.count > 0 ? (
                <button
                  type="button"
                  className="memo-cal-tile-count"
                  title={t('Filter this month')}
                  onClick={(event) => {
                    event.stopPropagation();
                    applyMonth(year, m.index);
                  }}
                >
                  {m.count}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  const renderYearsView = () => {
    const years = Array.from({ length: YEARS_PER_PAGE }, (_, i) => {
      const year = yearsPageStart + i;
      return { year, count: counts.years.get(String(year)) ?? 0 };
    });
    const yearsMax = Math.max(0, ...years.map((y) => y.count));

    return (
      <div className="memo-cal-tiles">
        {years.map((item) => {
          const classes = ['memo-cal-tile', heatClass(item.count, yearsMax), yearInRange(item.year) ? 'in-range' : '']
            .filter(Boolean)
            .join(' ');
          return (
            <div
              key={item.year}
              className={classes}
              onClick={() => {
                setAnchor(moment([item.year, 0, 1]));
                setLevel('year');
              }}
            >
              <span className="memo-cal-tile-label">{item.year}</span>
              {item.count > 0 ? (
                <button
                  type="button"
                  className="memo-cal-tile-count"
                  title={t('Filter this year')}
                  onClick={(event) => {
                    event.stopPropagation();
                    applyYear(item.year);
                  }}
                >
                  {item.count}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="memo-calendar-popover">
      <div className="memo-cal-header">
        <button type="button" className="memo-cal-nav" onClick={() => shiftPage(-1)}>
          <ArrowLeft className="icon-img" />
        </button>
        <button type="button" className="memo-cal-title" onClick={handleTitleClick}>
          {titleText}
        </button>
        <button type="button" className="memo-cal-nav" onClick={() => shiftPage(1)}>
          <ArrowRight className="icon-img" />
        </button>
      </div>
      {level === 'month' ? renderMonthView() : level === 'year' ? renderYearView() : renderYearsView()}
    </div>
  );
};

export default MemoCalendar;
