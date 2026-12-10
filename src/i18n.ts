// src/i18n.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "./locales/en.json";
import zh from "./locales/zh.json";
import vi from "./locales/vi.json";

const resources = {
  en: { translation: en },
  zh: { translation: zh },
  vi: { translation: vi },
};

i18n
  .use(LanguageDetector) // 自動偵測語言
  .use(initReactI18next) // 與 React 整合
  .init({
    resources,
    fallbackLng: "en", // 萬一找不到翻譯用英文
    interpolation: {
      escapeValue: false, // React 已經處理了 XSS
    },
    detection: {
      order: ["localStorage", "navigator", "htmlTag"],
      caches: ["localStorage"],
      lookupLocalStorage: "i18nextLng",
    },
  });

export default i18n;




