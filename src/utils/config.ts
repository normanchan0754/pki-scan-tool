// src/utils/config.ts
import { ItemData } from "../state";

/**
 * 部門配置介面
 */
export interface DeptConfig {
  splitChar: string;
  specialChar: string;
  keyPosition: number;
  qtyPosition: number;
  infoPositions: number[];
  server: string;
  username: string;
  scantype: string;
  process: string;
  apiSecretKey?: string;        // 新增：API 金鑰
  deleteDuplicates?: boolean;   // 新增：是否去重
}

/**
 * 從部門的 ItemData 陣列解析出 DeptConfig
 * 依據 title 找對應 details（不區分大小寫）
 */
export const convertItemsToConfig = (items: ItemData[]): DeptConfig | null => {
  // 輔助函數：不區分大小寫找 title
  const getDetailByTitle = (title: string): string => {
    const item = items.find(
      (i) => i.title.toLowerCase() === title.toLowerCase()
    );
    return item ? item.details.trim() : "";
  };

  // 輔助函數：安全解析數字
  const parseIntSafe = (str: string, fallback: number): number => {
    const num = parseInt(str.trim());
    return isNaN(num) ? fallback : num;
  };

  try {
    const keyPosStr = getDetailByTitle("Key Position");
    const qtyPosStr = getDetailByTitle("QTY Position");
    const infoPosStr = getDetailByTitle("Info");
    const deleteDupStr = getDetailByTitle("deleteDuplicates"); // 可選

    const config: DeptConfig = {
      splitChar: getDetailByTitle("splitChar") || "",
      specialChar: getDetailByTitle("specialChar") || "",
      keyPosition: parseIntSafe(keyPosStr, 0),
      qtyPosition: parseIntSafe(qtyPosStr, 1),
      infoPositions: infoPosStr
        ? infoPosStr
            .split(",")
            .map((s) => parseInt(s.trim()))
            .filter((n) => !isNaN(n) && n >= 0)
        : [],
      server: getDetailByTitle("SERVER") || "",
      username: getDetailByTitle("USERNAME") || "",
      scantype: getDetailByTitle("scantype") || "qrCode",
      process: getDetailByTitle("Process") || "UNKNOWN",
      apiSecretKey: getDetailByTitle("apiSecretKey") || getDetailByTitle("APIKEY") || undefined,
      deleteDuplicates: deleteDupStr === "true" || deleteDupStr === "1", // "true" 或 "1" 視為 true
    };

    // 防呆：至少要有 keyPosition
    if (isNaN(config.keyPosition)) {
      console.warn("Key Position 解析失敗，使用預設值 0");
      config.keyPosition = 0;
    }

    // 除錯用：印出解析結果
    //console.log("convertItemsToConfig 成功:", {
    //  ...config,
    //  apiSecretKey: config.apiSecretKey ? "••••••••" : undefined,
    //});

    return config;
  } catch (e) {
    console.error("convertItemsToConfig 失敗:", e);
    return null;
  }
};