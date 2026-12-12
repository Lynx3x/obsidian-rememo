import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MEMO_LINK_REG } from '../helpers/consts';
import { refPreview } from '../helpers/memoLink';
import utils from '../helpers/utils';
import { globalStateService, memoService } from '../services';
import { formatMemoContent } from './Memo';
import showDeleteMemoDialog from './DeleteMemoDialog';
import { showDialog } from './Dialog';
import appStore from '../stores/appStore';
import '../less/memo-card-dialog.less';
import { Notice, Platform } from 'obsidian';
import Close from '../icons/close.svg?component';
import Edit from '../icons/edit.svg?component';
import DeleteIcon from '../icons/delete.svg?component';
import { t } from '../translations/helper';
import MemoImage from './MemoImage';
import { MEMOS_VIEW_TYPE } from '../constants';

// import Share from "*.svg?component";

interface LinkedMemo extends FormattedMemo {
  dateStr: string;
}

// 弹窗内双链点击：解析 a.internal-link 的 data-href，用来源日记路径作为解析上下文；
// 跳转前先关掉弹窗——它是挂到 body 的全屏浮层，不关会跟着用户飘到新标签页上
function tryOpenInternalLink(e: React.MouseEvent, sourcePath: string, closeDialog?: () => void): boolean {
  const anchor = e.target instanceof Element ? e.target.closest('a.internal-link') : null;
  if (!anchor) {
    return false;
  }
  e.preventDefault();
  const linkText = anchor.getAttribute('data-href');
  if (linkText) {
    closeDialog?.();
    const { workspace } = appStore.getState().dailyNotesState.app;
    void workspace.openLinkText(linkText, sourcePath, !Platform.isMobile);
  }
  return true;
}

interface Props extends DialogProps {
  memo: Model.Memo;
}

const MemoCardDialog: React.FC<Props> = (props: Props) => {
  const { destroy } = props;
  // 时间格式开关：HH:mm 模式不带秒（纯渲染；弹窗每次打开重读设置）
  const showSeconds = appStore.getState().settingsState.settings.TimeFormat !== 'HH:mm';
  const [memo, setMemo] = useState<FormattedMemo>({
    ...props.memo,
    createdAtStr: utils.getDateTimeString(props.memo.createdAt, showSeconds),
  });
  const [linkMemos, setLinkMemos] = useState<LinkedMemo[]>([]);
  const [linkedMemos, setLinkedMemos] = useState<LinkedMemo[]>([]);
  // 评论区排序：默认倒序（最新在上），可切正序
  const [refSortOrder, setRefSortOrder] = useState<'desc' | 'asc'>('desc');

  // 浮窗是挂到 body 的全屏层：用户切到非 Memos 视图（含双链跳走）时自动关闭，
  // 避免它跟着飘到别的标签页上——这个窗只属于 Memo 插件视图。
  useEffect(() => {
    const { workspace } = appStore.getState().dailyNotesState.app;
    const handleActiveLeafChange = () => {
      const view = workspace.getMostRecentLeaf()?.view;
      if (view && view.getViewType() !== MEMOS_VIEW_TYPE) {
        destroy();
      }
    };
    const ref = workspace.on('active-leaf-change', handleActiveLeafChange);
    return () => workspace.offref(ref);
  }, [destroy]);

  const sortedLinkedMemos = useMemo(() => {
    const items = [...linkedMemos];
    items.sort((a, b) => {
      const diff = utils.getTimeStampByDate(b.createdAt) - utils.getTimeStampByDate(a.createdAt);
      return refSortOrder === 'asc' ? -diff : diff;
    });
    return items;
  }, [linkedMemos, refSortOrder]);

  useEffect(() => {
    const fetchLinkedMemos = async () => {
      try {
        const linkMemos: LinkedMemo[] = [];
        const matchedArr = [...memo.content.matchAll(MEMO_LINK_REG)];
        for (const matchRes of matchedArr) {
          if (matchRes && matchRes.length === 3) {
            const id = matchRes[2];
            const memoTemp = memoService.getMemoByLinkTarget(id);
            if (memoTemp) {
              linkMemos.push({
                ...memoTemp,
                createdAtStr: utils.getDateTimeString(memoTemp.createdAt, showSeconds),
                dateStr: utils.getDateString(memoTemp.createdAt),
              });
            }
          }
        }
        setLinkMemos([...linkMemos]);

        const linkedMemos = memoService.getLinkedMemos(memo);
        setLinkedMemos(
          linkedMemos.map((m) => ({
            ...m,
            createdAtStr: utils.getDateTimeString(m.createdAt, showSeconds),
            dateStr: utils.getDateString(m.createdAt),
          })),
        );
      } catch {
        // do nth
      }
    };

    void fetchLinkedMemos();
  }, [memo.id]);

  const handleMemoContentClick = useCallback(async (e: React.MouseEvent) => {
    if (tryOpenInternalLink(e, memo.path ?? '', destroy)) {
      return;
    }
    const targetEl = e.target as HTMLElement;

    if (targetEl.className === 'memo-link-text') {
      const nextMemoId = targetEl.dataset?.value;
      const memoTemp = memoService.getMemoByLinkTarget(nextMemoId ?? '');

      if (memoTemp) {
        const nextMemo = {
          ...memoTemp,
          // 补 showSeconds（2026-09-10 修复漏网）：链式跳转后的浮窗时间此前恒带秒；事件时直读最新设置
          createdAtStr: utils.getDateTimeString(
            memoTemp.createdAt,
            appStore.getState().settingsState.settings.TimeFormat !== 'HH:mm',
          ),
        };
        setLinkMemos([]);
        setLinkedMemos([]);
        setMemo(nextMemo);
      } else {
        new Notice(t('No memo found'));
        targetEl.classList.remove('memo-link-text');
      }
    }
  }, [memo.path, destroy]);

  const handleLinkedMemoClick = useCallback((memo: FormattedMemo) => {
    setLinkMemos([]);
    setLinkedMemos([]);
    setMemo(memo);
  }, []);

  const handleEditMemoBtnClick = useCallback(() => {
    props.destroy();
    globalStateService.setEditMemoId(memo.id);
  }, [memo.id]);

  // P3c：浮窗内删除当前 memo（软删 → 回收站）；两击确认（第一击进入确认态，2.5s 自动复位）
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleDeleteMemoClick = useCallback(async () => {
    // 被评论（引用）的 memo：先弹确认窗，说明悬空引用并提供关联删除
    const linked = memoService.getLinkedMemos(memo);
    if (linked.length > 0) {
      setShowConfirmDelete(false);
      showDeleteMemoDialog(memo, linked, () => {
        if (globalStateService.getState().editMemoId === memo.id) {
          globalStateService.setEditMemoId('');
        }
        props.destroy();
      });
      return;
    }
    if (!showConfirmDelete) {
      setShowConfirmDelete(true);
      if (deleteTimerRef.current) window.clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = window.setTimeout(() => setShowConfirmDelete(false), 2500);
      return;
    }
    try {
      // 回收站总开关：关 = 删除直接永久删（title 提示文字同步切换，见渲染处）
      if (appStore.getState().settingsState.settings.EnableRecycleBin) {
        await memoService.hideMemoById(memo.id, memo.hasId, memo.path);
      } else {
        await memoService.deleteMemoById(memo.id, memo.hasId, memo.path);
      }
      if (globalStateService.getState().editMemoId === memo.id) {
        globalStateService.setEditMemoId('');
      }
      props.destroy();
    } catch (error: unknown) {
      new Notice(error?.message ?? error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 依赖只需 memo 与确认态：props 与各服务是稳定引用，列入会让回调每次渲染重建
  }, [memo, showConfirmDelete]);

  return (
    <div className="memo-card-container">
      <div className="header-container">
        <p className="time-text">{memo.createdAtStr}</p>
        <div className="btns-container">
          <button
            className={`btn delete-btn ${showConfirmDelete ? 'confirm' : ''}`}
            title={
              showConfirmDelete
                ? appStore.getState().settingsState.settings.EnableRecycleBin
                  ? t('CONFIRM！')
                  : t('DELETE FOREVER?')
                : t('DELETE')
            }
            onClick={handleDeleteMemoClick}
          >
            <DeleteIcon className="icon-img" />
          </button>
          <button className="btn edit-btn" onClick={handleEditMemoBtnClick}>
            <Edit className="icon-img" />
          </button>
          <button className="btn close-btn" onClick={props.destroy}>
            <Close className="icon-img" />
          </button>
        </div>
      </div>
      <div className="memo-container">
        <div
          className="memo-content-text"
          onClick={handleMemoContentClick}
          dangerouslySetInnerHTML={{ __html: formatMemoContent(memo.content, { memoid: memo.id, tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === 'inline' }) }}
        ></div>
        <MemoImage memo={memo.content} />
      </div>
      {linkMemos.length > 0 ? (
        <section className="linked-memos-section">
          <div className="section-header">
            <span className="section-title">
              <span className="section-count">{linkMemos.length}</span>
              {t('LINKED')}
            </span>
          </div>
          <div className="section-list">
            {linkMemos.map((m) => (
              <div className="linked-memo-container" key={m.id} onClick={() => handleLinkedMemoClick(m)}>
                <span className="ref-comment-time">{m.dateStr}</span>
                <span className="linked-memo-preview">{refPreview(m.content, 100)}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {linkedMemos.length > 0 ? (
        <section className="linked-memos-section ref-comment-list">
          <div className="section-header">
            <span className="section-title">
              <span className="section-count">{linkedMemos.length}</span>
              {t('REFS')}
            </span>
            <button
              type="button"
              className="sort-toggle"
              title={refSortOrder === 'desc' ? t('SORT_ASC') : t('SORT_DESC')}
              onClick={() => setRefSortOrder((order) => (order === 'desc' ? 'asc' : 'desc'))}
            >
              {refSortOrder === 'desc' ? '↓' : '↑'} {refSortOrder === 'desc' ? t('SORT_DESC') : t('SORT_ASC')}
            </button>
          </div>
          <div className="section-list">
            {sortedLinkedMemos.map((m) => (
              <div
                className="ref-comment-item"
                key={m.id}
                onClick={(e) => {
                  // 条目内双链跳转；普通外链交给浏览器；其余点击才打开该 memo
                  if (tryOpenInternalLink(e, m.path ?? '', destroy)) return;
                  if ((e.target as HTMLElement).closest('a')) return;
                  handleLinkedMemoClick(m);
                }}
              >
              {/* 时间先出现并右浮动：首行让出时间宽度，后续行正文占满整宽 */}
              <span className="ref-comment-time">{m.createdAtStr}</span>
              <div
                className="ref-comment-content"
                dangerouslySetInnerHTML={{ __html: formatMemoContent(m.content, { memoid: m.id, tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === 'inline' }) }}
              />
            </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
};

export default function showMemoCardDialog(memo: Model.Memo): void {
  showDialog(
    {
      className: 'memo-card-dialog',
    },
    MemoCardDialog,
    { memo },
  );
}
