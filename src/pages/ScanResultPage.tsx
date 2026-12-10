import { useLocation } from 'react-router-dom'; // 或 Zalo Router
import { useEffect } from 'react';
import { Text } from "zmp-ui";
import React from 'react';

const ScanResultPage = () =>  {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const scannedContent = queryParams.get('scanned_content'); // Zalo 附加的掃描結果
  const deptId = queryParams.get('deptId');
  const configStr = queryParams.get('config');
  const config = JSON.parse(atob(configStr || ''));

  useEffect(() => {
    if (scannedContent) {
      //checkAndAddItem(scannedContent, config);
      // 跳轉回主頁並關閉模態
      window.history.back(); // 或 router.push('/')
    }
  }, [scannedContent]);
  return <Text>Loading scan result...</Text>;
};

export default ScanResultPage;
