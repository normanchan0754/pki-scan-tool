// src/pages/index.tsx
import React, { useEffect, useCallback, useState } from "react";
import {
  useRecoilState,
  useResetRecoilState,
  // 引入 useRef
} from "recoil";
import { Page, Box, Text, List, Icon, Modal, Button } from "zmp-ui";
import { CartPreview } from "./preview"; // 確保路徑正確
import { Divider } from "../components/divider";
import { ManualGuide } from "../components/ManualGuide";
import {
  getStorage,
  setStorage,
  setNavigationBarLeftButton,
  showToast,
} from "zmp-sdk/apis";
import { useNavigate } from "react-router-dom";
import { useSyncDeptConfig } from "../hook/useDeptConfig";
import { useTranslation } from "react-i18next";

import {
  scanItemsState,
  deptListState,
  selectedDeptIdState,
  currentConfigState,
  DeptItem,
  ItemData,
  DEFAULT_DEPT_ID,
  DEFAULT_DEPT_CONFIG,
} from "../state";
import { convertItemsToConfig } from "../utils/config";

const { Item } = List;

// Storage Keys
const CURRENT_ITEMS_KEY = "current_mini_app_items";
const DEPT_LIST_KEY = "mini_app_dept_list";
const DEFAULT_TITLE_KEY = "app_title";
const SELECTED_DEPT_ID_KEY = "selected_dept_id";

const getFromStorage = async (key: string) => {
  try {
    const result = await getStorage({ keys: [key] });
    return result[key];
  } catch (error) {
    console.error(`Failed to load data for ${key}:`, error);
    return null;
  }
};

const saveToStorage = async (key: string, data: any) => {
  try {
    await setStorage({
      data: { [key]: data },
    });
  } catch (error) {
    console.error(`Failed to save data for ${key}:`, error);
    throw error;
  }
};

const HomePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // === Recoil 狀態 ===
  const [items, setItems] = useRecoilState(scanItemsState);
  const resetItems = useResetRecoilState(scanItemsState);

  const [deptList, setDeptList] = useRecoilState(deptListState);
  const [selectedDeptId, setSelectedDeptId] =
    useRecoilState(selectedDeptIdState);

  const [currentConfig, setCurrentConfig] = useRecoilState(currentConfigState);

  const [headerTitle, setHeaderTitle] = useState(t(DEFAULT_TITLE_KEY));
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ItemData | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // === 關鍵修正：Ref 用於控制初始化只執行一次 ===
  const isInitialized = React.useRef(false);

  const syncDeptConfig = useSyncDeptConfig();

  // === 關鍵修正：App 啟動時自動初始化 (合併所有載入邏輯 & 使用 Ref) ===
  useEffect(() => {
    if (isInitialized.current) {
      return;
    }

    const initApp = async () => {
      let finalSelectedId = DEFAULT_DEPT_ID;

      try {
        const result = await getStorage({
          keys: [CURRENT_ITEMS_KEY, DEPT_LIST_KEY, SELECTED_DEPT_ID_KEY],
        });

        let storedDeptList: DeptItem[] = result[DEPT_LIST_KEY] || [];
        const storedDeptId = result[SELECTED_DEPT_ID_KEY] || "";
        const loadedConfigItems: ItemData[] = result[CURRENT_ITEMS_KEY] || [];

        // A. 處理 Items
        setItems(loadedConfigItems);

        // B. 處理部門列表和 ID
        if (storedDeptList.length === 0) {
          console.log(
            "App Initialization: Creating default department config."
          );
          const defaultDept: DeptItem = {
            id: DEFAULT_DEPT_ID,
            details: [],
          };
          storedDeptList = [defaultDept];
          finalSelectedId = DEFAULT_DEPT_ID;

          await saveToStorage(DEPT_LIST_KEY, storedDeptList);
          await saveToStorage(SELECTED_DEPT_ID_KEY, DEFAULT_DEPT_ID);
        } else {
          const foundDept = storedDeptList.find((d) => d.id === storedDeptId);
          if (foundDept) {
            finalSelectedId = storedDeptId;
          } else {
            finalSelectedId = storedDeptList[0].id;
          }
        }

        // 3. 設定 Recoil 狀態
        setDeptList(storedDeptList);
        setSelectedDeptId(finalSelectedId);

        // 4. 調用 syncDeptConfig (確保 currentConfig 被設定)
        syncDeptConfig(finalSelectedId);

        isInitialized.current = true;
      } catch (error) {
        console.error("App init failed:", error);
        // 確保即使初始化失敗，也嘗試同步配置（使用 finalSelectedId）
        syncDeptConfig(finalSelectedId);
        isInitialized.current = true;
      }
    };

    initApp();
  }, [syncDeptConfig, setDeptList, setSelectedDeptId, setItems]);

  // 標用左滑和BACK
  // --- 導航與按鈕處理 ---
  useEffect(() => {
    // 阻止返回/左滑
    window.history.pushState(null, "", window.location.href);
    const handlePop = (e: PopStateEvent) => {
      e.preventDefault();
      window.history.pushState(null, "", window.location.href);
    };
    window.addEventListener("popstate", handlePop);

    // 禁用原生左上角 '<' 按鈕
    const disableBackButton = async () => {
      try {
        await setNavigationBarLeftButton({ type: "none" });
      } catch (error) {
        console.error("Failed to set navigation bar left button:", error);
      }
    };

    disableBackButton();

    return () => {
      window.removeEventListener("popstate", handlePop);
    };
  }, []);
  // 同步標題
  useEffect(() => {
    setHeaderTitle(selectedDeptId || t(DEFAULT_TITLE_KEY));
  }, [selectedDeptId, t]);

  // === 部門選擇處理 ===
  const handleDeptSelect = useCallback(
    async (deptId: string, deptItems: ItemData[]) => {
      const configToUse = convertItemsToConfig(deptItems);
      setCurrentConfig(configToUse);

      setSelectedDeptId(deptId);

      await saveToStorage(SELECTED_DEPT_ID_KEY, deptId);

      // 切換部門時清除舊的掃描資料
      resetItems();
      await saveToStorage(CURRENT_ITEMS_KEY, []);

      setIsDeptModalOpen(false);

      showToast({
        message: t("switch_dept", { dept: deptId }),
        type: "Success",
        duration: 500,
      } as any);
    },
    [setCurrentConfig, setSelectedDeptId, resetItems, t]
  );

  // === 清除所有掃描結果 ===
  const handleClearAll = async () => {
    setItems([]);
    await saveToStorage(CURRENT_ITEMS_KEY, []);
    setShowDeleteConfirm(false);
  };

  // === 列表項目操作 ===
  const handleItemClick = (item: ItemData) => {
    setSelectedItem(item);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedItem(null);
  };

  const handleItemDelete = async () => {
    if (selectedItem) {
      const updatedItems = items.filter((i) => i.id !== selectedItem.id);

      setItems(updatedItems);

      try {
        await saveToStorage(CURRENT_ITEMS_KEY, updatedItems);
        showToast({ message: t("delete_item"), type: "success" } as any);
      } catch (error) {
        console.error(error);
        showToast({ message: t("save_failed"), type: "danger" } as any);
      }
      handleCloseModal();
    }
  };

  // === 部門選擇 Modal ===
  const DeptModal = (
    <Modal
      visible={isDeptModalOpen}
      title={t("select_config")}
      onClose={() => setIsDeptModalOpen(false)}
      maskClosable={true}
      actions={[{ text: t("cancel"), close: true }]}
    >
      <Box p={4}>
        {deptList.length > 0 ? (
          <List>
            {deptList.map((dept) => (
              <Item
                key={dept.id}
                title={dept.id}
                suffix={
                  dept.id === selectedDeptId ? (
                    <Icon
                      icon="zi-check-circle-solid"
                      className="text-primary"
                    />
                  ) : null
                }
                onClick={() => handleDeptSelect(dept.id, dept.details)}
                className={dept.id === selectedDeptId ? "bg-gray-100" : ""}
              />
            ))}
          </List>
        ) : (
          <Text>{t("please_load_config")}</Text>
        )}
      </Box>
    </Modal>
  );

  const bottomBarHeight = "80px";

  return (
<Page className="flex flex-col h-full">
    {/* 1. 顶部 Header (固定) */}
    <Box
        flex
        alignItems="center"
        flexDirection="row"
        justifyContent="space-between"
        // 确保顶部导航栏不滚动
        className="bg-primary text-white p-2 flex-shrink-0" 
    >
        <Icon
            icon="zi-list-1"
            size={24}
            className="ml-2"
            style={{ color: "#FFFFFF" }}
        />

        <Button
            size="small"
            onClick={() => setIsDeptModalOpen(true)}
            variant="secondary"
            disabled={deptList.length === 0 || items.length !== 0}
            className="w-60"
            style={{
                marginLeft: "auto",
                marginRight: "auto",
                paddingTop: 0,
                paddingBottom: 0,
            }}
        >
            <Box
                flex
                alignItems="center"
                style={{ height: "100%", justifyContent: "center" }}
            >
                {headerTitle}
            </Box>
        </Button>

        {/* DELETE 按鈕：永遠存在，根據 items 啟用/禁用 */}
        <Button
            size="small"
            variant="primary"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={items.length === 0}
            className="mr-2"
            style={{
                minWidth: 40,
                padding: "0 8px",
                backgroundColor: "var(--zmp-primary-color)",
                borderColor: "var(--zmp-primary-color)",
                opacity: items.length === 0 ? 0.5 : 1,
            }}
        >
            <Icon
                icon="zi-delete"
                size={20}
                style={{
                    color:
                        items.length === 0 ? "var(--zmp-primary-color)" : "#FFFFFF",
                }}
            />
        </Button>
    </Box>

    {/* --- 2. 扫描列表 (可滚动) --- */}
    <Box 
        p={4} 
        // 关键设置：flex-1 占据剩余空间，overflow-y-auto 允许内部内容滚动
        className="flex-1 overflow-y-auto"
        // 移除原有的 style={{ marginBottom: bottomBarHeight }}，因为 flex 布局会自动处理
    >
        <List>
            {items.map((item) => (
                <Item
                    key={item.id}
                    className="py-1"
                    title={item.title}
                    subTitle={item.details}
                    suffix={<Icon icon="zi-chevron-right" />}
                    onClick={() => handleItemClick(item)}
                />
            ))}
        </List>
        {items.length === 0 && (
            <Box mt={4} className="text-center">
                <ManualGuide />
            </Box>
        )}
    </Box>

    {/* 3. Modal 和 Divider (一般不影响布局) */}
    {selectedItem && (
        <Modal
            visible={isModalOpen}
            title={selectedItem.title}
            onClose={handleCloseModal}
            maskClosable={true}
            actions={[
                { text: t("cancel"), close: true, onClick: handleCloseModal },
                { text: t("delete"), danger: true, onClick: handleItemDelete },
            ]}
        >
            <Box p={4}>
                <Text>{selectedItem.details}</Text>
            </Box>
        </Modal>
    )}

    {/* === 清除所有確認 Modal === */}
    <Modal
        visible={showDeleteConfirm}
        title={t("delete_all_confirm")}
        onClose={() => setShowDeleteConfirm(false)}
        maskClosable={true}
        actions={[
            { text: t("cancel"), close: true },
            {
                text: t("confirm_clear"),
                danger: true,
                highLight: true,
                onClick: handleClearAll,
            },
        ]}
    >
        <Box p={4} className="text-center">
            <Text>{t("delete_all_desc", { count: items.length })}</Text>
        </Box>
    </Modal>

    {/* <Divider size={32} className="flex-1" /> // 移除或调整：此处 flex-1 可能导致布局问题，如果不需要它来填充空间，就移除。 */}
    {DeptModal}

    {/* 4. CartPreview component / 底部导航栏 (固定) */}
    {/* 使用 flex-shrink-0 确保它在 flex 容器中保持其高度 */}
    <Box className="flex-shrink-0">
        <CartPreview />
    </Box>
</Page>
  );
};

export default HomePage;
