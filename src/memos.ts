import { debounce, HoverPopover, ItemView, Platform, TFile, WorkspaceLeaf } from 'obsidian';
import { MEMOS_VIEW_TYPE } from './constants';
import { applyContentFontSize } from './setting';
import React from 'react';
import ReactDOM from 'react-dom';
import App from './App';
import type MemosPlugin from './index';
import { dailyNotesService, globalStateService, memoService } from './services';
import { getDateFromFile } from 'obsidian-daily-notes-interface';
import appStore from './stores/appStore';
import { preloadSendSound } from './helpers/sendSound';

export class Memos extends ItemView {
  plugin: MemosPlugin;
  hoverPopover: HoverPopover | null;
  private memosComponent: React.ReactElement;
  private modeObserver: ResizeObserver | null = null;
  private modeTimer = 0;

  constructor(leaf: WorkspaceLeaf, plugin: MemosPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getDisplayText(): string {
    // TODO: Make this interactive: Either the active workspace or the local graph
    return 'Rememo';
  }

  getIcon(): string {
    // Obsidian 内置图标（与 ribbon 一致）：气泡堆
    return 'bubbles';
  }

  getViewType(): string {
    return MEMOS_VIEW_TYPE;
  }

  private async onFileDeleted(file: TFile): Promise<void> {
    if (getDateFromFile(file, 'day')) {
      await dailyNotesService.getMyAllDailyNotes();
      memoService.clearMemos();
      void memoService.fetchAllMemos();
    }
  }

  private async onFileModified(file: TFile): Promise<void> {
    const date = getDateFromFile(file, 'day');
    if (date && this.memosComponent) {
      // 增量：只重读变化的文件，避免全量重读所有日记
      void memoService.fetchMemosFromFile(file);
    }
  }

  private onFileCreated(file: TFile): void {
    if (this.app.workspace.layoutReady && this.memosComponent) {
      if (getDateFromFile(file, 'day')) {
        void dailyNotesService.getMyAllDailyNotes();
        // memoService.clearMemos();
        // memoService.fetchAllMemos();
      }
    }
  }

  /**
   * 侧栏形态确定性判定（2026-12-12 重写）：
   *   移动端恒抽屉；桌面 = 叶宽 ≤875 且未勾「Always Show Leaf Sidebar on PC」时抽屉，否则常驻。
   *   旧实现只挂在 workspace 'resize' 且开视图不评估 → 同一宽度时而常驻时而收起。
   * 触发：视图打开、本叶容器尺寸变化（ResizeObserver）、设置保存（index.ts 通知）。
   */
  syncResponsiveMode = (): void => {
    const width = this.containerEl?.clientWidth ?? 0;
    if (!width) {
      // 未布局/后台标签页宽度为 0：保持现状，等 ResizeObserver 报告真实宽度
      return;
    }
    const drawer = Platform.isMobile || (width <= 875 && !this.plugin.settings.ShowLeftSideBar);
    this.containerEl.classList.toggle('mobile-view', drawer);
    globalStateService.setIsMobileView(drawer);
    if (!drawer) {
      // 回到常驻态：清掉可能仍开着的抽屉状态（body 的 mobile-show-sidebar）
      globalStateService.setShowSiderbarInMobileView(false);
    }
  };

  private startModeObserver(): void {
    this.modeObserver?.disconnect();
    this.modeObserver = new ResizeObserver(() => {
      window.clearTimeout(this.modeTimer);
      this.modeTimer = window.setTimeout(() => this.syncResponsiveMode(), 120);
    });
    this.modeObserver.observe(this.containerEl);
  }

  async onOpen(): Promise<void> {
    this.registerEvent(this.app.vault.on('create', (file) => this.onFileCreated(file)));
    this.registerEvent(this.app.vault.on('delete', (file) => this.onFileDeleted(file)));
    this.registerEvent(this.app.vault.on('modify', debounce((file) => this.onFileModified(file), 2000, true)));

    dailyNotesService.getApp(this.app);

    // 视图重开：关闭期间 vault 监听已随 registerEvent 解绑，标记数据过期 → 页面挂载走一次全量重读
    // （视图打开频率低，不影响"切页不重读"的跳动修复；2026-09-10）
    memoService.invalidate();

    // 把设置注入响应式 store（组件经 context 订阅，实现响应式）
    appStore.dispatch({ type: 'SET_SETTINGS', payload: { settings: this.plugin.settings } });
    // 自定义字号：每次打开视图应用一次（设置页改动由 saveSettings 即时应用）
    applyContentFontSize(this.plugin.settings);

    // 发送音效预读+预解码：发送那刻起播没有"读盘+解码"延迟（2026-09-10）
    preloadSendSound(this.plugin.settings);

    MemoHeading = this.plugin.settings.MemoHeading;
    DefaultPrefix = this.plugin.settings.DefaultPrefix;
    DefaultEditorLocation = this.plugin.settings.DefaultEditorLocation;
    UseButtonToShowEditor = this.plugin.settings.UseButtonToShowEditor;
    FocusOnEditor = this.plugin.settings.FocusOnEditor;
    HideDoneTasks = this.plugin.settings.HideDoneTasks;
    OpenMemosAutomatically = this.plugin.settings.OpenMemosAutomatically;
    AutoSaveWhenOnMobile = this.plugin.settings.AutoSaveWhenOnMobile;
    DefaultDarkBackgroundImage = this.plugin.settings.DefaultDarkBackgroundImage;
    DefaultLightBackgroundImage = this.plugin.settings.DefaultLightBackgroundImage;

    // 侧栏形态：先按当前叶宽/平台定好再挂载，避免开视图瞬间的常驻→抽屉跳变
    this.startModeObserver();
    this.syncResponsiveMode();

    this.memosComponent = React.createElement(App);

    ReactDOM.render(this.memosComponent, this.contentEl);
  }

  async onClose() {
    this.modeObserver?.disconnect();
    this.modeObserver = null;
    window.clearTimeout(this.modeTimer);
  }
}

/** Memo 区标题（2026-09-10 合并旧「插入标题/解析标题」两键）：写入其下、只读其下，缺失自动创建 */
export let MemoHeading: string;
export let DefaultPrefix: string;
export let DefaultEditorLocation: string;
export let UseButtonToShowEditor: boolean;
export let FocusOnEditor: boolean;
export let HideDoneTasks: boolean;
export let OpenMemosAutomatically: boolean;
export let AutoSaveWhenOnMobile: boolean;
export let DefaultDarkBackgroundImage: string;
export let DefaultLightBackgroundImage: string;
