import React, { useCallback, useEffect, useRef, useState } from 'react';
import { moment, Notice, Platform, TFile } from 'obsidian';
import appStore from '../stores/appStore';
import dailyNotesService from '../services/dailyNotesService';
import { hasMemoReferences } from '../helpers/memoLink';
import { checkShouldShowMemoWithFilters } from '../helpers/filter';
import { playDiceSound, preloadDiceSound } from '../helpers/diceSound';
import utils from '../helpers/utils';
import { formatMemoContent } from './Memo';
import MemoImage from './MemoImage';
import { showDialog } from './Dialog';
import '../less/random-memo-dialog.less';
import { t } from '../translations/helper';
import Close from '../icons/close.svg?component';
import Casino from '../icons/casino.svg?component';
import ExternalLink from '../icons/external-link.svg?component';
import { MEMOS_VIEW_TYPE } from '../constants';

interface Props extends DialogProps {
  /** 限定抽取范围（检索式条件）；为空 = 全库随机 */
  filters?: Filter[];
  /** 头部标题（通常用检索式名）；缺省显示「随机 memo」 */
  title?: string;
}

// 再抽一张：旧内容淡出 → 换卡 → 新内容淡入（两段各 160ms）
const SWAP_MS = 160;

// ADR-0004 随机访问：全库/指定检索范围随机抽一 → 只读浮窗 + 再抽 + 打开当天日记
const RandomMemoDialog: React.FC<Props> = ({ destroy, filters, title }: Props) => {
  const [memo, setMemo] = useState<Model.Memo | null>(null);
  const [swapping, setSwapping] = useState(false);
  const swapTimerRef = useRef<number | null>(null);
  const lastIdRef = useRef('');
  // 洗牌模式：本轮尚未抽到的 memo id 队列（空 = 需要重洗）
  const shuffleQueueRef = useRef<string[]>([]);
  const showSeconds = appStore.getState().settingsState.settings.TimeFormat !== 'HH:mm';

  const pickRandom = useCallback(() => {
    const { memos } = appStore.getState().memoState;
    const settings = appStore.getState().settingsState.settings;
    const scoped = Boolean(filters && filters.length > 0);
    // 与主列表保持一致：普通列表隐藏引用卡；但「搜索/筛选时不受此限」——
    // 随机检索式属于筛选语境，引用卡也要进池子，否则相对日期等范围会漏掉大量卡
    const hideRef = settings.HideRefMemosInList && !scoped;
    const pool = memos.filter(
      (m) =>
        !m.linkId &&
        !m.isDeleted &&
        !(hideRef && hasMemoReferences(m.content)) &&
        !(settings.HideDoneTasks && m.memoType === 'TASK-DONE') &&
        (!scoped || checkShouldShowMemoWithFilters(m, filters ?? [])),
    );
    if (pool.length === 0) {
      new Notice(t('No memo found'));
      return;
    }

    let pick: Model.Memo;
    if (settings.RandomMode === 'random') {
      // 真随机：每次独立抽取，允许重复
      pick = pool[Math.floor(Math.random() * pool.length)];
    } else {
      // 洗牌随机：本轮抽过的不再出现；抽完一轮重新洗牌
      const poolIds = new Set(pool.map((m) => m.id));
      let queue = shuffleQueueRef.current.filter((id) => poolIds.has(id));
      if (queue.length === 0) {
        queue = pool.map((m) => m.id);
        for (let i = queue.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [queue[i], queue[j]] = [queue[j], queue[i]];
        }
        // 跨轮边界也避免连续抽中同一张
        if (queue.length > 1 && queue[0] === lastIdRef.current) {
          const swapWith = 1 + Math.floor(Math.random() * (queue.length - 1));
          [queue[0], queue[swapWith]] = [queue[swapWith], queue[0]];
        }
      }
      const nextId = queue.shift() ?? '';
      shuffleQueueRef.current = queue;
      pick = pool.find((m) => m.id === nextId) ?? pool[0];
    }

    lastIdRef.current = pick.id;
    setMemo(pick);
  }, [filters]);

  useEffect(() => {
    pickRandom();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在打开时抽一次：pickRandom 每次渲染都是新函数
  }, []);

  // 卸载时清掉换卡计时器
  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) {
        window.clearTimeout(swapTimerRef.current);
      }
    };
  }, []);

  // 再抽一张：先播骰子声 + 内容淡出，再把新卡换进来并淡入
  const handleRedraw = useCallback(() => {
    if (swapping) return;
    void playDiceSound(appStore.getState().settingsState.settings);
    setSwapping(true);
    swapTimerRef.current = window.setTimeout(() => {
      pickRandom();
      setSwapping(false);
    }, SWAP_MS);
  }, [swapping, pickRandom]);

  // 同详情浮窗：切到非 Memos 视图时自动关闭，浮层不跟着飘到别的标签页
  useEffect(() => {
    const { app } = dailyNotesService.getState();
    const handleActiveLeafChange = () => {
      const view = app.workspace.getMostRecentLeaf()?.view;
      if (view && view.getViewType() !== MEMOS_VIEW_TYPE) {
        destroy();
      }
    };
    const ref = app.workspace.on('active-leaf-change', handleActiveLeafChange);
    return () => app.workspace.offref(ref);
  }, [destroy]);

  const handleOpenDiary = useCallback(async () => {
    if (!memo || !memo.path) return;
    const { app } = dailyNotesService.getState();
    const file = app.vault.getAbstractFileByPath(memo.path);
    if (file instanceof TFile) {
      const leaf = app.workspace.getLeaf(false);
      await leaf.openFile(file, { active: true });
      destroy();
    } else {
      new Notice(t('No memo found'));
    }
  }, [memo, destroy]);

  // 随机卡片正文里的双链：关掉浮窗后按来源日记解析跳转
  const handleContentClick = useCallback(
    (e: React.MouseEvent) => {
      const anchor = e.target instanceof Element ? e.target.closest('a.internal-link') : null;
      if (!anchor) return;
      e.preventDefault();
      const linkText = anchor.getAttribute('data-href');
      if (linkText) {
        destroy();
        const { app } = dailyNotesService.getState();
        void app.workspace.openLinkText(linkText, memo?.path ?? '', !Platform.isMobile);
      }
    },
    [memo, destroy],
  );

  return (
    <>
      <div className="dialog-header-container">
        <p className="title-text" title={title}>
          <Casino className="icon-img" />
          {title ?? t('Random memo')}
        </p>
        <div className="header-actions">
          <button type="button" className="btn redraw-btn" onClick={handleRedraw}>
            <Casino className="icon-img" />
            {t('Draw another')}
          </button>
          <button
            type="button"
            className="btn open-daily-btn"
            title={t('Open the daily note')}
            onClick={() => void handleOpenDiary()}
          >
            <ExternalLink className="icon-img" />
          </button>
          <button type="button" className="btn close-btn" onClick={destroy}>
            <Close className="icon-img" />
          </button>
        </div>
      </div>
      {memo ? (
        <>
          <div className={`dialog-content-container${swapping ? ' is-swapping' : ''}`}>
            <div className="date-text">
              <span className="relative-time">{moment(memo.createdAt).fromNow()}</span>
              <span className="absolute-time">{utils.getDateTimeString(memo.createdAt, showSeconds)}</span>
            </div>
            <div className="memo-container">
              <div
                className="memo-content-text"
                onClick={handleContentClick}
                dangerouslySetInnerHTML={{ __html: formatMemoContent(memo.content, { memoid: memo.id, tagsInline: appStore.getState().settingsState.settings.TagRenderPosition === 'inline' }) }}
              ></div>
              <MemoImage memo={memo.content} />
            </div>
          </div>
        </>
      ) : null}
    </>
  );
};

export default function showRandomMemoDialog(options?: { title?: string; filters?: Filter[] }): void {
  preloadDiceSound();
  // 起播放在点击处理链里（用户手势内），避免挂载后再播被自动播放策略拦掉
  void playDiceSound(appStore.getState().settingsState.settings);
  showDialog(
    {
      className: 'random-memo-dialog',
    },
    RandomMemoDialog,
    { title: options?.title, filters: options?.filters },
  );
}
