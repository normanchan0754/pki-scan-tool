// src/types/zmp.d.ts
interface ZMP {
  on: (event: string, callback: () => void) => () => void;
  off: (event: string, callback: () => void) => void;
  // 可擴展其他 Zalo SDK 方法
}

declare global {
  interface Window {
    zmp?: ZMP;
  }
}

export {};