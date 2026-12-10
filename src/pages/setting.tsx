// src/pages/setting.tsx (最終修正版本)
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { showToast } from "zmp-sdk/apis";
import {
  Page,
  Box,
  Text,
  List,
  Icon,
  Modal,
  Button,
  Input,
  Slider,
} from "zmp-ui";
import { useTranslation } from "react-i18next";
import {
  setStorage,
  getStorage,
  setNavigationBarLeftButton,
} from "zmp-sdk/apis";
import { scanQRCode } from "zmp-sdk/apis";
import {
  deptListState,
  selectedDeptIdState,
  ItemData,
  DeptItem,
  DEFAULT_DEPT_ID,
} from "../state";
// 確保導入 useRef
import { useRecoilState } from "recoil";
import { useSyncDeptConfig } from "../hook/useDeptConfig";
const { Item } = List;

// 儲存鍵名
const REMOTE_URL_KEY = "remote_config_url";
const API_KEY_KEY = "remote_api_key";
// 【新增】掃描間隔的儲存鍵名
const SCAN_INTERVAL_KEY = "scan_interval";

// 預設值
const DEFAULT_URL =
  "https://pkiqrcode-one.vercel.app/api/getconfig?file=data.json";
const DEFAULT_API_KEY = "mU0BlViWnUea0ZxxBDP7izWP4fEv7V1uvfiiMGPSqng";
// 【新增】預設掃描間隔 (毫秒)
const DEFAULT_SCAN_INTERVAL = 800;

//const CONFIG_URL_KEY = "remote_config_url";  //删除
//const DEFAULT_CONFIG_URL =
//  "https://pkiqrcode-one.vercel.app/api/getconfig?file=data.json";

const Settingpage = () => {
  const { t } = useTranslation();
  // === Recoil 狀態 ===
  const [deptList, setDeptList] = useRecoilState(deptListState);
  const [selectedDeptId, setSelectedDeptId] =
    useRecoilState(selectedDeptIdState);
  const syncDeptConfig = useSyncDeptConfig();

  // === 本地狀態狀態 ===
  //const [configUrl, setConfigUrl] = useState(DEFAULT_CONFIG_URL);  //删除
  // 設定狀態
  const [configUrl, setConfigUrl] = useState(DEFAULT_URL);
  const [apiKey, setApiKey] = useState(DEFAULT_API_KEY);
  // 【新增】掃描間隔狀態
  const [scanInterval, setScanInterval] = useState(DEFAULT_SCAN_INTERVAL);

  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false); //删除
  const [newUrl, setNewUrl] = useState(""); //删除
  // 彈窗臨時狀態
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [tempUrl, setTempUrl] = useState("");
  const [tempKey, setTempKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false); // 顯示/隱藏 API Key

  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ItemData | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedDetails, setEditedDetails] = useState("");

  // === 關鍵修正：Ref 用於控制初始化只執行一次 ===
  const isInitialized = React.useRef(false);

  // === 計算當前部門的配置項目 ===
  const currentItems = useMemo(() => {
    const dept = deptList.find((d) => d.id === selectedDeptId);
    return dept?.details || [];
  }, [deptList, selectedDeptId]);

  // === 輔助函數：Storage (為了程式碼的完整性，將其放在組件外或使用 Hook 封裝) ===
  const getFromStorage = useCallback(async (key: string) => {
    try {
      const result = await getStorage({ keys: [key] });
      return result[key];
    } catch (error) {
      console.error(`Failed to load ${key}:`, error);
      return null;
    }
  }, []);

  const saveToStorage = useCallback(async (key: string, data: any) => {
    try {
      await setStorage({ data: { [key]: data } });
    } catch (error) {
      console.error(`Failed to save ${key}:`, error);
      throw error;
    }
  }, []);

  // 【新增】處理 Slider 變化的函式
  const handleintervalChange = useCallback(
    async (value: number | number[]) => {
      // 確保只處理單一數值
      const newValue = Array.isArray(value) ? value[0] : value;
      // 強制轉換為整數，因為 setTimeout 只接受整數
      const newIntValue = Math.round(newValue);
      if (newIntValue !== scanInterval) {
        setScanInterval(newIntValue);
        // 將變更存到 Storage
        try {
          await saveToStorage(SCAN_INTERVAL_KEY, newIntValue);
          showToast({
            message: t("saved_interval", { interval: newIntValue }),
            duration: 1500,
          } as any);
        } catch (error) {
          showToast({
            message: t("save_failed"),
            type: "danger",
            duration: 2000,
          } as any);
          console.error("Failed to save scan interval:", error);
        }
      }
    },
    [scanInterval, saveToStorage, t]
  );

  // === 關鍵修正：App 啟動時自動初始化 (確保 ID 有效) ===
  useEffect(() => {
    // 檢查 Ref 標誌，如果已經初始化過，直接退出！
    if (isInitialized.current) {
      return;
    }

    const initApp = async () => {
      let finalSelectedId: string = DEFAULT_DEPT_ID; // 確保有初始值

      try {
        // 1. 讀取所有本地儲存的數據
        const result = await getStorage({
          keys: [
            REMOTE_URL_KEY,
            API_KEY_KEY,
            "mini_app_dept_list",
            "selected_dept_id",
            SCAN_INTERVAL_KEY,
          ], // 【更新】增加 SCAN_INTERVAL_KEY
        });

        // 2. 處理 URL 和 API Key
        const storedUrl = result[REMOTE_URL_KEY] || DEFAULT_URL;
        setConfigUrl(storedUrl);

        const storedApikey = result[API_KEY_KEY] || DEFAULT_API_KEY; // 【修正】使用正確的鍵名 API_KEY_KEY
        setApiKey(storedApikey);

        // 3. 處理掃描間隔
        // 確保讀取出來的是數字，否則使用預設值
        const storedInterval = result[SCAN_INTERVAL_KEY];
        const initialInterval =
          typeof storedInterval === "number"
            ? storedInterval
            : DEFAULT_SCAN_INTERVAL;
        setScanInterval(initialInterval);

        // 4. 處理部門列表和 ID
        let storedDeptList: DeptItem[] = result["mini_app_dept_list"] || [];
        const storedDeptId = result["selected_dept_id"] || "";

        if (storedDeptList.length === 0) {
          // 首次啟動 / Storage 無數據 → 初始化預設部門
          const defaultDept: DeptItem = {
            id: DEFAULT_DEPT_ID,
            details: [],
          };
          storedDeptList = [defaultDept];
          finalSelectedId = DEFAULT_DEPT_ID;
          // 注意：這裡不強制儲存，但為了應用一致性可以保留
          await saveToStorage("mini_app_dept_list", storedDeptList);
          await saveToStorage("selected_dept_id", DEFAULT_DEPT_ID);
          // 新增：儲存延遲預設值
          // 新增：儲存延遲預設值
          await saveToStorage(SCAN_INTERVAL_KEY, DEFAULT_SCAN_INTERVAL);
        } else {
          // 檢查 storedDeptId 是否有效，否則使用第一個部門
          const foundDept = storedDeptList.find((d) => d.id === storedDeptId);
          if (foundDept) {
            finalSelectedId = storedDeptId;
          } else {
            // 這裡保證 list 不為空，所以 safe
            finalSelectedId = storedDeptList[0].id;
          }
        }

        // 5. 設定 Recoil 狀態 (這會觸發組件重新渲染)
        setDeptList(storedDeptList);
        setSelectedDeptId(finalSelectedId);

        // 6. 調用 syncDeptConfig (使用已經確認有效的本地變數 ID)
        syncDeptConfig(finalSelectedId);

        // 7. 設定初始化標誌
        isInitialized.current = true;
      } catch (error) {
        console.error("Settingpage init failed:", error);
        // 即使失敗，也嘗試同步預設配置
        syncDeptConfig(finalSelectedId);
        isInitialized.current = true;
      }
    };

    initApp();
    // 依賴列表只放 syncDeptConfig, setDeptList, setSelectedDeptId，讓它們保持穩定
  }, [syncDeptConfig, setDeptList, setSelectedDeptId]);

  // --- 導航按鈕處理 (保留) ---
  // setting
  useEffect(() => {
    window.history.pushState(null, "", window.location.href);
    const handlePop = (e: PopStateEvent) => {
      e.preventDefault();
      window.history.pushState(null, "", window.location.href);
    };
    window.addEventListener("popstate", handlePop);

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

  // === 載入遠端配置按鈕 ===
  const handlescanfileClick = useCallback(async () => {
    try {
      const { content } = await scanQRCode({});

      if (!content?.trim()) {
        showToast({ message: "掃描取消或無內容", type: "warning" } as any);
        return;
      }

      let parsed: any;

      // 先試 LZ-String 解壓（未來相容）
      try {
        const decompressed = (window as any).LZString?.decompressFromBase64?.(
          content
        );
        if (decompressed) {
          parsed = JSON.parse(decompressed);
        } else {
          throw 0;
        }
      } catch {
        // 不是壓縮格式 → 直接解析
        parsed = JSON.parse(content);
      }

      // 支援兩種格式：新格式（depts + common）或舊完整格式
      let finalDeptList: DeptItem[] = [];

      if (parsed.depts && Array.isArray(parsed.depts)) {
        // ─────── 新格式：共用設定版 ───────
        const commonDetails = parsed.common || [];

        finalDeptList = parsed.depts.map((deptId: string) => {
          const baseItems = [
            { id: 1, title: "Department", details: deptId },
            {
              id: 2,
              title: "Remark",
              details: deptId,
            },
            { id: 3, title: "USERNAME", details: deptId },
          ];

          // 合併共用設定（id 從 4 開始）
          const allDetails = [
            ...baseItems,
            ...commonDetails.map((item: any, idx: number) => ({
              ...item,
              id: item.id || idx + 4, // 確保 id 正確
            })),
          ];

          return {
            id: deptId,
            details: allDetails,
          };
        });
      } else if (parsed.barcodeDept && Array.isArray(parsed.barcodeDept)) {
        // ─────── 舊格式：完整版（向下相容）───────
        finalDeptList = parsed.barcodeDept.map((d: any) => ({
          id: d.id,
          details: d.details || [],
        }));
      } else {
        throw new Error("不支援的 QR Code 格式");
      }

      // 保留本地自訂的 DEFAULT_DEPT_ID
      const hasDefault = finalDeptList.some((d) => d.id === DEFAULT_DEPT_ID);
      if (!hasDefault) {
        const localDefault = deptList.find((d) => d.id === DEFAULT_DEPT_ID);
        if (localDefault) finalDeptList.push(localDefault);
      }

      // 儲存並切換
      setDeptList(finalDeptList);
      await saveToStorage("mini_app_dept_list", finalDeptList);

      let newSelectedId = selectedDeptId ?? "";
      if (
        !newSelectedId ||
        !finalDeptList.some((d) => d.id === newSelectedId)
      ) {
        if (finalDeptList.length > 0) {
          newSelectedId = finalDeptList[0].id;
          setSelectedDeptId(newSelectedId);
          await saveToStorage("selected_dept_id", newSelectedId);
        }
      }

      if (newSelectedId) {
        syncDeptConfig(newSelectedId);
      }

      showToast({
        message: `成功載入 ${finalDeptList.length} 個部門（QR Code）`,
        type: "success",
        duration: 4000,
      } as any);
    } catch (error: any) {
      console.error("QR Code 載入失敗:", error);
      showToast({
        message: error.message || "QR Code 格式錯誤",
        type: "danger",
        duration: 6000,
      } as any);
    }
  }, [
    deptList,
    selectedDeptId,
    setDeptList,
    setSelectedDeptId,
    syncDeptConfig,
    saveToStorage,
  ]);

  // 點擊下載按鈕 → 開啟設定視窗
  const handleDownloadClick = () => {
    setTempUrl(configUrl);
    setTempKey(apiKey);
    setShowApiKey(false);
    setIsConfigModalOpen(true);
  };

  // 確認下載
  const handleConfirmDownload = async () => {
    if (!tempUrl.trim()) {
      showToast({ message: "Remote URL", type: "warning" } as any);
      return;
    }

    // 儲存設定
    setConfigUrl(tempUrl);
    setApiKey(tempKey);
    await Promise.all([
      saveToStorage(REMOTE_URL_KEY, tempUrl),
      saveToStorage(API_KEY_KEY, tempKey),
    ]);

    setIsConfigModalOpen(false);
    showToast({
      message: t("loading_config"),
      type: "loading",
      duration: 0,
    } as any);

    try {
      const res = await fetch(`${tempUrl}&t=${Date.now()}`, {
        headers: {
          Authorization: `Bearer ${tempKey}`,
          Accept: "application/json",
        },
      });

      if (!res.ok) throw new Error(`load_failed: (${res.status})`);

      const data = await res.json();
      if (!data?.barcodeDept?.length) throw new Error("Invalid data");

      const newList = data.barcodeDept.map((d: any) => ({
        id: d.id,
        details: d.details || [],
      }));

      // 保留本地自訂部門
      const localDefault = deptList.find((d) => d.id === DEFAULT_DEPT_ID);
      if (localDefault && !newList.some((d: any) => d.id === DEFAULT_DEPT_ID)) {
        newList.push(localDefault);
      }

      setDeptList(newList);
      await saveToStorage("mini_app_dept_list", newList);
      // 自動選第一個部門（如果當前不存在）

      const newId = newList.some((d: any) => d.id === selectedDeptId)
        ? selectedDeptId
        : newList[0].id;

      setSelectedDeptId(newId);
      await saveToStorage("selected_dept_id", newId);
      syncDeptConfig(newId);

      showToast({
        message: t("loaded_departments", { count: newList.length }),
        type: "success",
        duration: 3000,
      } as any);
    } catch (error: any) {
      console.error("Load remote config error:", error);
      let msg = error.message || "Unknown error";
      if (msg.includes("Failed to fetch")) msg = "Network error";
      else if (msg.includes("401")) msg = "Invalid API key";
      else if (msg.includes("404")) msg = "data.json not found";

      showToast({
        message: t("load_failed", { error: msg }),
        type: "danger",
        duration: 6000,
      } as any);
    }
  };

  // === 部門選擇處理 ===
  const handleDeptSelect = useCallback(
    async (deptId: string) => {
      setSelectedDeptId(deptId);
      await saveToStorage("selected_dept_id", deptId);
      setIsDeptModalOpen(false);
      // 強制同步所選部門
      syncDeptConfig(deptId);
      showToast({
        message: t("switched_to", { dept: deptId }),
        duration: 2000,
      } as any);
    },
    [syncDeptConfig, saveToStorage, setSelectedDeptId, t]
  );

  // === 項目查看與編輯 ===
  const handleItemClick = (item: ItemData) => {
    setSelectedItem(item);
    setEditedDetails(item.details);
    setIsEditing(false);
    setIsItemModalOpen(true);
  };

  const handleItemSave = async () => {
    if (selectedItem) {
      const updatedItems = currentItems.map((i) =>
        i.id === selectedItem.id ? { ...i, details: editedDetails } : i
      );
      const updatedDeptList = deptList.map((d) =>
        d.id === selectedDeptId ? { ...d, details: updatedItems } : d
      );
      setDeptList(updatedDeptList);
      await saveToStorage("mini_app_dept_list", updatedDeptList);
      setIsItemModalOpen(false);
      // 更新後重新同步 config
      if (selectedDeptId) {
        syncDeptConfig(selectedDeptId);
      }
    }
  };

  const handleCloseItemModal = () => {
    setIsItemModalOpen(false);
    setIsEditing(false);
  };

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
                onClick={() => handleDeptSelect(dept.id)}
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

  /* 遠端設定彈窗（多行URL + 顯示隱藏API Key + 掃描延遲） */

  const UrlModal = (
    <Modal
      visible={isConfigModalOpen}
      title={t("edit_remote_config")} // 修正標題
      onClose={() => setIsConfigModalOpen(false)}
      maskClosable={true}
      actions={[
        { text: t("cancel"), close: true },
        { text: t("save"), highLight: true, onClick: handleConfirmDownload },
      ]}
    >
      <Box p={5} className="space-y-5">
        {/* Remote URL - 多行輸入 */}
        <div>
          <Text className="text-sm font-medium mb-2">Remote URL</Text>
          <Input.TextArea
            value={tempUrl}
            onChange={(e) => setTempUrl(e.target.value)}
            placeholder="JSON url..."
            rows={4}
            className="font-mono text-xs"
          />
        </div>

        {/* API Key - 帶小眼睛 */}
        <div>
          <Text className="text-sm font-medium mb-2">API Key</Text>
          <Input
            type={showApiKey ? "text" : "password"}
            value={tempKey}
            onChange={(e) => setTempKey(e.target.value)}
            placeholder="API Key"
            suffix={
              <Button
                size="small"
                variant="tertiary"
                icon={<Icon icon={showApiKey ? "zi-eye" : "zi-eye-slash"} />} // 【修正】圖標應為 zi-eye 和 zi-eye-slash
                onClick={() => setShowApiKey(!showApiKey)}
              />
            }
          />
        </div>
      </Box>
    </Modal>
  );

  return (
    <Page className="flex flex-col">
      {/* 標題欄 + 下載按鈕 */}
      <Box
        flex
        justifyContent="space-between"
        alignItems="center"
        p={4}
        className="bg-white border-b border-gray-200"
      >
        <Text.Title size="large">{t("configuration")}</Text.Title>
        {/* QR Code 掃描按鈕 */}
        <Box flex alignItems="center" className="gap-3">
          {/*用 <>...</> 或 <React.Fragment> 包起來*/}
          <>
            <Button
              size="small"
              icon={<Icon icon="zi-camera" />}
              onClick={handlescanfileClick}
              variant="secondary"
            />
            <Button
              size="small"
              icon={<Icon icon="zi-download-solid" />}
              onClick={handleDownloadClick}
              variant="secondary"
            />
          </>
        </Box>
      </Box>

      {/* 內容區 */}
      <Box p={4} className="flex-1 overflow-y-auto">
        <Text.Title size="large" mt={8} mb={4}>
          {t("device")}
        </Text.Title>
        {/* 當前部門提示 */}
        <Box
          flex
          justifyContent="space-between"
          alignItems="center"
          p={2}
          className="bg-white"
        >
          <Box p={1} className="w-full">
            {/* 【更新】綁定 value 和 onChange */}
            <Slider
              value={scanInterval} // 【更新】綁定狀態值
              min={500}
              max={3000}
              step={1}
              showValue // 顯示當前值
              label={t("Scan_interval") + ` (${scanInterval}ms)`} // 【修正】標籤顯示當前值
              onChange={handleintervalChange} // 【更新】綁定處理函式
            />
          </Box>
        </Box>
        {/* Local */}
        <Text.Title size="large" mt={8} mb={4}>
          {t("local")}
        </Text.Title>

        {/* 當前部門提示 */}
        <Box
          flex
          justifyContent="space-between"
          alignItems="center"
          p={4}
          className="bg-white"
        >
          {/* 部門切換按鈕 */}
          <Text size="large" className="font-medium text-gray-700">
            {t("current_items", { count: currentItems.length })}
          </Text>

          {/* 部門切換按鈕 */}
          <Button
            variant="primary"
            onClick={() => setIsDeptModalOpen(true)}
            disabled={deptList.length === 0}
            className="text-second font-bold !h-12 !w-50"
          >
            {selectedDeptId || "None"}
          </Button>
        </Box>

        {/* 配置列表 */}
        <List>
          {currentItems.map((item) => (
            <Item
              key={item.id}
              className="py-1"
              title={item.title}
              description={item.details}
              suffix={<Icon icon="zi-chevron-right" />}
              onClick={() => handleItemClick(item)}
            />
          ))}
        </List>

        {currentItems.length === 0 && (
          <Box mt={4} className="text-center">
            <Text className="text-gray-500">{t("no_config_items")}</Text>
          </Box>
        )}
      </Box>

      {/* 項目編輯 Modal */}
      {selectedItem && (
        <Modal
          visible={isItemModalOpen}
          title={
            isEditing
              ? `${t("edit")}: ${selectedItem.title}`
              : selectedItem.title
          }
          onClose={handleCloseItemModal}
          maskClosable={true}
          actions={[
            { text: t("cancel"), close: true, onClick: handleCloseItemModal },
            ...(!isEditing
              ? [
                  {
                    text: t("edit"),
                    onClick: () => setIsEditing(true),
                    highLight: true,
                  },
                ]
              : []),
            ...(isEditing
              ? [{ text: t("save"), onClick: handleItemSave, highLight: true }]
              : []),
          ]}
        >
          <Box p={4}>
            {!isEditing ? (
              <Text>{selectedItem.details}</Text>
            ) : (
              <Input.TextArea
                label={t("detail")}
                value={editedDetails}
                onChange={(e) => setEditedDetails(e.target.value)}
                rows={4}
              />
            )}
          </Box>
        </Modal>
      )}

      {/* 部門選擇 Modal */}
      {DeptModal}

      {/* URL 編輯 Modal */}
      {UrlModal}
    </Page>
  );
};

export default Settingpage;
