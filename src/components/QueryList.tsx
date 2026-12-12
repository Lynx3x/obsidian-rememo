import React, { useContext, useEffect } from 'react';
import appContext from '../stores/appContext';
import useToggle from '../hooks/useToggle';
import useLoading from '../hooks/useLoading';
import Only from './common/OnlyWhen';
import utils from '../helpers/utils';
import { locationService, queryService } from '../services';
import showCreateQueryDialog from './CreateQueryDialog';
import showRandomMemoDialog from './RandomMemoDialog';
import '../less/query-list.less';
import More from '../icons/more.svg?component';
import MoreWhite from '../icons/more-white.svg?component';
import FilterIcon from '../icons/filter.svg?component';
import Casino from '../icons/casino.svg?component';
import { Notice } from 'obsidian';
import { t } from '../translations/helper';

type Props = object;

const QueryList: React.FC<Props> = () => {
  const {
    queryState: { queries },
    locationState: {
      query: { filter },
    },
  } = useContext(appContext);
  const loadingState = useLoading();
  // 侧栏只列 showIn='sidebar' 的检索式；'quick' 的活在搜索框旁快速筛选面板（2026-12-12）
  const sortedQueries = queries
    .filter((q) => (q.showIn ?? 'sidebar') === 'sidebar')
    .sort((a, b) => utils.getTimeStampByDate(b.createdAt) - utils.getTimeStampByDate(a.createdAt))
    .sort((a, b) => utils.getTimeStampByDate(b.pinnedAt ?? 0) - utils.getTimeStampByDate(a.pinnedAt ?? 0));

  useEffect(() => {
    queryService
      .getMyAllQueries()
      .catch(() => {
        // do nth
      })
      .finally(() => {
        loadingState.setFinish();
      });
  }, []);

  return (
    <div className="queries-wrapper">
      <p className="title-text">
        <span className="normal-text">{t('QUERY')}</span>
        <button type="button" className="btn" onClick={() => showCreateQueryDialog()}>
          +
        </button>
      </p>
      <Only when={loadingState.isSucceed && sortedQueries.length === 0}>
        <div className="create-query-btn-container">
          <button type="button" className="btn" onClick={() => showCreateQueryDialog()}>
            {t('CREATE FILTER')}
          </button>
        </div>
      </Only>
      <div className="queries-container">
        {sortedQueries.map((q) => {
          return <QueryItemContainer key={q.id} query={q} isActive={q.id === filter} />;
        })}
      </div>
    </div>
  );
};

interface QueryItemContainerProps {
  query: Model.Query;
  isActive: boolean;
}

const QueryItemContainer: React.FC<QueryItemContainerProps> = (props: QueryItemContainerProps) => {
  const { query, isActive } = props;
  const [showActionBtns, toggleShowActionBtns] = useToggle(false);
  const [showConfirmDeleteBtn, toggleConfirmDeleteBtn] = useToggle(false);

  const handleQueryClick = () => {
    // 随机访问检索式：直接在该范围里抽一张，不改变当前列表筛选
    if (query.random) {
      let filters: Filter[] | undefined;
      try {
        const parsed: unknown = JSON.parse(query.querystring);
        if (Array.isArray(parsed)) filters = parsed as Filter[];
      } catch {
        // 无效 querystring 时按全局随机处理
      }
      showRandomMemoDialog({ title: query.title, filters });
      return;
    }
    if (isActive) {
      locationService.setMemoFilter('');
    } else {
      locationService.setMemoFilter(query.id);
    }
  };

  const handleShowActionBtnClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    toggleShowActionBtns();
  };

  const handleActionBtnContainerMouseLeave = () => {
    toggleShowActionBtns(false);
  };

  const handleDeleteMemoClick = async (event: React.MouseEvent) => {
    event.stopPropagation();

    if (showConfirmDeleteBtn) {
      try {
        await queryService.deleteQuery(query.id);
      } catch (error: unknown) {
        new Notice(error.message);
      }
    } else {
      toggleConfirmDeleteBtn();
    }
  };

  const handleEditQueryBtnClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    showCreateQueryDialog(query.id);
  };

  const handlePinQueryBtnClick = async (event: React.MouseEvent) => {
    event.stopPropagation();

    try {
      const pinnedAt = query.pinnedAt
        ? await queryService.unpinQuery(query.id)
        : await queryService.pinQuery(query.id);
      queryService.editQuery({
        ...query,
        pinnedAt,
      });
    } catch {
      // do nth
    }
  };

  const handleDeleteBtnMouseLeave = () => {
    toggleConfirmDeleteBtn(false);
  };

  return (
    <>
      <div
        className={`query-item-container ${isActive ? 'active' : ''}`}
        onClick={handleQueryClick}
        title={query.random ? t('Random memo') : undefined}
      >
        <div className="query-text-container">
          {/* 漏斗=筛选列表；骰子=随机访问（井号留给标签，避免混淆） */}
          <span className="icon-text">
            {query.random ? <Casino className="icon-img" /> : <FilterIcon className="icon-img" />}
          </span>
          <span className="query-text">{query.title}</span>
        </div>
        <div className="btns-container">
          <button type="button" className="action-btn toggle-btn" onClick={handleShowActionBtnClick}>
            {isActive ? <MoreWhite /> : <More />}
          </button>
          <div
            className={`action-btns-wrapper ${showActionBtns ? '' : 'hidden'}`}
            onMouseLeave={handleActionBtnContainerMouseLeave}
          >
            <div className="action-btns-container">
              <button type="button" className="btn" onClick={handlePinQueryBtnClick}>
                {query.pinnedAt ? t('UNPIN') : t('PIN')}
              </button>
              <button type="button" className="btn" onClick={handleEditQueryBtnClick}>
                {t('EDIT')}
              </button>
              <button
                type="button"
                className={`btn delete-btn ${showConfirmDeleteBtn ? 'final-confirm' : ''}`}
                onClick={handleDeleteMemoClick}
                onMouseLeave={handleDeleteBtnMouseLeave}
              >
                {showConfirmDeleteBtn ? t('CONFIRM！') : t('DELETE')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default QueryList;
