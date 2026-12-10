// navigation-bar.tsx
import React, { useEffect, useState } from "react";
import { BottomNavigation, Icon } from "zmp-ui";
import { useNavigate, useLocation } from "react-router-dom";
import { useSetRecoilState, useRecoilValue, useResetRecoilState } from "recoil";
import { useTranslation } from "react-i18next";
import { activeTabState, scanItemsState } from "../state";

function NavigationBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const setActiveTabRecoil = useSetRecoilState(activeTabState);

  const navItems = [
    { path: "/", labelKey: "nav_home", icon: <Icon icon="zi-home" /> },
    { path: "/Settingpage", labelKey: "nav_setting", icon: <Icon icon="zi-setting" /> },
    { path: "/Aboutpage", labelKey: "nav_about", icon: <Icon icon="zi-info-circle-solid" /> },
  ];

  // 從 Recoil 讀取 scanItems，用來判斷是否隱藏 nav
  const items = useRecoilValue(scanItemsState);
  const resetItems = useResetRecoilState(scanItemsState);

  // 本地 activeTab 狀態
  const [activeTab, setActiveTab] = useState(location.pathname);

  // 判斷是否隱藏導航欄（有掃描資料時）
  const shouldHideNav = items.length > 0;

  // 雙向同步：URL ↔ activeTab ↔ Recoil
  useEffect(() => {
    const validPath = navItems.some((item) => item.path === location.pathname)
      ? location.pathname
      : "/"; // fallback

    if (activeTab !== validPath) {
      setActiveTab(validPath);
    }
    setActiveTabRecoil(validPath);
  }, [location.pathname, setActiveTabRecoil]);

  // 當 activeTab 變時，導航到對應頁面
  useEffect(() => {
    if (activeTab !== location.pathname) {
      navigate(activeTab, { replace: true });
    }
  }, [activeTab, navigate, location.pathname]);

  // 處理 Tab 點擊
  const handleTabChange = (key: string) => {
    setActiveTab(key);
  };

  // 如果有掃描資料，隱藏導航欄
  if (shouldHideNav) {
    return null;
  }

  return (
    <BottomNavigation
      id="bottom-nav"
      activeKey={activeTab}
      onChange={handleTabChange}
    >
      {navItems.map(({ path, labelKey, icon }) => (
        <BottomNavigation.Item key={path} label={t(labelKey)} icon={icon} />
      ))}
    </BottomNavigation>
  );
}

export default NavigationBar;