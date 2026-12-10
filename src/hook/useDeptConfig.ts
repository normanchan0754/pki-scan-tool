// src/hooks/useDeptConfig.ts (修改版本，返回配置物件)
import { useRecoilValue, useSetRecoilState } from "recoil";
import {
  deptListState,
  currentConfigState,
  DEFAULT_DEPT_ID, // 保留，雖然未使用，但避免修改 state.ts
  DEFAULT_DEPT_CONFIG,
  DeptConfig, // 引入 DeptConfig 類型
} from "../state";
import { convertItemsToConfig } from "../utils/config";

// 修改 Hook，使其返回一個同步函數，該函數會返回最終的配置物件
export const useSyncDeptConfig = () => {
  // 只需要讀取 deptListState
  const deptList = useRecoilValue(deptListState);
  // 只需要設定 currentConfigState
  const setCurrentConfig = useSetRecoilState(currentConfigState);

  // Hook 職責：給定 ID，設定當前配置。targetId 必須傳入。
  // 返回值：DeptConfig (成功找到並設定的配置) 或 null (表示使用 DEFAULT_DEPT_CONFIG 或失敗)
  const sync = (targetId: string): DeptConfig | null => { 
    
    let finalConfig: DeptConfig;

    // 1. 檢查傳入的 targetId 是否有效
    if (!targetId || deptList.length === 0) {
        console.error(`useSyncDeptConfig called with invalid ID: ${targetId} or empty list. Using default config.`);
        finalConfig = DEFAULT_DEPT_CONFIG;
    } else {
        const targetDept = deptList.find((d) => d.id === targetId);

        if (!targetDept) {
            console.error(`Department ID "${targetId}" not found. Using default config.`);
            finalConfig = DEFAULT_DEPT_CONFIG;
        } else {
            // 2. 成功找到部門，轉換配置
            const convertedConfig = convertItemsToConfig(targetDept.details); 
            finalConfig = convertedConfig ?? DEFAULT_DEPT_CONFIG;
        }
    }
    
    // 3. 設定 Recoil 狀態 (異步)
    setCurrentConfig(finalConfig);
    
    // 4. 立即返回配置物件 (同步)
    // 雖然 Recoil 狀態更新是異步的，但我們可以在這裡取得最新的值並立即使用
    // 注意：如果返回的是 DEFAULT_DEPT_CONFIG，我們返回 null，讓調用者知道這是默認值
    if (finalConfig === DEFAULT_DEPT_CONFIG) {
        return null;
    }
    return finalConfig;
  };

  return sync;
};