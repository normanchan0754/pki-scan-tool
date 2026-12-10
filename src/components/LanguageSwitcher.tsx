// src/components/LanguageSwitcher.tsx
import React from "react";
import { Box, Button } from "zmp-ui";
import { useTranslation } from "react-i18next";

const languages = [

  { code: "en", label: "EN" },
  { code: "vi", label: "VI" },
  { code: "zh", label: "中文" },

];

export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();

  return (
    <Box flex className="bg-white rounded-lg shadow-sm overflow-hidden">
      {languages.map((lang) => (
        <Button
          key={lang.code}
          size="small"
          variant={i18n.resolvedLanguage === lang.code ? "primary" : "tertiary"}
          onClick={() => i18n.changeLanguage(lang.code)}
          className="px-3 py-1"
          style={{ borderRadius: 0 }}
        >
          {lang.label}
        </Button>
      ))}
    </Box>
  );
};




