// src/state.ts
import { atom } from "recoil"; // 移除 selector

// 目前激活的 Tab
export const activeTabState = atom<string>({
  key: "activeTabState",
  default: "/",
});

// 掃描結果列表（全域共享）
export interface ItemData {
  id: number;
  title: string;
  details: string;
  original: string; // 新增：存原始掃描字符串，用於上傳
}

// 直接使用 atom，存解析後的 ItemData[]（包含 original）
export const scanItemsState = atom<ItemData[]>({
  key: "scanItemsState",
  default: [],
});

// 部門列表與選中部門
export interface DeptItem {
  id: string;
  details: ItemData[];
}

// 部門列表與選中部門
// 新增：預設部門 ID 和預設 DeptConfig
export const DEFAULT_DEPT_ID = "DEFAULT_DEPT";
export const DEFAULT_DEPT_CONFIG: DeptConfig = {
  splitChar: "",
  specialChar: "",
  keyPosition: 0,
  qtyPosition: 1,
  infoPositions: [2, 3],
  server: "https://httpbin.org/post", // 測試用伺服器，會回傳送出的資料
  username: "guest",
  scantype: "qrCode",
  process: "TEST",
  apiSecretKey: "test-key-123",
  deleteDuplicates: false,
};

export const deptListState = atom<DeptItem[]>({
  key: "deptListState",
  default: [],
});

export const selectedDeptIdState = atom<string | null>({
  key: "selectedDeptIdState",
  default: null,
});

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
  apiSecretKey?: string; // 必須有這行！
  deleteDuplicates?: boolean; // 新增：控制是否去重
}
// === 新增：currentConfig ===
export const currentConfigState = atom<DeptConfig | null>({
  key: "currentConfigState",
  default: null,
});

export const headerTitleState = atom<string>({
  key: "headerTitleState",
  default: "General", // 或 ""
});