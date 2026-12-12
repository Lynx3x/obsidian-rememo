import React, { memo, useCallback, useEffect, useState } from 'react';
import { memoService, queryService } from '../services';
import {
  checkShouldShowMemoWithFilters,
  filterConsts,
  getDefaultFilter,
  getDefaultQueryTitle,
  relationConsts,
  relativeDateModes,
} from '../helpers/filter';
import useLoading from '../hooks/useLoading';
import { showDialog } from './Dialog';
import Selector from './common/Selector';
import '../less/create-query-dialog.less';
import { Notice } from 'obsidian';
import Close from '../icons/close.svg?component';
import CalendarSvg from '../icons/calendar.svg?component';
import { t } from '../translations/helper';

interface Props extends DialogProps {
  queryId?: string;
  /** 新建时的默认显示位置（从快筛面板进来默认 quick） */
  defaultShowIn?: 'sidebar' | 'quick';
}

const CreateQueryDialog: React.FC<Props> = (props: Props) => {
  const { destroy, queryId, defaultShowIn } = props;

  const [title, setTitle] = useState<string>('');
  const [filters, setFilters] = useState<Filter[]>([]);
  // 显示位置：侧栏检索式列表 / 搜索框旁快速筛选面板（2026-12-12）
  const [showIn, setShowIn] = useState<'sidebar' | 'quick'>(defaultShowIn ?? 'sidebar');
  // 打开方式：false = 筛选列表；true = 在该检索范围内随机抽一张
  const [random, setRandom] = useState(false);
  const [showConfirmDeleteBtn, setShowConfirmDeleteBtn] = useState(false);
  const requestState = useLoading(false);

  const shownMemoLength = memoService.getState().memos.filter((memo) => {
    return checkShouldShowMemoWithFilters(memo, filters);
  }).length;

  useEffect(() => {
    const queryTemp = queryService.getQueryById(queryId ?? '');
    if (queryTemp) {
      setTitle(queryTemp.title);
      setShowIn(queryTemp.showIn === 'quick' ? 'quick' : 'sidebar');
      setRandom(queryTemp.random === true);
      const temp = JSON.parse(queryTemp.querystring);
      if (Array.isArray(temp)) {
        setFilters(temp);
      }
    }
  }, [queryId]);

  const handleTitleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setTitle(text);
  };

  // 标题留空 = 按条件自动生成（不必每次手写）
  const generatedTitle = getDefaultQueryTitle(filters);

  const handleSaveBtnClick = async () => {
    if (filters.length === 0) {
      new Notice(t('FILTER CANNOT BE NULL!'));
      return;
    }
    const finalTitle = title.trim() || generatedTitle;
    if (!finalTitle) {
      new Notice(t('TITLE CANNOT BE NULL!'));
      return;
    }

    try {
      if (queryId) {
        const editedQuery = await queryService.updateQuery(queryId, finalTitle, JSON.stringify(filters), showIn, random);
        queryService.editQuery(editedQuery);
        void queryService.getMyAllQueries();
      } else {
        const query = await queryService.createQuery(finalTitle, JSON.stringify(filters), showIn, random);
        queryService.pushQuery(query);
        void queryService.getMyAllQueries();
      }
    } catch (error: unknown) {
      new Notice(error.message);
    }
    destroy();
  };

  const handleDeleteBtnClick = async () => {
    if (!queryId) return;
    if (!showConfirmDeleteBtn) {
      setShowConfirmDeleteBtn(true);
      return;
    }
    try {
      await queryService.deleteQuery(queryId);
      destroy();
    } catch (error: unknown) {
      new Notice((error as Error).message);
    }
  };

  const handleAddFilterBenClick = () => {
    if (filters.length > 0) {
      const lastFilter = filters[filters.length - 1];
      // DATE：区间看起止日期、相对日期无需填值；其他类型看 value
      const unfinished =
        lastFilter.type === 'DATE'
          ? lastFilter.value.operator === 'RANGE'
            ? !lastFilter.value.from && !lastFilter.value.to
            : relativeDateModes.some((m) => m.value === lastFilter.value.operator)
              ? false
              : lastFilter.value.value === ''
          : lastFilter.value.value === '';
      if (unfinished) {
        new Notice(t('Please finish the last filter setting first'));
        return;
      }
    }

    setFilters([...filters, getDefaultFilter()]);
  };

  const handleFilterChange = useCallback((index: number, filter: Filter) => {
    setFilters((filters) => {
      const temp = [...filters];
      temp[index] = filter;
      return temp;
    });
  }, []);

  const handleFilterRemove = useCallback((index: number) => {
    setFilters((filters) => {
      const temp = filters.filter((_, i) => i !== index);
      return temp;
    });
  }, []);

  return (
    <>
      <div className="dialog-header-container">
        <p className="title-text">
          <span className="icon-text">🔖</span>
          {queryId ? t('EDIT QUERY') : t('CREATE QUERY')}
        </p>
        <button className="btn close-btn" onClick={destroy}>
          <Close className="icon-img" />
        </button>
      </div>
      <div className="dialog-content-container">
        <div className="form-item-container input-form-container">
          <span className="normal-text">{t('TITLE')}</span>
          <input
            className="title-input"
            type="text"
            value={title}
            placeholder={generatedTitle}
            onChange={handleTitleInputChange}
          />
        </div>
        <div className="form-item-container input-form-container show-in-row">
          <span className="normal-text">{t('Display in')}</span>
          <Selector
            className="show-in-selector"
            dataSource={[
              { text: t('Sidebar'), value: 'sidebar' },
              { text: t('Quick filter'), value: 'quick' },
            ]}
            value={showIn}
            handleValueChanged={(value) => setShowIn(value === 'quick' ? 'quick' : 'sidebar')}
          />
        </div>
        <div className="form-item-container input-form-container show-in-row">
          <span className="normal-text">{t('Open mode')}</span>
          <Selector
            className="show-in-selector"
            dataSource={[
              { text: t('Filter list'), value: 'list' },
              { text: t('Random memo'), value: 'random' },
            ]}
            value={random ? 'random' : 'list'}
            handleValueChanged={(value) => setRandom(value === 'random')}
          />
        </div>
        <div className="form-item-container filter-form-container">
          <span className="normal-text">{t('FILTER')}</span>
          <div className="filters-wrapper">
            {filters.map((f, index) => {
              return (
                <MemoFilterInputer
                  key={index}
                  index={index}
                  filter={f}
                  handleFilterChange={handleFilterChange}
                  handleFilterRemove={handleFilterRemove}
                />
              );
            })}
            <div className="create-filter-btn" onClick={handleAddFilterBenClick}>
              {t('ADD FILTER TERMS')}
            </div>
          </div>
        </div>
      </div>
      <div className="dialog-footer-container">
        <div></div>
        <div className="btns-container">
          <span className={`tip-text ${filters.length === 0 && 'hidden'}`}>
            {t('MATCH')} Memo <strong>{shownMemoLength}</strong> {t('TIMES')}
          </span>
          {queryId ? (
            <button
              type="button"
              className={`btn delete-btn ${showConfirmDeleteBtn ? 'final-confirm' : ''}`}
              onClick={handleDeleteBtnClick}
            >
              {showConfirmDeleteBtn ? t('CONFIRM！') : t('DELETE')}
            </button>
          ) : null}
          <button className={`btn save-btn ${requestState.isLoading ? 'requesting' : ''}`} onClick={handleSaveBtnClick}>
            SAVE
          </button>
        </div>
      </div>
    </>
  );
};

interface MemoFilterInputerProps {
  index: number;
  filter: Filter;
  handleFilterChange: (index: number, filter: Filter) => void;
  handleFilterRemove: (index: number) => void;
}

const FilterInputer: React.FC<MemoFilterInputerProps> = (props: MemoFilterInputerProps) => {
  const { index, filter, handleFilterChange, handleFilterRemove } = props;
  const { type } = filter;
  const [inputElements, setInputElements] = useState<JSX.Element>(<></>);

  // 新版日期条件：区间 / 今天 / 最近7天 / 本月（operator 直接存模式）；老的 nldates 文本条件沿用旧 UI
  const isLegacyDate = type === 'DATE' && !relativeDateModes.some((m) => m.value === filter.value.operator);

  useEffect(() => {
    let operatorElement = <></>;
    if (type === 'DATE' && !isLegacyDate) {
      operatorElement = (
        <Selector
          className="date-mode-selector"
          dataSource={relativeDateModes}
          value={filter.value.operator}
          handleValueChanged={handleDateModeChange}
        />
      );
    } else if (Object.keys(filterConsts).includes(filter.type)) {
      operatorElement = (
        <Selector
          className="operator-selector"
          dataSource={Object.values(filterConsts[filter.type].operators)}
          value={filter.value.operator}
          handleValueChanged={handleOperatorChange}
        />
      );
    }

    let valueElement = <></>;
    switch (type) {
      case 'TYPE': {
        valueElement = (
          <Selector
            className="value-selector"
            dataSource={filterConsts['TYPE'].values}
            value={filter.value.value}
            handleValueChanged={handleValueChange}
          />
        );
        break;
      }
      case 'TAG': {
        valueElement = (
          <Selector
            className="value-selector"
            dataSource={[...memoService.getState().tags].sort().map((tagName) => {
              return { text: tagName, value: tagName };
            })}
            value={filter.value.value}
            handleValueChanged={handleValueChange}
          />
        );
        break;
      }
      case 'TEXT': {
        valueElement = (
          <input
            type="text"
            className="value-inputer"
            value={filter.value.value}
            onChange={(event) => {
              handleValueChange(event.target.value);
              event.target.focus();
            }}
          />
        );
        break;
      }
      case 'DATE': {
        if (filter.value.operator === 'RANGE') {
          valueElement = (
            <div className="date-range-container">
              {/* 原生日历指示器的位置随主题/UA 飘（可能压到日期文字上）：隐藏它，自己画右侧日历钮 */}
              <span className="date-input-wrapper">
                <input
                  type="date"
                  className="date-input"
                  value={filter.value.from ?? ''}
                  onChange={(event) => handleDateRangeChange('from', event.target.value)}
                />
                <span
                  className="date-pick-btn"
                  role="button"
                  onClick={(event) => {
                    const input = event.currentTarget.parentElement?.querySelector(
                      'input[type="date"]',
                    ) as HTMLInputElement | null;
                    input?.showPicker?.();
                  }}
                >
                  <CalendarSvg className="icon-img" />
                </span>
              </span>
              <span className="date-range-sep">{t('to')}</span>
              <span className="date-input-wrapper">
                <input
                  type="date"
                  className="date-input"
                  value={filter.value.to ?? ''}
                  onChange={(event) => handleDateRangeChange('to', event.target.value)}
                />
                <span
                  className="date-pick-btn"
                  role="button"
                  onClick={(event) => {
                    const input = event.currentTarget.parentElement?.querySelector(
                      'input[type="date"]',
                    ) as HTMLInputElement | null;
                    input?.showPicker?.();
                  }}
                >
                  <CalendarSvg className="icon-img" />
                </span>
              </span>
            </div>
          );
        } else if (isLegacyDate) {
          valueElement = (
            <input
              type="text"
              className="value-inputer"
              value={filter.value.value}
              onChange={(event) => {
                handleValueChange(event.target.value);
                event.target.focus();
              }}
            />
          );
        }
        // 相对日期（今天/最近7天/本月）不需要额外值输入
        break;
      }
    }

    setInputElements(
      <>
        {operatorElement}
        {valueElement}
      </>,
    );
  }, [type, filter]);

  const handleRelationChange = useCallback(
    (value: string) => {
      if (['AND', 'OR'].includes(value)) {
        handleFilterChange(index, {
          ...filter,
          relation: value as MemoFilterRalation,
        });
      }
    },
    [filter],
  );

  const handleTypeChange = useCallback(
    (value: string) => {
      if (filter.type !== value) {
        if (value === 'DATE') {
          // 新建日期条件 = 起止区间
          handleFilterChange(index, {
            ...filter,
            type: 'DATE',
            value: { operator: 'RANGE', value: '', from: '', to: '' },
          });
          return;
        }
        const ops = Object.values(filterConsts[value as FilterType].operators);
        handleFilterChange(index, {
          ...filter,
          type: value as FilterType,
          value: {
            operator: ops[0].value,
            value: '',
          },
        });
      }
    },
    [filter],
  );

  const handleDateRangeChange = useCallback(
    (key: 'from' | 'to', value: string) => {
      handleFilterChange(index, {
        ...filter,
        value: {
          ...filter.value,
          operator: 'RANGE',
          [key]: value,
        },
      });
    },
    [filter],
  );

  const handleDateModeChange = useCallback(
    (value: string) => {
      handleFilterChange(index, {
        ...filter,
        value: { operator: value, value: '', from: '', to: '' },
      });
    },
    [filter],
  );

  const handleOperatorChange = useCallback(
    (value: string) => {
      handleFilterChange(index, {
        ...filter,
        value: {
          ...filter.value,
          operator: value,
        },
      });
    },
    [filter],
  );

  const handleValueChange = useCallback(
    (value: string) => {
      handleFilterChange(index, {
        ...filter,
        value: {
          ...filter.value,
          value,
        },
      });
    },
    [filter],
  );

  const handleRemoveBtnClick = () => {
    handleFilterRemove(index);
  };

  return (
    <div className="memo-filter-input-wrapper">
      {index > 0 ? (
        <Selector
          className="relation-selector"
          dataSource={relationConsts}
          value={filter.relation}
          handleValueChanged={handleRelationChange}
        />
      ) : null}
      <Selector
        className="type-selector"
        dataSource={Object.values(filterConsts)}
        value={filter.type}
        handleValueChanged={handleTypeChange}
      />

      {inputElements}
      {/*<img className="remove-btn" src={close} onClick={handleRemoveBtnClick} />*/}
      <Close className="remove-btn" onClick={handleRemoveBtnClick} />
    </div>
  );
};

const MemoFilterInputer: React.FC<MemoFilterInputerProps> = memo(FilterInputer);

export default function showCreateQueryDialog(queryId?: string, defaultShowIn?: 'sidebar' | 'quick'): void {
  showDialog(
    {
      className: 'create-query-dialog',
    },
    CreateQueryDialog,
    { queryId, defaultShowIn },
  );
}
