import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Compartment, EditorState } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { completionStatus } from '@codemirror/autocomplete';
import { getNativeMarkdownEditorClass } from '../../editor/native';
import { attachKeyCapture } from '../../editor/capture';
import appStore from '../../stores/appStore';
import '../../less/editor.less';
import { FocusOnEditor } from '../../memos';
import SendIcon from '../../icons/send.svg?component';
import { t } from '../../translations/helper';
import Only from '../common/OnlyWhen';

/**
 * memo 主输入（Obsidian 原生 MarkdownEditor 子类 + 纯外层 DOM 控制，P2 定稿）。
 *
 * 首设 set() 建态（2026-09-05 反编译定案，见 P2-INVESTIGATION.md §7）：内核构造器不建最终
 * state（cmInit=false），真正 state 由首次 set() 构建：EditorState.create(
 * [getLocalExtensions() = buildLocalExtensions 覆写并缓存, dynamic, RJ]) → cm.setState。
 * 因此 new 之后必须无条件 native.set(initial)（空串也调）——此前 initial 为空时不调
 * set()，super 侧内核扩展（联想触发等）从未进 state，是"时好时坏"的根因。
 *
 * 跨副本告诫（2026-09-05 实测修正）：插件自打包的 @codemirror/* 与内核 asar 内副本
 * 不是同一模块实例——buildLocalExtensions 里推入的插件侧 facet 扩展（updateListener/
 * placeholder/keymap/roCompartment）对内核创建的 state 不生效。实测：只留
 * updateListener 时发送按钮可用态完全不更新。可靠通道 = 内核直调实例方法
 * （onUpdate 覆写）与 DOM 事件（input/focus/blur）；占位因此走自绘元素
 * （2026-09-13 起为真实 DOM span；此前是 CSS ::before 叠层，被宿主自定义 CSS 的
 * 伪元素重置杀没）；
 * readOnly 靠 setEditable 的 catch 退 DOM 锁兜底。
 *
 * 职责分工：
 * - 变更回调 = onUpdate 覆写（用户输入 + 程序化 dispatch）+ contentDOM input
 *   （用户输入）双通道，驱动发送按钮可用态/内容缓存
 * - 键盘 = cm keymap（Enter 发送，facet 同受跨副本影响，EnterToSend 是否经此待探针）
 *   + window capture 兜底（Mod-Enter 等：Obsidian 吞命中命令的 Mod 键，75b16ec 机制）
 * - activeEditor 桥 = contentDOM focus/blur（Obsidian 编辑命令路由到本输入）
 * - 编辑器挂进插件组件树（plugin.addChild，kanban 同款生命周期）
 * - removeHighlights 实例遮蔽：裸编辑器 state 无搜索高亮 field，点击/Esc 会崩
 */

export interface EditorRefActions {
  element: HTMLElement;
  contentEl: HTMLElement;
  focus: FunctionType;
  insertText: (text: string) => void;
  setContent: (text: string) => void;
  getContent: () => string;
  clear: () => void;
  setEditable: (editable: boolean) => void;
  toggleHashAtCursor: () => void;
}

interface EditorProps {
  className: string;
  initialContent: string;
  placeholder: string;
  showConfirmBtn: boolean;
  showCancelBtn: boolean;
  tools?: React.ReactNode;
  /** 右侧按钮区顶部插槽（发送/取消键左边；MemoEditor 用来放 普通/任务 滑块） */
  btns?: React.ReactNode;
  onConfirmBtnClick: (content: string) => void;
  onCancelBtnClick: () => void;
  onContentChange: (content: string) => void;
  enterToSend?: boolean;
}

const Editor = forwardRef((props: EditorProps, ref: React.ForwardedRef<EditorRefActions>) => {
  const {
    className,
    initialContent,
    placeholder: placeholderText,
    showConfirmBtn,
    showCancelBtn,
    onConfirmBtnClick: handleConfirmBtnClickCallback,
    onCancelBtnClick: handleCancelBtnClickCallback,
    onContentChange: handleContentChangeCallback,
    enterToSend,
  } = props;

  const mountRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const nativeRef = useRef<unknown>(null);
  const roCompartmentRef = useRef(new Compartment());
  /** 从文档同步 hasContent/草稿缓存（DOM 通道；程序化 dispatch 后也调用） */
  const syncStateRef = useRef<(() => void) | null>(null);
  const cbRef = useRef<{
    confirm: (content: string) => void;
    change: (content: string) => void;
    enterToSend: boolean;
    get?: () => string;
  }>({
    confirm: handleConfirmBtnClickCallback,
    change: handleContentChangeCallback,
    enterToSend: enterToSend === true,
  });
  cbRef.current.confirm = handleConfirmBtnClickCallback;
  cbRef.current.change = handleContentChangeCallback;
  cbRef.current.enterToSend = enterToSend === true;

  const [hasContent, setHasContent] = useState(() => initialContent.length > 0);

  // delight「口袋笔苏醒」：内容从空→有字的一瞬，发送键轻弹一次（图标钮无文字，
  // 不触文字缩放禁）。首帧 ref 即当前态 → 初始载入有缓存内容时不弹
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const prevHasContentRef = useRef(hasContent);
  useEffect(() => {
    if (!prevHasContentRef.current && hasContent) {
      const btn = confirmBtnRef.current;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
      if (btn && !reduceMotion) {
        const anim = btn.animate(
          [
            { transform: 'scale(0.85)', opacity: 0.6, offset: 0 },
            { transform: 'scale(1.05)', opacity: 1, offset: 0.62 },
            { transform: 'scale(1)', opacity: 1, offset: 1 },
          ],
          { duration: 160, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
        );
        anim.onfinish = () => anim.cancel();
      }
    }
    prevHasContentRef.current = hasContent;
  }, [hasContent]);

  useEffect(() => {
    const parent = mountRef.current;
    if (!parent || parent.querySelector('.cm-editor')) {
      return;
    }
    const app: unknown = appStore.getState().dailyNotesState.app;
    const NativeEditor = getNativeMarkdownEditorClass(app);
    if (!NativeEditor) {
      console.error('[rememo] 原生 MarkdownEditor 初始化失败（内核 API 变动，见 native.ts）');
      parent.textContent = '[rememo] editor init failed (see console)';
      return;
    }

    // file 上下文（2026-09-05 定案）：Obsidian 内建文件/标签联想 = 内核 editorSuggest
    // 通道（buildLocalExtensions 内核原版 updateEvent 触发），条件含 editor+file。
    // 此前 file=null 原生联想不工作才自喂 suggest；挂 dev 库真实文件后原生联想可用
    // （kanban 同款），自产 suggest 退役。
    const contextFile: unknown = app?.vault?.getMarkdownFiles?.()?.[0] ?? null;
    const controller = {
      app,
      syncScroll: () => undefined, // 内核滚动处理调 owner.syncScroll（缺了会 TypeError）
      getMode: () => 'source',
      showSearch: () => undefined,
      toggleMode: () => undefined,
      onMarkdownScroll: () => undefined,
      scroll: 0,
      editMode: null,
      get file() {
        return contextFile;
      },
      get path() {
        return contextFile?.path ?? '';
      },
      get editor() {
        return nativeRef.current?.editor;
      },
    };
    const bridgeActiveEditor = (on: boolean) => {
      const ws = app?.workspace;
      if (!ws) return;
      if (on) {
        ws.activeEditor = controller;
      } else if (ws.activeEditor === controller) {
        ws.activeEditor = null;
      }
    };
    const sendFrom = (view: EditorView) => {
      cbRef.current.confirm(view.state.doc.toString());
    };

    class MemoNativeEditor extends NativeEditor {
      constructor(...args: unknown[]) {
        super(...args);
      }

      buildLocalExtensions(): Extension[] {
        // 首设 set() 建态(2026-09-05 反编译定案):最终 state 由首次 set() 构建,扩展 =
        // [getLocalExtensions()(=buildLocalExtensions 覆写,缓存), dynamic, RJ]。
        // 必须 super 保留内核原版(updateEvent/onUpdate/联想触发等都在里面)。
        const exts: Extension[] = super.buildLocalExtensions?.() ?? [];
        // 换行不走 CM6 的 lineWrapping facet：插件侧与内核的 @codemirror 副本不是同一
        // 模块实例，该 facet 进不了内核 state（实测 .cm-content 拿不到 cm-lineWrapping
        // class、white-space 仍是 pre，长行只被横向裁掉）。折行由 editor.less 在
        // .cm-content 上直接 white-space: pre-wrap + overflow-wrap: anywhere 兜底。
        exts.push(
          keymap.of([
            {
              key: 'Enter',
              run: (view) => {
                if (!cbRef.current.enterToSend) return false; // 默认模式：交原生续行/换行
                if (completionStatus(view.state) === 'active') return false; // 联想打开：交联想接受
                // 注意（2026-09-05 待目视收尾）：联想已换内核 editorSuggest（7c65cc9），
                // completionStatus 只对 cm-autocomplete 有效——若内核先吃 Enter 则此判定
                // 永不达（死分支）；若反而不拦，EnterToSend 模式下联想开按 Enter 会误发 memo。
                sendFrom(view);
                return true;
              },
            },
            {
              key: 'Mod-Enter',
              run: (view) => {
                if (cbRef.current.enterToSend) {
                  // 发送模式：Ctrl/Cmd+Enter = 单行换行
                  const head = view.state.selection.main.head;
                  view.dispatch({
                    changes: { from: head, to: head, insert: '\n' },
                    selection: { anchor: head + 1 },
                  });
                  return true;
                }
                sendFrom(view);
                return true;
              },
            },
          ]),
          roCompartmentRef.current.of([]),
        );
        return exts;
      }

      // onUpdate 覆写（2026-09-05 实测为可靠通道之一）：内核 updateEvent 直接调
      // 实例方法，不经过插件侧 facet，故跨副本问题不影响它。曾推入的
      // EditorView.updateListener 属插件自打包 cm6 副本的 facet，对内核创建的
      // state 不生效（实测：只留它时按钮可用态完全不更新）→ 已退役，勿再依赖
      // "插件侧扩展会随建态生效"的假设（同类还有 placeholder/keymap/roCompartment）。
      onUpdate(update: unknown, changed: boolean) {
        super.onUpdate?.(update, changed);
        if (update?.docChanged) {
          const text = update.state.doc.toString();
          setHasContent(text.length > 0);
          cbRef.current.change(text);
        }
      }
    }

    let native: unknown;
    try {
      native = new MemoNativeEditor(app, parent, controller);
    } catch (err) {
      console.error('[rememo] 原生 MarkdownEditor 构造失败', err);
      parent.textContent = '[rememo] editor init failed (see console)';
      return;
    }
    nativeRef.current = native;

    // kanban 同款生命周期：把编辑器挂进插件组件树（addChild → 内核完整 load 链）。
    // 这是与 kanban 接入方式最后未验证的差异（kanban: plugin.addChild(editor)）。
    const plugin: unknown = app?.plugins?.plugins?.['rememo'];
    let addedToPlugin = false;
    if (plugin && typeof plugin.addChild === 'function') {
      try {
        plugin.addChild(native);
        addedToPlugin = true;
      } catch (err) {
        console.error('[rememo] addChild 失败', err);
      }
    }
    // 拿不到插件实例（异常环境）则只靠 cleanup 里的 native.unload 收尾

    const cm: EditorView | undefined = native.cm; // addChild/load 后重取
    if (!cm) {
      console.error('[rememo] 原生实例无 .cm（内核结构变动？）');
      parent.textContent = '[rememo] editor init failed (see console)';
      return;
    }

    // 遮蔽内核"搜索高亮"方法：该功能的 StateField 由主编辑器外层注入，裸编辑器 state
    // 没有；内核点击（onViewClick）与 Esc 会调 removeHighlights → 读缺失 field →
    // RangeError（实测崩输入）。memo 输入无搜索高亮，实例级 no-op 遮蔽。
    const editorWrapper = native.editor;
    if (editorWrapper && typeof editorWrapper.removeHighlights === 'function') {
      editorWrapper.removeHighlights = () => undefined;
      editorWrapper.hasHighlight = () => false;
    }
    viewRef.current = cm;
    cbRef.current.get = () => cm.state.doc.toString();

    // ---- 首次 set() 建态：无条件首设 set()（空串也调）→ 触发 cmInit=false 分支：
    // EditorState.create 用 [getLocalExtensions()=buildLocalExtensions 覆写, dynamic,
    // RJ] 建立最终 state——super 侧内核扩展随之生效（联想等；插件侧 facet 不生效，
    // 见文件头注"跨副本告诫"）。此前 initial 为空时不调 set() → 覆写从未进 state
    // （"时好时坏"根因，fbb137e 定案）。
    const initial = initialContent ?? '';
    try {
      if (typeof native.set === 'function') {
        native.set(initial);
      } else if (initial) {
        native.editor?.setValue?.(initial);
      }
    } catch (err) {
      console.error('[rememo] 设置初始内容失败', err);
    }

    // ---- 输入变更检测（DOM 通道）：打字/删除走 contenteditable 的 input 事件；
    // 粘贴/剪切由 CM6 接管后**不保证**再触发 DOM input（实测 Ctrl+V 后占位词不消失、
    // 发送键仍禁用），故剪贴板类事件在下一拍从文档同步一次。所有同步共用
    // syncFromDoc：驱动发送按钮可用态 + 草稿缓存 + 占位词显隐。
    const syncFromDoc = () => {
      const text = cm.state.doc.toString();
      setHasContent(text.length > 0);
      cbRef.current.change(text);
    };
    const onDomInput = () => syncFromDoc();
    const onClipboardMutation = () => {
      // 等 CM6 的 paste/cut 处理完、文档提交后再读
      window.setTimeout(() => syncFromDoc(), 0);
    };
    // 纯文本粘贴在捕获阶段接管，走内核 wrapper 的 replaceSelection(text, 'paste')：
    // 原生/观察器回填的插入事务可能没有 'paste' userEvent 标注，CM6 历史会把它和
    // 紧邻的上一次删除并成一个撤回步（删掉内容→粘贴→Ctrl+Z，会把删掉的内容一起
    // 撤回来）。显式 userEvent 让历史记为独立一步。图片/文件粘贴不拦，交原链路。
    const onPasteCapture = (event: ClipboardEvent) => {
      const dt = event.clipboardData;
      if (!dt || (dt.files && dt.files.length > 0)) return;
      const text = dt.getData('text/plain');
      if (!text) return;
      const wrapper = (nativeRef.current as {
        editor?: { replaceSelection?: (t: string, ev?: string) => void };
      } | null)?.editor;
      const replace = wrapper?.replaceSelection;
      if (typeof replace !== 'function') return;
      event.preventDefault();
      event.stopPropagation();
      replace.call(wrapper, text, 'paste');
      syncFromDoc();
    };
    cm.contentDOM?.addEventListener('input', onDomInput);
    cm.contentDOM?.addEventListener('paste', onPasteCapture, true);
    cm.contentDOM?.addEventListener('paste', onClipboardMutation);
    cm.contentDOM?.addEventListener('cut', onClipboardMutation);
    cm.contentDOM?.addEventListener('drop', onClipboardMutation);
    syncStateRef.current = syncFromDoc;

    // ---- activeEditor 桥（DOM 通道）：聚焦把本实例接为 activeEditor → Obsidian
    // 编辑器命令（Mod-B/I/E、任务切换等）路由到 memo 输入而非主编辑器 ----
    const onDomFocus = () => {
      bridgeActiveEditor(true);
    };
    const onDomBlur = () => bridgeActiveEditor(false);
    cm.contentDOM?.addEventListener('focus', onDomFocus);
    cm.contentDOM?.addEventListener('blur', onDomBlur);

    // Mod 组合键兜底：Obsidian window capture 会吞命中其命令的 Mod 键（Ctrl+Enter
    // 勾选任务等）→ window 层 capture 拦截执行发送/换行（75b16ec 验证过的机制）
    const detachCapture = attachKeyCapture(cm, [
      {
        match: (e) => !e.shiftKey && (e.ctrlKey || e.metaKey) && !e.altKey && e.key === 'Enter',
        run: (view) => {
          if (cbRef.current.enterToSend) {
            // 发送模式：Ctrl+Enter = 单行换行
            const head = view.state.selection.main.head;
            view.dispatch({
              changes: { from: head, to: head, insert: '\n' },
              selection: { anchor: head + 1 },
            });
          } else {
            sendFrom(view);
          }
        },
      },
    ]);

    return () => {
      detachCapture();
      cm.contentDOM?.removeEventListener('input', onDomInput);
      cm.contentDOM?.removeEventListener('paste', onPasteCapture, true);
      cm.contentDOM?.removeEventListener('paste', onClipboardMutation);
      cm.contentDOM?.removeEventListener('cut', onClipboardMutation);
      cm.contentDOM?.removeEventListener('drop', onClipboardMutation);
      cm.contentDOM?.removeEventListener('focus', onDomFocus);
      cm.contentDOM?.removeEventListener('blur', onDomBlur);
      syncStateRef.current = null;
      bridgeActiveEditor(false);
      nativeRef.current = null;
      viewRef.current = null;
      cbRef.current.get = undefined;
      if (addedToPlugin && typeof plugin?.removeChild === 'function') {
        try {
          plugin.removeChild(native);
        } catch (err) {
          console.error('[rememo] removeChild 卸载异常', err);
        }
      } else {
        try {
          native.unload?.();
        } catch (err) {
          console.error('[rememo] 原生编辑器卸载异常', err);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 只在挂载时建一次，刻意留空依赖（重跑会重建编辑器实例）
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      get element(): HTMLElement {
        return viewRef.current?.dom ?? mountRef.current ?? createDiv();
      },
      get contentEl(): HTMLElement {
        return (viewRef.current?.contentDOM) ?? createDiv();
      },
      focus: () => {
        if (FocusOnEditor) {
          viewRef.current?.focus();
        }
      },
      insertText: (rawText: string) => {
        const view = viewRef.current;
        if (!view) return;
        const sel = view.state.selection.main;
        view.dispatch({
          changes: { from: sel.from, to: sel.from, insert: rawText },
          selection: { anchor: sel.from + rawText.length },
        });
        syncStateRef.current?.();
        view.focus();
      },
      setContent: (text: string) => {
        const view = viewRef.current;
        if (!view) return;
        if (text === view.state.doc.toString()) return;
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: text ?? '' },
          selection: { anchor: text?.length ?? 0 },
        });
        syncStateRef.current?.();
      },
      getContent: (): string => {
        return viewRef.current?.state.doc.toString() ?? '';
      },
      clear: () => {
        const view = viewRef.current;
        if (!view) return;
        // 发送后清空必须重置 undo 历史：dispatch 清空会把"清空"本身记进历史，
        // Ctrl+Z 能把已发送内容整段撤回来；连续几次发送后撤回会把多段旧草稿拼回
        // 一起。内核自己的 clear() 用完整扩展列表重建 state（含内核私有 StateField，
        // 不是插件侧 EditorState.create），历史随新 state 归零；仅当它不可用/抛错时
        // 才退回 dispatch（历史会保留，属降级）。
        const native = nativeRef.current as { clear?: () => void } | null;
        let rebuilt = false;
        if (native && typeof native.clear === 'function') {
          try {
            native.clear();
            rebuilt = true;
          } catch (err) {
            console.error('[rememo] 内核 clear() 失败，退回 dispatch 清空', err);
          }
        }
        if (!rebuilt && view.state.doc.length > 0) {
          view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: '' } });
        }
        syncStateRef.current?.();
      },
      setEditable: (editable: boolean) => {
        const view = viewRef.current;
        if (!view) return;
        try {
          view.dispatch({
            effects: roCompartmentRef.current.reconfigure(
              editable ? [] : EditorState.readOnly.of(true),
            ),
          });
        } catch {
          // roCompartment 属插件副本 facet，对内核 state 不生效时会抛（2026-09-05
          // 实测 updateListener 不触发即此类问题）→ 退回 DOM 锁；此兜底必须保留
          const el = view.contentDOM;
          if (el) el.contentEditable = editable ? 'true' : 'false';
        }
      },
      toggleHashAtCursor: () => {
        const view = viewRef.current;
        if (!view) return;
        const head = view.state.selection.main.head;
        const prev = head > 0 ? view.state.doc.sliceString(head - 1, head) : '';
        if (prev === '#') {
          view.dispatch({ changes: { from: head - 1, to: head, insert: '' } });
        } else {
          view.dispatch({
            changes: { from: head, to: head, insert: '#' },
            selection: { anchor: head + 1 },
          });
        }
        syncStateRef.current?.();
        view.focus();
      },
    }),
    [],
  );

  const handleCommonConfirmBtnClick = () => {
    // 发送前与旧实现一致：以编辑器当前文档为准（编辑器为唯一真相源，缓存由 change 回调维护）
    const content = viewRef.current?.state.doc.toString() ?? '';
    handleConfirmBtnClickCallback(content);
  };

  const handleCommonCancelBtnClick = () => {
    handleCancelBtnClickCallback();
  };

  return (
    <div className={'common-editor-wrapper ' + className}>
      <div
        className={'cm-host' + (hasContent ? '' : ' is-empty')}
        data-placeholder={placeholderText}
        ref={mountRef}
      />
      {/* 占位词 = 真实 DOM 元素（2026-09-13）：旧实现是 .cm-host.is-empty::before + content:attr()，
          正式库自定义 CSS 的 ::before 全局重置会把它杀没。真元素不依赖伪元素；
          挂 cm-host 的兄弟层（cm 挂载点之外）避免与内核清容器/React 重绘打架。
          定位基准 = .common-editor-wrapper（position:relative），对齐 cm 首行（top 由 .cm-content padding 决定，此处与旧伪元素同位） */}
      {!hasContent && <span className="memo-editor-placeholder">{placeholderText}</span>}
      <div className="common-tools-wrapper">
        <div className="common-tools-container">
          <Only when={props.tools !== undefined}>{props.tools}</Only>
        </div>
        <div className="btns-container">
          <Only when={props.btns !== undefined}>{props.btns}</Only>
          <Only when={showCancelBtn}>
            <button className="action-btn cancel-btn" onClick={handleCommonCancelBtnClick}>
              {t('CANCEL EDIT')}
            </button>
          </Only>
          <Only when={showConfirmBtn}>
            <button
              ref={confirmBtnRef}
              className="action-btn confirm-btn"
              disabled={!hasContent}
              onClick={handleCommonConfirmBtnClick}
              title="Send"
            >
              <SendIcon className="icon-img" />
            </button>
          </Only>
        </div>
      </div>
    </div>
  );
});

export default Editor;
