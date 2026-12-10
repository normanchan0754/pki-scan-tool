import React, { useEffect } from "react";
import { Page, Box, Text, List, Icon, Button } from "zmp-ui"; // 確保導入 List 和 Icon
import { setNavigationBarLeftButton, clearStorage } from "zmp-sdk/apis";
import { useTranslation } from "react-i18next";

const Aboutpage = () => {
  const { t } = useTranslation();
  const bottomBarHeight = "12px";

  clearStorage({
    success: () => {
      // 成功清除後的處理
      console.log("Mini App 儲存清除成功!");
    },
    fail: (error) => {
      // 清除失敗後的處理
      console.error("清除儲存失敗:", error);
    },
  });

  // 或者使用 async/await 方式
  const clearData = async () => {
    try {
      await clearStorage({});
      console.log("Mini App 儲存清除成功!");
    } catch (error) {
      console.error("清除儲存失敗:", error);
    }
  };
  useEffect(() => {
    // --- 處理系統返回/左滑 (PopState) ---
    // 確保左滑行為被阻止
    window.history.pushState(null, "", window.location.href);
    const handlePop = (e: PopStateEvent) => {
      e.preventDefault();
      window.history.pushState(null, "", window.location.href);
    };
    window.addEventListener("popstate", handlePop);

    // --- 處理原生左上角 '<' 按鈕 (關鍵) ---
    const disableBackButton = async () => {
      try {
        // 將左上角的按鈕類型設為 'none'，實質上禁用它
        await setNavigationBarLeftButton({
          type: "none",
        });
      } catch (error) {
        console.error("Failed to set navigation bar left button:", error);
      }
    };

    const enableBackButton = async () => {
      try {
        // 在組件卸載時，將其恢復為預設的 'back'
        await setNavigationBarLeftButton({
          type: "none",
        });
      } catch (error) {
        // 忽略錯誤
      }
    };

    disableBackButton();

    return () => {
      window.removeEventListener("popstate", handlePop);
      // 當 Settingpage 卸載時，恢復左上角按鈕，以便其他頁面正常使用
      enableBackButton();
    };
  }, []);

  return (
    <Page className="flex flex-col">
      <Box
        p={4}
        className="flex-1 overflow-y-auto"
        style={{ marginBottom: bottomBarHeight }}
      >
        {/* 1. 應用標題區 */}
        <Box className="pb-4 border-b border-gray-200 mb-4">
          <Text.Title size="large" className="text-primary font-bold">
            {t("app_name")}
          </Text.Title>
          <Text size="small" className="text-gray-500">
            {t("app_description")}
          </Text>
        </Box>

        {/* 2. 開發者資訊區 - 使用 List 組織結構 */}
        <Text.Title size="large" className="mb-2 text-gray-700">
          <Icon icon="zi-info-circle-solid" className="mr-2 text-blue-500" />
          {t("developer_info")}
        </Text.Title>

        <List className="bg-white rounded-lg shadow-sm border border-gray-100">
          <List.Item
            title={t("designer")}
            subTitle="NORMAN"
            suffix={<Icon icon="zi-user" className="text-gray-400" />}
          />
          <List.Item
            title={t("email")}
            subTitle="n939536803@gmail.com"
            // 添加點擊複製功能可以提升體驗
            onClick={() => {
              navigator.clipboard.writeText("norman_chen@eglenice.vn");
            }}
            suffix={<Icon icon="zi-post" className="text-gray-400" />}
          />
          <List.Item
            title={t("web_server")}
            subTitle="http://172.22.80.222:8000/pkiapp"
            // 建議添加點擊跳轉功能
            onClick={() => {
              window.open("http://172.22.80.222:8000/pkiapp", "_system");
            }}
            suffix={<Icon icon="zi-link" className="text-gray-400" />}
          />
        </List>

        {/* 可以根據需要添加額外的垂直空間 */}
        <Box mt={8}>
          <Button
          onClick={clearData}
          variant="primary"
          className="!h-12 min-w-12"
        >
          RESET APP
        </Button>
        </Box>
      </Box>
    </Page>
  );
};
export default Aboutpage;
