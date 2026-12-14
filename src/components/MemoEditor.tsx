import React, { useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import appContext from '../stores/appContext';
import appStore from '../stores/appStore';
import { dailyNotesService, globalStateService, locationService, memoService, resourceService } from '../services';
import utils from '../helpers/utils';
import { storage } from '../helpers/storage';
import { playSendSound } from '../helpers/sendSound';
import { playModeSwitchSound } from '../helpers/uiSounds';
import Editor, { EditorRefActions } from './Editor/Editor';
import '../less/memo-editor.less';
import '../less/memo-write-date.less';
import Tag from '../icons/tag.svg?component';
import ImageSvg from '../icons/image.svg?component';
import JournalSvg from '../icons/journal.svg?component';
import TaskSvg from '../icons/checkbox-active.svg?component';
import CalendarSvg from '../icons/calendar.svg?component';
import Reply from '../icons/reply.svg?component';
import AtSvg from '../icons/at.svg?component';
import AiSparkle from '../icons/auto-awesome.svg?component';
import showEditorSvg from '../icons/show-editor.svg';
import useState from 'react-usestateref';
import WriteDatePopover from './common/WriteDatePopover';
import RefMemoPicker from './RefMemoPicker';
import { buildRefLink, refPreview } from '../helpers/memoLink';
import { moment, Notice, Platform } from 'obsidian';
import useToggle from '../hooks/useToggle';
import { MEMOS_VIEW_TYPE } from '../constants';
import { t } from '../translations/helper';
import { errorMessage } from '../helpers/errorMessage';
import { suggestAiTags } from '../services/aiTagService';
import { suggestTagsWithRules } from '../services/aiChatTagService';
import type { AiTagSuggestion } from '../helpers/aiTags';
import '../less/ai-tags.less';

type Props = object;

let isList: boolean;
let isEditor = false as boolean;
let isEditorGo = false as boolean;

// 发送前"蓄力压缩"时序（毫秒）：
// 压缩到低点并保持到 SQUASH_LAUNCH_MS，随后瞬间回弹；此刻 pushMemo 触发卡片发射。
const SQUASH_TOTAL_MS = 130;
const SQUASH_LAUNCH_MS = 90;
/** 发送音效相对"发射"时刻的提前量（ms）：音频解码/启动有固有延迟，听感要略早于画面才"对得上"（2026-09-10 owner 定） */
const SEND_SOUND_LEAD_MS = 30;
/** AI 标签建议：输入停顿多久后计算（本地 embedding 很快，留出思考节奏即可） */
const AI_SUGGEST_DEBOUNCE_MS = 1200;
/** 索引仍在后台增长时，隔多久用当前索引重算一次 */
const AI_SUGGEST_RETRY_MS = 4000;
/** 自动重试上限（防止某个 memo 一直嵌不进去时无限请求；用户再输入会重新开始） */
const AI_SUGGEST_MAX_RETRIES = 15;

const MemoEditor: React.FC<Props> = () => {
  const { globalState } = useContext(appContext);
  const {
    settingsState: { settings },
  } = useContext(appContext);
  const { DefaultEditorLocation, DefaultPrefix, FocusOnEditor, UseButtonToShowEditor, EnterToSend } = settings;
  const { app } = dailyNotesService.getState();

  const [isListShown, toggleList] = useToggle(false);
  const [isEditorShown, toggleEditor] = useState(false);

  const editorRef = useRef<EditorRefActions>(null);
  const editorWrapperRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const skipNextFocusRef = useRef(false);
  const prevGlobalStateRef = useRef(globalState);

  // ===== AI 标签建议（输入停顿自动触发；只复用库内已有标签）=====
  // 回调里要读最新设置/草稿，但 handleContentChange 是空依赖 useCallback，故走 ref。
  const settingsRef = useRef(settings);
  const appRef = useRef(app);
  const globalStateRef = useRef(globalState);
  settingsRef.current = settings;
  appRef.current = app;
  globalStateRef.current = globalState;

  const aiTimerRef = useRef(0);
  const aiRetryRef = useRef(0);
  const aiRetryCountRef = useRef(0);
  /** 序号防过期：输入一变就作废还在路上的建议结果 */
  const aiSeqRef = useRef(0);
  const aiDraftRef = useRef('');
  /** runAiSuggest 自引用（索引未建完时定时重试） */
  const runAiSuggestRef = useRef<(seq: number) => void>(() => undefined);

  const [aiSuggestions, setAiSuggestions] = useState<AiTagSuggestion[]>([]);
  const [aiChatTags, setAiChatTags] = useState<string[]>([]);
  const [aiNewTags, setAiNewTags] = useState<string[]>([]);
  const [aiPhase, setAiPhase] = useState<'' | 'loading' | 'chat' | 'indexing' | 'cold' | 'error'>('');
  const [aiIndexInfo, setAiIndexInfo] = useState({ indexed: 0, total: 0 });
  const [aiError, setAiError] = useState('');

  const runAiSuggest = useCallback(async (seq: number) => {
    const draft = aiDraftRef.current;
    const settingsNow = settingsRef.current;
    const appNow = appRef.current;
    if (seq !== aiSeqRef.current || !draft.trim() || !settingsNow?.AiTagEnabled || !appNow) {
      return;
    }

    setAiPhase('loading');
    const result = await suggestAiTags(appNow, settingsNow, draft, {
      excludeMemoId: globalStateRef.current?.editMemoId || undefined,
    });
    if (seq !== aiSeqRef.current) {
      return; // 输入已经变了，丢弃过期结果
    }

    setAiSuggestions(result.suggestions);
    setAiIndexInfo({ indexed: result.indexed, total: result.total });
    setAiError(result.error ?? '');
    if (result.error) {
      setAiPhase('error');
      return;
    }
    if (result.indexing) {
      setAiPhase('indexing');
      // 索引还在后台增长：草稿没变就隔几秒拿当前索引重算，别让用户干等首轮建完
      if (aiRetryCountRef.current < AI_SUGGEST_MAX_RETRIES) {
        aiRetryCountRef.current += 1;
        aiRetryRef.current = window.setTimeout(() => {
          if (seq === aiSeqRef.current) {
            runAiSuggestRef.current(seq);
          }
        }, AI_SUGGEST_RETRY_MS);
      }
      return;
    }
    setAiPhase(result.cold && result.suggestions.length === 0 ? 'cold' : '');
  }, []);

  runAiSuggestRef.current = (seq) => {
    void runAiSuggest(seq);
  };

  const scheduleAiSuggest = useCallback((content: string) => {
    aiDraftRef.current = content;
    window.clearTimeout(aiTimerRef.current);
    window.clearTimeout(aiRetryRef.current);
    aiRetryCountRef.current = 0;
    setAiChatTags([]);
    setAiNewTags([]);
    const seq = ++aiSeqRef.current;
    if (!settingsRef.current?.AiTagEnabled || !content.trim()) {
      setAiSuggestions([]);
      setAiPhase('');
      return;
    }
    aiTimerRef.current = window.setTimeout(() => {
      runAiSuggestRef.current(seq);
    }, AI_SUGGEST_DEBOUNCE_MS);
  }, []);

  // 关闭功能 / 卸载组件：清定时器并作废在途结果
  useEffect(() => {
    if (settings.AiTagEnabled) {
      return;
    }
    window.clearTimeout(aiTimerRef.current);
    window.clearTimeout(aiRetryRef.current);
    aiSeqRef.current += 1;
    setAiSuggestions([]);
    setAiChatTags([]);
    setAiNewTags([]);
    setAiPhase('');
  }, [settings.AiTagEnabled]);

  useEffect(
    () => () => {
      window.clearTimeout(aiTimerRef.current);
      window.clearTimeout(aiRetryRef.current);
      aiSeqRef.current += 1;
    },
    [],
  );

  // 打开视图（或重新启用功能）时，若草稿里已有字，先算一轮
  useEffect(() => {
    if (!settings.AiTagEnabled) {
      return;
    }
    const content = editorRef.current?.getContent() ?? getEditorContentCache();
    if (content.trim()) {
      scheduleAiSuggest(content);
    }
  }, [settings.AiTagEnabled, scheduleAiSuggest]);

  const handleAiTagClick = useCallback((tag: string) => {
    // 前后都留空格：CJK 紧跟 # 会并进标签名；发送时 trimStart 会去掉行首空格
    editorRef.current?.insertText(` #${tag} `);
  }, []);

  const handleAiNewTagClick = useCallback((tag: string) => {
    editorRef.current?.insertText(` #${tag} `);
    setAiNewTags((previous) => previous.filter((item) => item !== tag));
  }, []);

  // 手动触发：让本地 chat 模型按自然语言规则给建议（不自动跑，避免每次停顿都慢几秒）
  const handleAiRulesClick = useCallback(async () => {
    const settingsNow = settingsRef.current;
    const appNow = appRef.current;
    const content = editorRef.current?.getContent() ?? '';
    if (!settingsNow?.AiTagEnabled || !content.trim() || !appNow) {
      return;
    }
    if (!settingsNow.AiChatModel?.trim()) {
      new Notice(t('Configure a chat model in settings first'));
      return;
    }

    window.clearTimeout(aiTimerRef.current);
    window.clearTimeout(aiRetryRef.current);
    const seq = ++aiSeqRef.current;
    aiDraftRef.current = content;
    setAiError('');
    setAiPhase('chat');

    const result = await suggestTagsWithRules(appNow, settingsNow, content, { limit: 5 });
    if (seq !== aiSeqRef.current) {
      return; // 期间输入变了
    }
    setAiError(result.error ?? '');
    if (result.error) {
      setAiPhase('error');
      return;
    }
    if (result.suggestions.length === 0 && result.newTags.length === 0) {
      setAiPhase('');
      new Notice(t('The local model returned no usable tags'));
      return;
    }
    // 规则建议与 embedding 建议分组共存，互不覆盖
    setAiChatTags(result.suggestions.map((suggestion) => suggestion.tag));
    setAiNewTags(result.newTags);
    setAiPhase('');
  }, []);

  // 指定日期写入：targetDate = 发送时的写入目标（moment）；null = 写"现在/今天"
  // 用 usestateref 的 ref 保持空依赖回调（handleSaveBtnClick）能读到最新值
  const [targetDate, setTargetDate, targetDateRef] = useState<moment.Moment | null>(null);
  const [isWriteDateOpen, setIsWriteDateOpen] = useState(false);
  const [calAnchor, setCalAnchor] = useState<HTMLElement | null>(null);
  // P3c @ 引用：选择器浮层锚点/开关；markMemoIds = 待引用目标集（发送时逐目标拼引用行）
  const [isRefPickerOpen, setIsRefPickerOpen] = useState(false);
  const [refPickAnchor, setRefPickAnchor] = useState<HTMLElement | null>(null);
  // P3c 多引用：markMemoIds 全部解析为目标 memo（提示条 chips 展示）
  const markMemos = (globalState.markMemoIds ?? [])
    .map((id) => memoService.getMemoById(id))
    .filter((m): m is Model.Memo => !!m);

  useEffect(() => {
    if (!editorRef.current) {
      return;
    }

    if (DefaultPrefix === 'List') {
      isList = false;
      toggleList(false);
    } else {
      isList = true;
      toggleList(true);
    }

    isEditor = false;

    // editorRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!editorRef.current) {
      return;
    }

    const leaves = app.workspace.getLeavesOfType(MEMOS_VIEW_TYPE);
    let memosWidth;
    // let leafView;

    if (leaves.length > 0) {
      const leaf = leaves[0];
      // leafView = leaf.view.containerEl;
      memosWidth = leaf.width > 0 ? leaf.width : window.outerWidth;
    } else {
      // leafView = document;
      memosWidth = window.outerWidth;
    }

    if ((Platform.isMobile === true || memosWidth < 875) && UseButtonToShowEditor) {
      // if (isEditorGo === false) {
      toggleEditor(true);
      // }
    }

    if (FocusOnEditor) {
      editorRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (!editorRef.current) {
      return;
    }

    if (
      UseButtonToShowEditor === true &&
      DefaultEditorLocation === 'Bottom' &&
      Platform.isMobile === true &&
      window.innerWidth < 875
    ) {
      const leaves = app.workspace.getLeavesOfType(MEMOS_VIEW_TYPE);
      let memosHeight;
      let leafView;
      if (leaves.length > 0) {
        const leaf = leaves[0];
        leafView = leaf.view.containerEl;
        memosHeight = leafView.offsetHeight;
      } else {
        leafView = document;
        memosHeight = window.innerHeight;
      }

      const divThis = createEl('img');
      const memoEditorDiv = leafView.querySelector(
        "div[data-type='memos_view'] .view-content .memo-editor-wrapper",
      ) as HTMLElement;
      divThis.src = `${showEditorSvg}`;
      if (isEditorShown) {
        divThis.className = 'memo-show-editor-button hidden';
      } else {
        divThis.className = 'memo-show-editor-button';
      }
      const buttonTop = memosHeight - 200;
      const buttonLeft = window.innerWidth / 2 - 25;
      divThis.style.top = buttonTop + 'px';
      divThis.style.left = buttonLeft + 'px';

      divThis.onclick = function () {
        const scaleElementAni = divThis.animate(
          [
            // keyframes
            { transform: 'rotate(0deg) scale(1)' },
            { transform: 'rotate(60deg) scale(1.5)' },
          ],
          {
            // timing options
            duration: 300,
            iterations: Infinity,
          },
        );

        window.setTimeout(() => {
          divThis.className = 'memo-show-editor-button hidden';
          if (isEditor) {
            handleShowEditor(false);
            editorRef.current?.focus();
            scaleElementAni.reverse();
            // return;
          } else {
            handleShowEditor();
            editorRef.current?.focus();
            scaleElementAni.reverse();
          }

          // rotateElementAni.pause();
        }, 300);
      };
      leafView.querySelector('.content-wrapper').prepend(divThis);

      const memolistScroll = leafView.querySelector('.memolist-wrapper') as HTMLElement;
      memolistScroll.onscroll = function () {
        if (isEditor && !isEditorGo) {
          isEditorGo = true;
          const scaleEditorElementAni = memoEditorDiv.animate(
            [
              // keyframes
              { transform: 'scale(1)', opacity: 1 },
              { transform: 'scale(0.4)', opacity: 0 },
            ],
            {
              // timing options
              duration: 300,
              iterations: 1,
            },
          );
          let scaleOneElementAni: Animation;
          window.setTimeout(() => {
            scaleOneElementAni = divThis.animate(
              [
                // keyframes
                { transform: 'rotate(20deg) scale(1.5)' },
                { transform: 'rotate(0deg) scale(1)' },
              ],
              {
                // timing options
                duration: 100,
                iterations: 1,
              },
            );
          }, 300);
          window.setTimeout(() => {
            handleShowEditor(true);
            divThis.className = 'memo-show-editor-button';
          }, 300);
          window.setTimeout(() => {
            scaleOneElementAni.cancel();
            scaleEditorElementAni.reverse();
          }, 700);
        }
      };
    } else if (
      UseButtonToShowEditor === false &&
      DefaultEditorLocation === 'Bottom' &&
      Platform.isMobile === true &&
      window.innerWidth < 875
    ) {
      handleShowEditor(false);
      if (FocusOnEditor) {
        editorRef.current?.focus();
      }
    } else {
      if (!isEditor) {
        handleShowEditor(false);
      }
      if (FocusOnEditor) {
        editorRef.current?.focus();
      }
    }
  }, []);

  useEffect(() => {
    if (globalState.editMemoId && globalState.editMemoId !== prevGlobalStateRef.current.editMemoId) {
      const editMemo = memoService.getMemoById(globalState.editMemoId);
      if (editMemo) {
        // 新格式正文即真实换行文本（旧 <br> 编码仅存量数据，渲染端解码；此处直用）
        editorRef.current?.setContent(editMemo.content ?? '');
        editorRef.current?.focus();
        // 滑块同步到被编辑卡的类型：任务卡 → 任务格、普通卡 → 普通格（2026-09-11）
        const taskCard = editMemo.memoType.startsWith('TASK');
        if (isList !== taskCard) {
          isList = taskCard;
          toggleList(taskCard);
        }
      }
    }

    prevGlobalStateRef.current = globalState;
  }, [globalState.editMemoId]);

  // 粘贴/拖放图片上传：挂在 cm 内容 DOM 上（内容变化缓存同步已由 cm updateListener
  // → onContentChange 承担，不再需要 click/keydown 轮询——旧实现还因此泄漏监听）
  useEffect(() => {
    const el = editorRef.current?.contentEl;
    if (!el) {
      return;
    }

    const handlePasteEvent = async (event: ClipboardEvent) => {
      if (event.clipboardData && event.clipboardData.files.length > 0) {
        event.preventDefault();
        const file = event.clipboardData.files[0];
        const url = await handleUploadFile(file);
        if (url) {
          editorRef.current?.insertText(url);
        }
      }
    };

    const handleDropEvent = async (event: DragEvent) => {
      if (event.dataTransfer && event.dataTransfer.files.length > 0) {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        const url = await handleUploadFile(file);
        if (url) {
          editorRef.current?.insertText(url);
        }
      }
    };

    el.addEventListener('paste', handlePasteEvent);
    el.addEventListener('drop', handleDropEvent);

    return () => {
      el.removeEventListener('paste', handlePasteEvent);
      el.removeEventListener('drop', handleDropEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 挂载时一次性绑定 paste/drop：el 与上传函数在生命周期内固定
  }, []);

  const handleUploadFile = useCallback(async (file: File) => {
    const { type } = file;

    if (!type.startsWith('image')) {
      return;
    }

    try {
      const image = await resourceService.upload(file);
      return `${image}`;
    } catch (error: unknown) {
      new Notice(error);
    }
  }, []);

  // 发送前“蓄力”：整体往上缩（origin 顶部，底缘上收）→ 停住 → 发射点瞬间回弹（向下弹出卡片）
  const squashEditor = () => {
    const el = editorWrapperRef.current;
    if (!el) {
      return;
    }
    el.setCssStyles({ transformOrigin: '50% 0%' });
    const anim = el.animate(
      [
        // 0%：原状；~28%：压到低点；28%→70%：保持压缩（蓄力）
        // 70%→76%：瞬间回弹；之后静止。SQUASH_LAUNCH_MS(≈70%) 时刻 pushMemo → 发射
        { transform: 'scale(1, 1)', offset: 0, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' },
        { transform: 'scale(1, 0.94)', offset: 0.28 },
        { transform: 'scale(1, 0.94)', offset: 0.7 },
        { transform: 'scale(1, 1)', offset: 0.76 },
        { transform: 'scale(1, 1)', offset: 1 },
      ],
      { duration: SQUASH_TOTAL_MS },
    );
    anim.onfinish = () => {
      anim.cancel();
      el.setCssStyles({ transformOrigin: '' });
    };
  };

  const handleSaveBtnClick = useCallback(async (content: string) => {
    const { editMemoId, markMemoIds } = globalStateService.getState();
    content = content.replaceAll('&nbsp;', ' ');

    // P3c 引用注入：存在引用目标时，在内容首行拼引用行（每目标一行，空标签 [@](文件#^id)；
    // 渲染剥除、聚合识别）。清目标只此一处——避免发送成功后残留。
    let refLine = '';
    if (markMemoIds.length > 0) {
      refLine = markMemoIds
        .map((id) => memoService.getMemoById(id))
        .filter((m): m is Model.Memo => !!m)
        .map((m) => buildRefLink(m))
        .join('\n');
      globalStateService.setMarkMemoId('');
    }
    if (content.trim() === '' && !refLine) {
      // 新建态空发静默：发送键禁用即说明，不再弹提示打断；编辑态清空保存仍需提醒
      if (!editMemoId) {
        return;
      }
      new Notice(t('Content cannot be empty'));
      return;
    }
    if (refLine) {
      content = `${refLine}\n${content.trimStart()}`.trimEnd();
    }
    if (sendingRef.current) {
      return;
    }

    // 清空输入框并解锁：编辑态立即；新建态由"发射"那一刻调用，让文字随卡片一起"起飞"
    const finishSend = () => {
      editorRef.current?.clear();
      editorRef.current?.setEditable(true);
      setEditorContentCache('');
      sendingRef.current = false;
    };

    try {
      if (editMemoId) {
        // 编辑态：无蓄力动画；清空统一等写盘成功后走 finishSend（失败时输入与草稿缓存原样保留）
        const prevMemo = memoService.getMemoById(editMemoId);
        // 编辑保存 = 正文原样写回；^id 留在头行由写入端定位，不拼进正文（防旧格式 ^id 重复累积）
        if (prevMemo && prevMemo.content !== content.replace(/\n+$/, '')) {
          const editedMemo = await memoService.updateMemo({
            memoId: prevMemo.id,
            text: content,
            type: prevMemo.memoType,
            path: prevMemo.path,
            hasId: prevMemo.hasId,
          });
          editedMemo.updatedAt = utils.getDateTimeString(Date.now());
          memoService.editMemo(editedMemo);
        }
        // 滑块在编辑态改了类型（普通⇄任务）→ 保存时一并生效：走现成的整卡类型切换（头行 [ ] 标记，写后回读）
        if (prevMemo && prevMemo.memoType.startsWith('TASK') !== isList) {
          await memoService.toggleMemoTaskType(prevMemo);
        }
        globalStateService.setEditMemoId('');
        finishSend();
      } else {
        // 新建态：先锁定输入 + 蓄力压缩（文字保留），memo 落盘后到点再清空并发射
        sendingRef.current = true;
        editorRef.current?.setEditable(false);
        const target = targetDateRef.current;
        // 发射即归一：去掉整段行首空白，保证"此刻显示的卡片"与"之后 vault 重读"完全一致，
        // 避免 memo 已存在一会儿后再被 trim 造成二次变化（抖动）。
        const sendContent = content.trimStart();
        const squashStart = Date.now();
        squashEditor();
        const newMemo = await memoService.createMemo(sendContent, isList, target ?? undefined);
        const remaining = Math.max(0, SQUASH_LAUNCH_MS - (Date.now() - squashStart));
        // 发送音效：比"发射"提前 SEND_SOUND_LEAD_MS 起播（连同预加载一起，听感才与卡片飞出对齐）
        window.setTimeout(() => {
          void playSendSound(appStore.getState().settingsState.settings);
        }, Math.max(0, remaining - SEND_SOUND_LEAD_MS));
        window.setTimeout(() => {
          finishSend();
          memoService.pushMemo(newMemo);
          // 引用卡若被主列表隐藏（HideRefMemosInList），不清筛选/不重置浏览位置——新卡不会出现在列表，
          // 清查询只会把用户翻页位置弹回顶部却看不到任何变化
          const hideRef = appStore.getState().settingsState.settings.HideRefMemosInList;
          if (!(refLine !== '' && hideRef)) {
            locationService.clearQuery();
          }
        }, remaining);
      }
    } catch (error: unknown) {
      // 失败兜底：输入框内容与草稿缓存一律保留（清空只发生在写盘成功后），可直接重按发送重试
      sendingRef.current = false;
      editorRef.current?.setEditable(true);
      new Notice(t('Failed to save: ') + errorMessage(error), 8000);
    }
  }, []);

  const handleCancelBtnClick = useCallback(() => {
    globalStateService.setEditMemoId('');
    // 取消编辑不要自动聚焦回输入框（setContent 里的 handleContentChange 会排一个 focus）
    skipNextFocusRef.current = true;
    editorRef.current?.setContent('');
    setEditorContentCache('');
    editorRef.current?.contentEl?.blur();
  }, []);

  const handleContentChange = useCallback((content: string) => {
    // 判空用 DOMParser 取纯文本（社区审查禁止 innerHTML 赋值）
    const plainText = new DOMParser().parseFromString(content, 'text/html').body.textContent;
    if (plainText?.trim() === '') {
      content = '';
    }
    setEditorContentCache(content);
    scheduleAiSuggest(content);

    if (!editorRef.current) {
      return;
    }

    window.setTimeout(() => {
      // 取消编辑等场景要跳过这次自动聚焦（否则刚 blur 又被 focus 回来）
      if (skipNextFocusRef.current) {
        skipNextFocusRef.current = false;
        return;
      }
      editorRef.current?.focus();
    });
  }, [scheduleAiSuggest]);

  // Toggle List OR TASK（滑块两格都是"切换"：点哪格都翻转；位置即当前模式）
  const handleChangeStatus = () => {
    if (!editorRef.current) {
      return;
    }
    // 切到任务上行、切回列表下行
    playModeSwitchSound(!isListShown);
    isList = !isList;
    toggleList(isList);
  };

  const handleShowEditor = (flag?: boolean) => {
    if (!editorRef.current) {
      return;
    }

    // Use flag to toggle editor show/hide
    if (isEditor || flag === true) {
      isEditor = false;
      toggleEditor(true);
    } else {
      isEditor = true;
      isEditorGo = false;
      toggleEditor(false);
    }
  };

  const handleTagTextBtnClick = useCallback(() => {
    // # 标签按钮：光标处切换插/删一个 '#'
    editorRef.current?.toggleHashAtCursor();
  }, []);

  const handleUploadFileBtnClick = useCallback(() => {
    const inputEl = createEl('input');
    document.body.appendChild(inputEl);
    inputEl.type = 'file';
    inputEl.multiple = false;
    inputEl.accept = 'image/png, image/gif, image/jpeg';
    inputEl.onchange = async () => {
      if (!inputEl.files || inputEl.files.length === 0) {
        return;
      }

      const file = inputEl.files[0];
      const url = await handleUploadFile(file);
      if (url) {
        editorRef.current?.insertText(url);
      }
      document.body.removeChild(inputEl);
    };
    inputEl.click();
  }, []);

  const showEditStatus = Boolean(globalState.editMemoId);

  // 指定日期写入：目标 chip 的打开/清除
  const toggleWriteDateOpen = () => setIsWriteDateOpen((v: boolean) => !v);
  const handleClearTargetDate = () => {
    setTargetDate(null);
    setIsWriteDateOpen(false);
  };

  const editorConfig = useMemo(
    () => ({
      className: 'memo-editor',
      initialContent: getEditorContentCache(),
      placeholder: isListShown ? t('What needs doing...') : t('What do you think now...'),
      showConfirmBtn: true,
      showCancelBtn: showEditStatus,
      showTools: true,
      enterToSend: EnterToSend === true,
      onConfirmBtnClick: handleSaveBtnClick,
      onCancelBtnClick: handleCancelBtnClick,
      onContentChange: handleContentChange,
    }),
    [showEditStatus, EnterToSend, isListShown],
  );

  return (
    <div
      ref={editorWrapperRef}
      className={`memo-editor-wrapper ${showEditStatus ? 'edit-ing' : ''} ${isListShown ? 'task-mode' : ''} ${isEditorShown ? 'hidden' : ''}`}
    >
      <p className={`tip-text ${showEditStatus ? '' : 'hidden'}`}>Modifying...</p>
      <Editor
        ref={editorRef}
        {...editorConfig}
        tools={
          <>
            {!showEditStatus && (
              <span
                ref={setCalAnchor}
                className={`memo-write-date-anchor ${isWriteDateOpen ? 'active' : ''}`}
                title={t('Write to date')}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleWriteDateOpen();
                }}
              >
                <CalendarSvg className="action-btn write-date" />
              </span>
            )}
            {/*<img className="action-btn add-tag" src={tag}  />*/}
            <Tag className="action-btn add-tag" onClick={handleTagTextBtnClick} />
            {settings.AiTagEnabled && settings.AiChatModel?.trim() && (
              <AiSparkle
                className="action-btn ai-rules-btn"
                title={t('Suggest tags with local AI')}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleAiRulesClick();
                }}
              />
            )}
            <span
              ref={setRefPickAnchor}
              className={`memo-ref-pick-anchor ${isRefPickerOpen ? 'active' : ''}`}
              title={t('Reference a memo')}
            >
              <AtSvg
                className="action-btn add-ref"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRefPickerOpen(!isRefPickerOpen);
                }}
              />
            </span>
            {/*<img className="action-btn file-upload" src={imageSvg} onClick={handleUploadFileBtnClick} />*/}
            <ImageSvg className="action-btn file-upload" onClick={handleUploadFileBtnClick} />
            {/*<img*/}
            {/*  className="action-btn list-or-task"*/}
            {/*  src={`${!isListShown ? journalSvg : taskSvg}`}*/}
            {/*  onClick={handleChangeStatus}*/}
            {/*/>*/}
            {/* 普通/任务 切换已移到右侧（发送键左边）的双段滑块，见下方 btns */}
            {/* <img className={`action-btn ${isListShown ? "" : "hidden"}`} src={taskSvg} onClick={handleChangeStatus} /> */}
          </>
        }
        btns={
          // 普通/任务 双段滑块（2026-09-11）：两格都是"切换"（点哪格都翻转，位置即当前模式）；放发送键左边
          <span className="list-or-task-slider" title={isListShown ? t('Task') : t('List')}>
            <span className={`list-or-task-thumb ${isListShown ? 'to-task' : ''}`} />
            <span
              className={`list-or-task-seg ${isListShown ? '' : 'active'}`}
              onClick={() => handleChangeStatus()}
            >
              <JournalSvg />
            </span>
            <span
              className={`list-or-task-seg ${isListShown ? 'active' : ''}`}
              onClick={() => handleChangeStatus()}
            >
              <TaskSvg />
            </span>
          </span>
        }
      />
      {settings.AiTagEnabled &&
        (aiSuggestions.length > 0 ||
          aiChatTags.length > 0 ||
          aiNewTags.length > 0 ||
          aiPhase !== '') && (
        <div className="ai-tag-suggest">
          <span className="ai-tag-suggest-label" title={t('AI tag suggestions')}>
            <AiSparkle className="ai-tag-suggest-icon" />
          </span>
          {aiSuggestions.map((suggestion) => (
            <button
              key={suggestion.tag}
              type="button"
              className="ai-tag-chip"
              title={`#${suggestion.tag}`}
              onClick={() => handleAiTagClick(suggestion.tag)}
            >
              #{suggestion.tag}
            </button>
          ))}
          {aiChatTags.length > 0 && (
            <>
              <span className="ai-tag-divider">{t('Rules')}</span>
              {aiChatTags.map((tag) => (
                <button
                  key={`rule-${tag}`}
                  type="button"
                  className="ai-tag-chip"
                  title={`#${tag}`}
                  onClick={() => handleAiTagClick(tag)}
                >
                  #{tag}
                </button>
              ))}
            </>
          )}
          {aiNewTags.length > 0 && (
            <>
              <span className="ai-tag-divider" title={t('New tag candidates')}>
                {t('New')}
              </span>
              {aiNewTags.map((tag) => (
                <button
                  key={`new-${tag}`}
                  type="button"
                  className="ai-tag-chip ai-tag-chip-new"
                  title={t('New tag, not used in your vault yet')}
                  onClick={() => handleAiNewTagClick(tag)}
                >
                  +{tag}
                </button>
              ))}
            </>
          )}
          {aiPhase === 'loading' && aiSuggestions.length === 0 && (
            <span className="ai-tag-hint">{t('Looking for tags…')}</span>
          )}
          {aiPhase === 'chat' && <span className="ai-tag-hint">{t('Asking the local model…')}</span>}
          {aiPhase === 'indexing' && (
            <span className="ai-tag-hint">
              {aiSuggestions.length > 0 ? t('Indexing') : t('Building tag index')}{' '}
              {aiIndexInfo.indexed}/{aiIndexInfo.total}
            </span>
          )}
          {aiPhase === 'cold' && <span className="ai-tag-hint">{t('Not enough tagged memos yet')}</span>}
          {aiPhase === 'error' && (
            <span className="ai-tag-hint" title={aiError}>
              {t('AI tag suggestions unavailable')}
            </span>
          )}
        </div>
      )}
      {markMemos.length > 0 && (
        <div className="memo-ref-target">
          <Reply className="icon-img" />
          {/* 图标独占一列，胶囊统一从第二列起点换行，避免首行缩进导致错位 */}
          <div className="ref-chip-list">
            {markMemos.map((mm) => (
              <span key={mm.id} className="ref-chip">
                <span className="ref-chip-text">
                  {/* 不限字数：短引用保持小胶囊，长引用撑满一行后由 CSS 在行尾省略 */}
                  {(mm.createdAt ?? '').slice(2, 16)} · {refPreview(mm.content)}
                </span>
                <span
                  className="ref-chip-clear"
                  title={t('Cancel')}
                  onClick={(e) => {
                    e.stopPropagation();
                    globalStateService.setMarkMemoId(mm.id); // toggle 移除该目标
                  }}
                >
                  ✕
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
      {!showEditStatus && targetDate && (
        <div className="memo-write-date-target" onClick={toggleWriteDateOpen}>
          <CalendarSvg className="icon-img" />
          <span className="target-text">
            {t('Write on')} {targetDate.format('YYYY-MM-DD HH:mm')}
          </span>
          <span
            className="target-clear"
            title={t('Back to now')}
            onClick={(e) => {
              e.stopPropagation();
              handleClearTargetDate();
            }}
          >
            ✕
          </span>
        </div>
      )}
      {isRefPickerOpen && (
        <RefMemoPicker
          anchorEl={refPickAnchor}
          selectedIds={globalState.markMemoIds ?? []}
          onPick={(m) => {
            globalStateService.setMarkMemoId(m.id); // toggle（再点已选卡 = 取消）；不关浮层便于连续多选
          }}
          onClose={() => setIsRefPickerOpen(false)}
        />
      )}
      {isWriteDateOpen && (
        <WriteDatePopover
          anchorEl={calAnchor}
          value={targetDate}
          onSet={setTargetDate}
          onClear={handleClearTargetDate}
          onClose={() => setIsWriteDateOpen(false)}
        />
      )}
    </div>
  );
};

function getEditorContentCache(): string {
  return storage.get(['editorContentCache']).editorContentCache ?? '';
}

function setEditorContentCache(content: string) {
  storage.set({
    editorContentCache: content,
  });
}

export default MemoEditor;
