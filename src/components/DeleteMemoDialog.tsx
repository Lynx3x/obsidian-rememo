import React, { useCallback, useEffect, useState } from 'react';
import { Notice } from 'obsidian';
import { memoService } from '../services';
import appStore from '../stores/appStore';
import { t, tf } from '../translations/helper';
import { showDialog } from './Dialog';
import '../less/delete-memo-dialog.less';
import Close from '../icons/close.svg?component';
import DeleteIcon from '../icons/delete.svg?component';
import { MEMOS_VIEW_TYPE } from '../constants';

// 重大删除操作：解锁倒计时（秒）——防止手快连点误删
const ARM_SECONDS = 3;

interface Props extends DialogProps {
  memo: Model.Memo;
  linkedMemos: Model.Memo[];
  onDeleted?: () => void;
}

/**
 * 删除有引用（评论）的 memo 时的确认弹窗：
 * - 说明「仅删除」会让评论变成列表里看不到的悬空引用
 * - 提供关联删除选项
 * - 两个删除按钮等待数秒才可点击
 */
const DeleteMemoDialog: React.FC<Props> = (props: Props) => {
  const { memo, linkedMemos, destroy, onDeleted } = props;
  const recycleEnabled = appStore.getState().settingsState.settings.EnableRecycleBin;
  const [armSeconds, setArmSeconds] = useState(ARM_SECONDS);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (armSeconds <= 0) {
      return;
    }
    const timer = window.setTimeout(() => setArmSeconds((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [armSeconds]);

  // 同详情浮窗：切到非 Memos 视图时自动关闭，避免全屏层飘在别的标签页上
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

  const handleDelete = useCallback(
    async (withLinked: boolean) => {
      if (busy || armSeconds > 0) {
        return;
      }
      setBusy(true);
      try {
        if (withLinked) {
          for (const linked of linkedMemos) {
            if (recycleEnabled) {
              await memoService.hideMemoById(linked.id, linked.hasId, linked.path);
            } else {
              await memoService.deleteMemoById(linked.id, linked.hasId, linked.path);
            }
          }
        }
        if (recycleEnabled) {
          await memoService.hideMemoById(memo.id, memo.hasId, memo.path);
        } else {
          await memoService.deleteMemoById(memo.id, memo.hasId, memo.path);
        }
        destroy();
        onDeleted?.();
      } catch (error: unknown) {
        new Notice(t('Failed to save: ') + (error instanceof Error ? error.message : 'Unknown error'), 8000);
        setBusy(false);
      }
    },
    [busy, armSeconds, linkedMemos, recycleEnabled, memo, destroy, onDeleted],
  );

  const locked = busy || armSeconds > 0;
  // 倒计时直接挂在删除按钮文本后：同时删除 3 条引用 (3) → (2) → (1)
  const countdown = armSeconds > 0 ? ` (${armSeconds})` : '';

  return (
    <>
      <div className="dialog-header-container">
        <p className="title-text">
          <DeleteIcon className="icon-img" />
          {t('Delete memo')}
        </p>
        <button className="btn close-btn" onClick={() => !busy && destroy()}>
          <Close className="icon-img" />
        </button>
      </div>
      <div className="dialog-content-container">
        <p className="danger-title">{tf('This memo has {count} references.', { count: linkedMemos.length })}</p>
        <p className="danger-desc">
          {t(
            'If you delete only this memo, its references remain in your daily notes but disappear from the list. Deleting them together removes them as well.',
          )}
        </p>
        <p className="danger-note">
          {recycleEnabled
            ? t('Deleted memos can be restored from the recycle bin.')
            : t('Recycle bin is off: this cannot be undone.')}
        </p>
      </div>
      <div className="dialog-footer-container">
        <button className="btn delete-with-refs-btn" disabled={locked} onClick={() => void handleDelete(true)}>
          {tf('Delete memo + {count} references', { count: linkedMemos.length })}
          {countdown}
        </button>
        <button className="btn delete-only-btn" disabled={locked} onClick={() => void handleDelete(false)}>
          {t('Delete only this memo')}
          {countdown}
        </button>
        <button className="btn cancel-btn" disabled={busy} onClick={destroy}>
          {t('Cancel')}
        </button>
      </div>
    </>
  );
};

export default function showDeleteMemoDialog(
  memo: Model.Memo,
  linkedMemos: Model.Memo[],
  onDeleted?: () => void,
): DialogCallback {
  return showDialog({ className: 'delete-memo-dialog' }, DeleteMemoDialog, { memo, linkedMemos, onDeleted });
}
