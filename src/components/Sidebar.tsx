import { useContext, useEffect, useRef } from 'react';
import appContext from '../stores/appContext';
import { SHOW_SIDERBAR_MOBILE_CLASSNAME } from '../helpers/consts';
import { globalStateService } from '../services';
import UserBanner from './UserBanner';
import SidebarNav from './SidebarNav';
import QueryList from './QueryList';
import TagList from './TagList';
import UsageHeatMap from './UsageHeatMap';
import '../less/siderbar.less';
import React from 'react';

type Props = object;

const Sidebar: React.FC<Props> = () => {
  const {
    locationState,
    globalState: { isMobileView, showSiderbarInMobileView },
    settingsState: { settings },
  } = useContext(appContext);
  const wrapperElRef = useRef<HTMLElement>(null);

  // 路由切换时收起抽屉（移动端 / 窄窗）
  useEffect(() => {
    globalStateService.setShowSiderbarInMobileView(false);
  }, [locationState]);

  // 抽屉开合 = body 上的 mobile-show-sidebar；卸载时确保清掉
  useEffect(() => {
    document.body.classList.toggle(SHOW_SIDERBAR_MOBILE_CLASSNAME, showSiderbarInMobileView);
    return () => document.body.classList.remove(SHOW_SIDERBAR_MOBILE_CLASSNAME);
  }, [showSiderbarInMobileView]);

  // 抽屉打开期间：点侧栏外（含遮罩）或按 Esc 关闭；随开合挂/卸监听（2026-12-12）
  useEffect(() => {
    if (!isMobileView || !showSiderbarInMobileView) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (!wrapperElRef.current?.contains(event.target as Node)) {
        globalStateService.setShowSiderbarInMobileView(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        globalStateService.setShowSiderbarInMobileView(false);
      }
    };
    window.addEventListener('click', handleClickOutside, { capture: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClickOutside, { capture: true });
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileView, showSiderbarInMobileView]);

  return (
    <aside className="memos-sidebar-wrapper" ref={wrapperElRef}>
      <UserBanner />
      {settings.ShowHeatMap ? <UsageHeatMap /> : null}
      <SidebarNav />
      <QueryList />
      <TagList />
    </aside>
  );
};

export default Sidebar;
