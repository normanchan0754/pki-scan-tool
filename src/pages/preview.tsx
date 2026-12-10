// src/components/preview.tsx
import React, { FC, useState, useRef, useEffect } from "react";
import { Box, Button, Text, Icon, Modal } from "zmp-ui";
import {
  scanQRCode,
  showToast,
  openShareSheet,
  downloadFile,
  getUserInfo,
  AppError,
  getStorage
} from "zmp-sdk/apis";
import { useTranslation } from "react-i18next";

import {
  useRecoilValue,
  useResetRecoilState,
  useRecoilCallback,
  useRecoilState,
  useGetRecoilValueInfo_UNSTABLE,
} from "recoil";
import {
  currentConfigState,
  scanItemsState,
  selectedDeptIdState,
  DeptConfig,
} from "../state";
import { useSyncDeptConfig } from "../hook/useDeptConfig";
// 【新增】掃描間隔常數
const SCAN_INTERVAL_KEY = "scan_interval";
const DEFAULT_SCAN_INTERVAL = 800;

interface ItemData {
  id: number;
  title: string;
  details: string;
  original: string;
}

const getCurrentDateTime = () => {
  const now = new Date();
  return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(
    2,
    "0"
  )}${String(now.getMinutes()).padStart(2, "0")}${String(
    now.getSeconds()
  ).padStart(2, "0")}`;
};

export const CartPreview: FC = () => {
  const { t } = useTranslation();
  // 這裡的 config 依賴於 Recoil 異步更新，主要用於 checkAndAddItem 的回退邏輯
  const config = useRecoilValue(currentConfigState);
  const items = useRecoilValue(scanItemsState);
  const selectedDeptId = useRecoilValue(selectedDeptIdState);
  const resetItems = useResetRecoilState(scanItemsState);
  // 【新增】掃描間隔狀態
  const [scanInterval, setScanInterval] = useState(DEFAULT_SCAN_INTERVAL);

  const [isScanning, setIsScanning] = useState(false);
  const [showUploadConfirm, setShowUploadConfirm] = useState(false);
  const [showShardConfirm, setshowShardConfirm] = useState(false);
  const isScanningRef = useRef(false);
  const scanPromiseRef = useRef<Promise<any> | null>(null);

  const touchStartTime = useRef<number>(0);
const longPressTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shareExecutedRef = useRef(false);

  // 【新增】載入掃描間隔
  useEffect(() => {
    const loadInterval = async () => {
      try {
        const result = await getStorage({ keys: [SCAN_INTERVAL_KEY] });
        const storedInterval = result[SCAN_INTERVAL_KEY];
        // 確保讀取出來的是數字，否則使用預設值
        const initialInterval =
          typeof storedInterval === "number"
            ? storedInterval
            : DEFAULT_SCAN_INTERVAL;
        setScanInterval(initialInterval);
        console.log("Loaded scan interval:", initialInterval);
      } catch (error) {
        console.error("Failed to load scan interval from storage:", error);
        // 保持使用預設值
      }
    };
    loadInterval();
  }, []); // 只在組件載入時執行一次

  const safeOpenShareSheet = async () => {
    if (shareExecutedRef.current) return;
    shareExecutedRef.current = true;

    //const scanResults = items.map((i) => i.original).join("\n");
    const formattedResults = items
      .map((item, index) => `${index + 1}. ${item.title} | ${item.details}`)
      .join("\n");

    const shareText = `${formattedResults}`;
    /* `Upload successful!
    Time: ${new Date().toLocaleString()}
    --- Scan Results (${items.length} items) ---
    ${formattedResults}
    --- Raw Data ---
    ${scanResults}`;*/

    try {
      await openShareSheet({
        type: "text",
        data: { text: shareText },
      });
      resetItems(); //不要刪除
    } catch (e) {
      console.warn("Share failed:", e);
    } finally {
      shareExecutedRef.current = false;
    }
  };

  /* ──────── 掃描核心邏輯 ──────── */
  const checkAndAddItem = useRecoilCallback(
    ({ snapshot, set }) =>
      async (content: string, config: DeptConfig) => {
        const cleanContent = content.trim().replace(/\s+/g, " ");

        const loadable = snapshot.getLoadable(scanItemsState);
        const currentItems: ItemData[] = loadable.valueOrThrow();
        // ──────────────────────────────────────────────────────
        // 1. specialChar 檢查（新增的部分）
        // ──────────────────────────────────────────────────────
        if (config.specialChar) {
          // specialChar 可以是單一字元或字串，都用 includes 判斷
          const hasSpecial = cleanContent.includes(config.specialChar);
          if (!hasSpecial) {
            showToast({
              message: t("invalid_content_missing_special_char"), // 自行加上翻譯 key
              type: "warning",
              duration: 2000,
            } as any);
            return; // 無效內容，直接結束
          }
        }

        if (config.deleteDuplicates) {
          const isDuplicate = currentItems.some(
            (i) => i.original === cleanContent
          );
          if (isDuplicate) {
            showToast({
              message: t("duplicate_ignored"),
              type: "info",
              duration: 1000,
            } as any);
            return;
          }
        }
        //console.log("config", config);
        const parts = cleanContent.split(config.splitChar);
        const newItem: ItemData = {
          id: Date.now(),
          title:
            config.splitChar === ""
              ? `${new Date().toLocaleString()}`
              : `${parts[config.keyPosition] || "N/A"}      ${
                  parts[config.qtyPosition] || "N/A"
                }`,
          details:
            config.infoPositions
              .map((i) => parts[i] || "")
              .filter((v) => v)
              .join(" ") || cleanContent,
          original: cleanContent,
        };

        set(scanItemsState, (prev) => [newItem, ...prev]);
      },
    []
  );

  const syncConfig = useSyncDeptConfig();

  // 明確控制掃描開關
  const handleScanClick = () => {
    isScanningRef.current = true;
    setIsScanning(true);

    console.log("DEPT:", selectedDeptId);

    // 1. 錯誤檢查
    if (!selectedDeptId) {
      showToast({
        message: t("please_select_dept"),
        type: "fail",
      } as any);
      // **重要**：如果失敗，停止掃描狀態
      setIsScanning(false);
      isScanningRef.current = false;
      return;
    }

    // 2. 同步配置並取得最新的配置物件 (syncConfig現在同步返回配置)
    const syncedConfig = syncConfig(selectedDeptId);

    // 3. 確定使用的配置 (優先使用同步返回的，如果它返回 null，則回退到 Recoil 狀態中的 config)
    const configToUse = syncedConfig || config;

    if (!configToUse) {
      showToast({
        message: t("config_not_loaded"),
        type: "fail",
      } as any);
      setIsScanning(false);
      isScanningRef.current = false;
      return;
    }

    // 4. 設定狀態旗標並啟動掃描
    setIsScanning(true);
    isScanningRef.current = true;
    startContinuousScan(configToUse); // **將正確的配置傳入**
  };

  // 修改 startContinuousScan 接受一個 config 參數
  const startContinuousScan = async (currentConfig: DeptConfig) => {
    // 確保使用傳入的配置，這是在 handleScanClick 中同步獲取到的最新配置
    const finalConfig = currentConfig;

    // 如果 isScanningRef.current 被外部設置為 false，則停止
    if (!isScanningRef.current) return;

    try {
      const result = await scanQRCode({
        // 使用 finalConfig 來決定掃描類型
        scanType:
          finalConfig.scantype === "qrCode"
            ? ["qrCode"]
            : finalConfig.scantype === "barCode"
            ? ["barCode"]
            : ["qrCode", "barCode"],
      } as any);

      if (result?.content && result.content.trim()) {
        // 確保確實有掃描內容
        await checkAndAddItem(result.content, finalConfig);
      } else {
        // 用戶取消或無結果：靜默停止循環
        console.log("Scan cancelled by user or no content");
        return; // 不繼續下輪掃描
      }
    } catch (error: any) {
      // 只有真正的錯誤才進這裡（例如：相機權限被拒、SDK 初始化失敗）
      console.error("ScanQRCode error:", error);
      showToast({ message: t("scan_failed"), type: "fail" } as any);
    }
    // 2. 將排程邏輯放在 try/catch 結構之外，確保無論成功或靜默失敗都會執行
    if (isScanningRef.current) {
      setTimeout(() => {
        startContinuousScan(finalConfig);
      }, scanInterval);
    }
  };

  // 監聽 Zalo Mini App 的返回事件（左上角 X） - 保持原樣或移除，因為連續掃描邏輯可能與此衝突
  /*
  useEffect(() => {
    // ... (保持原樣或移除，視需求而定)
  }, [isScanning]);
  */

  /* ──────── 上傳邏輯 ──────── */
  const handleConfirmUpload = async () => {
    if (!config || items.length === 0) return;

    const apiKey = config.apiSecretKey?.trim()
      ? config.apiSecretKey.trim()
      : "mU0BlViWnUea0ZxxBDP7izWP4fEv7V1uvfiiMGPSqng";

    const vercelApiUrl = config.server;
    //const department = config.process || "PROCESS";
    const userId = config.username || "USERNAME";
    const process = config.process || "PROCESS";
    const deptValue = selectedDeptId || "DEPTID"; // 動態 DEPT 欄位
    const fileName = `${selectedDeptId}-${userId}-${getCurrentDateTime()}.csv`;

    try {
      const { userInfo } = await getUserInfo();
    } catch (error) {
      if (error instanceof AppError) {
        if (error.code === -1401) {
          // Người dùng từ chối cung cấp tên và ảnh đại diện
        }
      }
    }

    //const rawData = items.map((i) => i.original).join("\n");
    //const fileBlob = new Blob([rawData], { type: "text/plain" });
    // 1. 決定 keyPosition，預設為 1（第二欄）
    const keyPos = config.keyPosition !== undefined ? config.keyPosition : 1;

    // 2. 當前部門 ID（來自 Recoil）

    // 2. 建立 CSV 內容：先寫標頭，再寫資料
    const csvLines = [
      "SOURCE,PROCESS,DEPT,USERNAME,KEY,raw", // CSV 標頭
      ...items.map((item) => {
        const parts = item.original.split(config.splitChar || "|");
        const keyValue = parts[keyPos] || ""; // 提取 KEY
        const rawValue = item.original;
        return `"${fileName}","${process}","${selectedDeptId}","${userId}","${keyValue}","${rawValue}"`;
        //return `"${keyValue}","${rawValue}"`; // 加上引號避免逗號問題
      }),
    ];

    const csvContent = csvLines.join("\n");
    const fileBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
    const formData = new FormData();
    formData.append("file", fileBlob, fileName);
    formData.append("DeptId", deptValue);
    formData.append("userId", userId);
    formData.append("process", process);

    showToast({ message: t("uploading"), type: "loading", duration: 0 } as any);

    try {
      const response = await fetch(vercelApiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: formData,
      });

      // 解析 JSON 回應
      let responseData: any;
      try {
        responseData = await response.json();
        console.log("download path:", responseData);
      } catch (e) {
        responseData = {};
      }

      if (response.ok) {
        showToast({
          message: t("upload_success", { fileName }),
          type: "success",
        } as any);
        // 嘗試取得 download_url
        const downloadUrl = responseData?.download_url || responseData?.url;
        if (downloadUrl) {
          showToast({
            message: t("downloading_file"),
            type: "loading",
            duration: 0,
          } as any);
          try {
            await downloadFile({
              url: downloadUrl, //"https://stc-zmp.zadn.vn/mini-app/landingpage-banner-new.png",
            });
          } catch (error: any) {
            showToast({
              message: t("download_failed", {
                error: error.message || t("network_error"),
              }),
              type: "fail",
            } as any);
          }
        }

        resetItems();
        //await safeOpenShareSheet();
      } else {
        const err = await response.text();
        showToast({
          message: t("upload_failed", { error: err.substring(0, 50) }),
          type: "fail",
        } as any);
      }
    } catch (error) {
      showToast({ message: t("network_error"), type: "fail" } as any);
    } finally {
      setShowUploadConfirm(false);
    }
  };

  /* ──────── 短按下載 / 長按上傳 ──────── */
  const handleShortPress = async () => {
    if (items.length === 0) {
      showToast({ message: t("no_data_download"), type: "warning" } as any);
      return;
    }
    try {
      await safeOpenShareSheet();
    } catch (error) {
      showToast({ message: "error", type: "fail" } as any);
    } finally {
      setshowShardConfirm(false);
    }
  };

  const handleLongPress = () => {
    if (items.length === 0) {
      showToast({ message: t("no_data_upload"), type: "warning" } as any);
      return;
    }
    setShowUploadConfirm(true);
  };

  const handleTouchStart = () => {
    touchStartTime.current = Date.now();
    //longPressTimeout.current = setTimeout(handleLongPress, 1000);
  };

  const handleTouchEnd = () => {
    if (longPressTimeout.current) clearTimeout(longPressTimeout.current);
    const duration = Date.now() - touchStartTime.current;
    if (duration < 1000) {
      setshowShardConfirm(true);
      //handleShortPress();
    } else {
      handleLongPress();
    }
  };

  const handleTouchMove = () => {
    if (longPressTimeout.current) {
      clearTimeout(longPressTimeout.current);
      longPressTimeout.current = null;
    }
  };

  const handleTouchCancel = () => {
    if (longPressTimeout.current) clearTimeout(longPressTimeout.current);
  };

  if (!config) {
    return (
      <Box className="bg-white border-t p-4 text-center">
        <Text className="text-red-500">{t("please_select_dept_message")}</Text>
      </Box>
    );
  }

  return (
    <>
      <Box
        flex
        justifyContent="space-between"
        alignItems="center"
        p={4}
        className="bg-white border-t py-2 px-4 space-x-4"
      >
        {/* 按鈕圖示永遠固定為 +，絕不變更 */}
        <Button
          icon={
            <Box
              flex
              justifyContent="center"
              alignItems="center"
              className="h-full"
            >
              <Icon
                icon="zi-plus-circle-solid"
                size={36}
                style={{ color: "#FF0000" }}
              />
            </Box>
          }
          onClick={handleScanClick}
          variant="secondary"
          className="rounded-none !h-12 min-w-12"
        />

        <Box flex flexDirection="column" justifyContent="center">
          <Text.Title size="small">
            {t("count")}: {items.length}
          </Text.Title>
        </Box>

        <Button
          className="!h-12"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchMove={handleTouchMove}
          onTouchCancel={handleTouchCancel}
        >
          {t("share")}
        </Button>
      </Box>

      <Modal
        visible={showShardConfirm}
        title={t("confirm_upload")}
        onClose={() => setshowShardConfirm(false)}
        maskClosable={true}
        actions={[
          { text: t("cancel"), close: true },
          {
            text: t("confirm_upload"),
            highLight: true,
            danger: false,
            onClick: handleShortPress,
          },
        ]}
      >
        <Box p={4} className="text-center">
          <Text
            dangerouslySetInnerHTML={{
              __html: t("confirm_upload_desc", { count: items.length }),
            }}
          />
          <Text size="small" className="text-gray-500 mt-2">
            {t("confirm_upload_desc2")}
          </Text>
          <Icon
            icon="zi-share-external-2"
            size={36}
            style={{ color: "#000000" }}
          />
          <Text>+</Text>
          <Icon icon="zi-delete" size={36} style={{ color: "#FF0000" }} />
        </Box>
      </Modal>

      <Modal
        visible={showUploadConfirm}
        title={t("confirm_upload")}
        onClose={() => setShowUploadConfirm(false)}
        maskClosable={true}
        actions={[
          { text: t("cancel"), close: true },
          {
            text: t("confirm_upload"),
            highLight: true,
            danger: false,
            onClick: handleConfirmUpload,
          },
        ]}
      >
        <Box p={4} className="text-center">
          <Text
            dangerouslySetInnerHTML={{
              __html: t("confirm_upload_desc", { count: items.length }),
            }}
          />
          <Text size="small" className="text-gray-500 mt-2">
            {t("confirm_upload_desc2")}
          </Text>
          <Icon
            icon="zi-share-external-1"
            size={36}
            style={{ color: "#000000" }}
          />
          <Text>+</Text>
          <Icon icon="zi-delete" size={36} style={{ color: "#FF0000" }} />
        </Box>
      </Modal>
    </>
  );
};
