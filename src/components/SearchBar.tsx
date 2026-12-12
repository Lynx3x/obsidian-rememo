import React, { useContext, useEffect, useRef } from 'react';
import { moment } from 'obsidian';
import appContext from '../stores/appContext';
import { locationService, queryService } from '../services';
import '../less/search-bar.less';
import Search from '../icons/search.svg?component';
import FilterIcon from '../icons/filter.svg?component';
import CalendarIcon from '../icons/calendar.svg?component';
import EditSvg from '../icons/edit.svg?component';
import Casino from '../icons/casino.svg?component';
import showRandomMemoDialog from './RandomMemoDialog';
import { t } from '../translations/helper';
import useToggle from '../hooks/useToggle';
import MemoCalendar from './MemoCalendar';
import showCreateQueryDialog from './CreateQueryDialog';

type Props = object;

export let searchBoxInput: HTMLInputElement;

const SearchBar: React.FC<Props> = () => {
  const {
    locationState: {
      query: { filter },
    },
    queryState: { queries },
  } = useContext(appContext);
  const [isSearchBarShow, toggleSearchbar] = useToggle(false);
  // 快速筛选面板 / 日历弹层都改为点击打开（悬停方案有 10px 断档，永远点不到）
  const [quickOpen, toggleQuick] = useToggle(false);
  const [calendarOpen, toggleCalendar] = useToggle(false);
  // 编辑模式：开时点任意快速筛选胶囊 = 编辑该检索式（替代每个胶囊塞一个铅笔钮）
  const [quickEditMode, toggleQuickEditMode] = useToggle(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // 快速筛选 = 检索式中「显示位置 = 快速筛选」的那些（含默认预置）
  const quickQueries = queries.filter((q) => q.showIn === 'quick');

  // 两个弹层共用：点组件外或 Esc 关闭
  useEffect(() => {
    if (!quickOpen && !calendarOpen) {
      return;
    }
    const closePanels = () => {
      toggleQuick(false);
      toggleCalendar(false);
      toggleQuickEditMode(false);
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        closePanels();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePanels();
      }
    };
    window.addEventListener('click', handleClickOutside, { capture: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClickOutside, { capture: true });
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [quickOpen, calendarOpen]);

  const handleTextQueryInput = (event: React.FormEvent<HTMLInputElement>) => {
    const text = event.currentTarget.value;
    if (!text.contains(' -time: ')) {
      locationService.setTextQuery(text);
      return;
    }

    const time = text.split(' -time: ')[1];
    const times = time.length > 10 ? time.match(/\d{4}-\d{2}-\d{2}/g) : null;
    if (times === null || times === undefined) {
      locationService.setTextQuery(text.split(' -time: ')[0]);
      return;
    }
    if (times.length === 1) {
      const startMoment = moment(times[0]);
      locationService.setTimeQuery({
        from: startMoment.startOf('day').valueOf(),
        to: startMoment.endOf('day').valueOf(),
      });
    } else if (times.length === 2) {
      const startMoment = moment(times[0]);
      const endMoment = moment(times[1]);
      locationService.setTimeQuery({
        from: startMoment.startOf('day').valueOf(),
        to: endMoment.endOf('day').valueOf(),
      });
    }
    locationService.setTextQuery(text.split(' -time: ')[0]);
    return;
  };

  const mouseIn = () => {
    toggleSearchbar(true);
  };

  const mouseOut = () => {
    toggleSearchbar(false);
  };

  const handleQuickItemClick = (queryId: string) => {
    if (quickEditMode) {
      // 编辑模式：点谁编辑谁
      toggleQuick(false);
      toggleQuickEditMode(false);
      showCreateQueryDialog(queryId);
      return;
    }
    // 随机访问检索式：直接在该范围里抽一张，不改变当前列表筛选
    const quickQuery = queryService.getQueryById(queryId);
    if (quickQuery?.random) {
      let filters: Filter[] | undefined;
      try {
        const parsed: unknown = JSON.parse(quickQuery.querystring);
        if (Array.isArray(parsed)) filters = parsed as Filter[];
      } catch {
        // 无效 querystring 时按全局随机处理
      }
      showRandomMemoDialog({ title: quickQuery.title, filters });
      toggleQuick(false);
      return;
    }
    // 与侧栏检索式同一条路径：激活/取消 = 设置/清空当前 filter
    if (filter === queryId) {
      locationService.setMemoFilter('');
    } else {
      locationService.setMemoFilter(queryId);
    }
    toggleQuick(false);
  };

  const handleQuickBtnClick = () => {
    const next = !quickOpen;
    toggleQuick(next);
    if (next) {
      toggleCalendar(false);
    } else {
      toggleQuickEditMode(false);
    }
  };

  const handleCalendarBtnClick = () => {
    const next = !calendarOpen;
    toggleCalendar(next);
    if (next) {
      toggleQuick(false);
    }
  };

  return (
    <div className="search-bar-container" ref={wrapperRef}>
      <div className="search-bar-inputer">
        <Search className="icon-img" />
        <input
          className="text-input"
          type="text"
          onMouseOver={mouseIn}
          onMouseOut={mouseOut}
          placeholder={isSearchBarShow ? t('Type Here') : ''}
          onChange={handleTextQueryInput}
        />
      </div>
      <button
        type="button"
        className={`search-tool-btn${quickOpen ? ' active' : ''}`}
        title={t('Quick filter')}
        onClick={handleQuickBtnClick}
      >
        <FilterIcon className="icon-img" />
      </button>
      <button
        type="button"
        className={`search-tool-btn${calendarOpen ? ' active' : ''}`}
        title={t('Calendar')}
        onClick={handleCalendarBtnClick}
      >
        <CalendarIcon className="icon-img" />
      </button>

      {quickOpen && (
        <div className="quickly-action-wrapper">
          <div className="quickly-action-container">
            <div className="quick-panel-header">
              <p className="title-text">{quickEditMode ? t('EDIT QUERY') : t('Quick filter')}</p>
              <div className="quick-panel-actions">
                <button
                  type="button"
                  className={`quick-icon-btn${quickEditMode ? ' active' : ''}`}
                  title={t('EDIT QUERY')}
                  onClick={() => toggleQuickEditMode(!quickEditMode)}
                >
                  <EditSvg className="icon-img" />
                </button>
                <button
                  type="button"
                  className="quick-icon-btn"
                  title={t('CREATE QUERY')}
                  onClick={() => {
                    toggleQuick(false);
                    showCreateQueryDialog(undefined, 'quick');
                  }}
                >
                  +
                </button>
              </div>
            </div>
            <div className={`quick-items${quickEditMode ? ' edit-mode' : ''}`}>
              {quickQueries.map((q) => (
                <button
                  type="button"
                  key={q.id}
                  className={`quick-item${filter === q.id ? ' selected' : ''}`}
                  title={quickEditMode ? t('EDIT QUERY') : undefined}
                  onClick={() => handleQuickItemClick(q.id)}
                >
                  {q.random ? <Casino className="icon-img" /> : null}
                  {q.title}
                </button>
              ))}
              {quickQueries.length === 0 && <p className="quick-empty">{t('No quick filters yet')}</p>}
            </div>
          </div>
        </div>
      )}

      {calendarOpen && <MemoCalendar onClose={() => toggleCalendar(false)} />}
    </div>
  );
};

export default SearchBar;
