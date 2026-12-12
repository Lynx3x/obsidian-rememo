import React, { useContext } from 'react';
import appContext from '../stores/appContext';
import { locationService, queryService } from '../services';
import { getTextWithMemoType } from '../helpers/filter';
import '../less/memo-filter.less';
import { moment } from 'obsidian';
import { t } from '../translations/helper';

type FilterProps = object;

const MemoFilter: React.FC<FilterProps> = () => {
  const {
    locationState: { query },
  } = useContext(appContext);

  const { tag: tagQuery, duration, type: memoType, text: textQuery, filter } = query;

  const queryFilter = queryService.getQueryById(filter);
  const showFilter = Boolean(
    tagQuery || (duration && duration.from < duration.to) || memoType || textQuery || queryFilter,
  );

  return (
    <div className={`filter-query-container ${showFilter ? '' : 'hidden'}`}>
      <div className="filter-query">
        <span className="tip-text">{t('FILTER')}: </span>
        <div
          className={'filter-item-container ' + (queryFilter ? '' : 'hidden')}
          onClick={() => {
            locationService.setMemoFilter('');
          }}
        >
          <span className="icon-text">🔖</span> {queryFilter?.title}
        </div>
        <div
          className={'filter-item-container ' + (tagQuery ? '' : 'hidden')}
          onClick={() => {
            locationService.setTagQuery('');
          }}
        >
          <span className="icon-text">🏷️</span> {tagQuery}
        </div>
        <div
          className={'filter-item-container ' + (memoType ? '' : 'hidden')}
          onClick={() => {
            locationService.setMemoTypeQuery('');
          }}
        >
          <span className="icon-text">📦</span> {getTextWithMemoType(memoType as MemoSpecType)}
        </div>
        {duration && duration.from < duration.to ? (
          <div
            className="filter-item-container"
            onClick={() => {
              locationService.setFromAndToQuery(0, 0);
            }}
          >
            {/* 结束时间存的是当天 23:59:59，显示不能再 +1 天（旧 bug：单日筛选显示成两天） */}
            <span className="icon-text">🗓️</span> {moment(duration.from, 'x').format('YYYY/MM/DD')}
            {!moment(duration.from, 'x').isSame(moment(duration.to, 'x'), 'day') ? (
              <> {t('to')} {moment(duration.to, 'x').format('YYYY/MM/DD')}</>
            ) : null}
          </div>
        ) : null}
        <div
          className={'filter-item-container ' + (textQuery ? '' : 'hidden')}
          onClick={() => {
            locationService.setTextQuery('');
          }}
        >
          <span className="icon-text">🔍</span> {textQuery}
        </div>
      </div>
    </div>
  );
};

export default MemoFilter;
