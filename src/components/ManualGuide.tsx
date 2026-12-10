// src/components/ManualGuide.tsx
import React from "react";
import { Box, Text } from "zmp-ui";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "./LanguageSwitcher";

export const ManualGuide: React.FC = () => {
  const { t } = useTranslation();

  return (
    <Box mt={4}>
      {/* 語言切換 Tab Bar（右上角） */}
      <Box flex justifyContent="flex-end" mb={4}>
        <LanguageSwitcher />
      </Box>

      <Text.Title size="large" className="text-center mb-6">
        {t("manual_title")}
      </Text.Title>

      <Text
        className="text-gray-500 text-left"
        style={{ whiteSpace: "pre-line", lineHeight: 1.8 }}
      >
        {t("manual_guide")}
      </Text>
    </Box>
  );
};