# PKI Scan Tool - 應用程式流程圖

## 主要應用流程

```mermaid
flowchart TD
    Start([應用啟動]) --> Init[初始化 App]
    Init --> LoadConfig[載入配置]
    LoadConfig --> CheckStorage{檢查本地儲存}
    
    CheckStorage -->|有資料| LoadDeptList[載入部門列表]
    CheckStorage -->|無資料| CreateDefault[創建預設部門配置]
    
    CreateDefault --> SaveDefault[儲存預設配置到 Storage]
    SaveDefault --> SetRecoilState[設定 Recoil 狀態]
    
    LoadDeptList --> LoadItems[載入掃描項目]
    LoadItems --> SetRecoilState
    
    SetRecoilState --> SyncConfig[同步部門配置]
    SyncConfig --> RenderUI[渲染主頁面]
    
    RenderUI --> UserAction{用戶操作}
    
    UserAction -->|點擊掃描按鈕| ScanFlow[掃描流程]
    UserAction -->|選擇部門| DeptSelect[部門選擇]
    UserAction -->|點擊項目| ItemDetail[查看項目詳情]
    UserAction -->|點擊刪除| DeleteItem[刪除項目]
    UserAction -->|點擊清除| ClearAll[清除所有]
    UserAction -->|短按 SHARE| ShareData[分享數據]
    UserAction -->|長按 SHARE| UploadFlow[上傳流程]
    
    ScanFlow --> CheckDept{檢查部門配置}
    CheckDept -->|無配置| ShowError[顯示錯誤提示]
    CheckDept -->|有配置| StartScan[啟動掃描]
    
    StartScan --> ScanQR[調用 ZMP SDK 掃描]
    ScanQR --> ScanResult{掃描結果}
    
    ScanResult -->|取消| StopScan[停止掃描]
    ScanResult -->|成功| ParseData[解析掃描數據]
    ScanResult -->|失敗| ShowError
    
    ParseData --> CheckDuplicate{檢查重複}
    CheckDuplicate -->|重複且啟用去重| IgnoreItem[忽略項目]
    CheckDuplicate -->|不重複或未啟用去重| AddItem[添加到列表]
    
    IgnoreItem --> ContinueScan{繼續掃描?}
    AddItem --> SaveStorage[儲存到 Storage]
    SaveStorage --> UpdateUI[更新 UI]
    UpdateUI --> ContinueScan
    
    ContinueScan -->|是| ScanQR
    ContinueScan -->|否| StopScan
    
    DeptSelect --> ShowModal[顯示部門選擇 Modal]
    ShowModal --> SelectDept[選擇部門]
    SelectDept --> ClearItems[清除當前掃描項目]
    ClearItems --> UpdateConfig[更新配置]
    UpdateConfig --> SaveDept[儲存選中的部門 ID]
    SaveDept --> RenderUI
    
    ItemDetail --> ShowItemModal[顯示項目詳情 Modal]
    ShowItemModal --> ItemAction{項目操作}
    ItemAction -->|刪除| DeleteItem
    ItemAction -->|關閉| RenderUI
    
    DeleteItem --> RemoveFromList[從列表中移除]
    RemoveFromList --> SaveStorage
    SaveStorage --> RenderUI
    
    ClearAll --> ConfirmDelete{確認刪除?}
    ConfirmDelete -->|確認| ClearItems
    ConfirmDelete -->|取消| RenderUI
    ClearItems --> RenderUI
    
    ShareData --> FormatData[格式化數據]
    FormatData --> OpenShare[打開分享面板]
    OpenShare --> RenderUI
    
    UploadFlow --> ShowConfirm[顯示上傳確認 Modal]
    ShowConfirm --> ConfirmUpload{確認上傳?}
    ConfirmUpload -->|取消| RenderUI
    ConfirmUpload -->|確認| PrepareUpload[準備上傳數據]
    
    PrepareUpload --> CreateFile[創建文件 Blob]
    CreateFile --> BuildFormData[構建 FormData]
    BuildFormData --> SendRequest[發送 HTTP POST 請求]
    
    SendRequest --> UploadResult{上傳結果}
    UploadResult -->|成功| ClearAfterUpload[清除列表]
    UploadResult -->|失敗| ShowError
    
    ClearAfterUpload --> ShareAfterUpload[分享上傳結果]
    ShareAfterUpload --> RenderUI
    
    ShowError --> RenderUI
    StopScan --> RenderUI
    
    style Start fill:#90EE90
    style RenderUI fill:#87CEEB
    style ScanFlow fill:#FFB6C1
    style UploadFlow fill:#DDA0DD
    style ShowError fill:#FF6B6B
```

## 狀態管理流程

```mermaid
flowchart LR
    subgraph Recoil[Recoil 狀態管理]
        ScanItems[scanItemsState<br/>掃描項目列表]
        DeptList[deptListState<br/>部門列表]
        SelectedDept[selectedDeptIdState<br/>選中的部門 ID]
        CurrentConfig[currentConfigState<br/>當前配置]
    end
    
    subgraph Storage[本地儲存 Storage]
        ItemsKey[CURRENT_ITEMS_KEY]
        DeptListKey[DEPT_LIST_KEY]
        SelectedDeptKey[SELECTED_DEPT_ID_KEY]
    end
    
    subgraph Components[組件]
        HomePage[HomePage 主頁]
        CartPreview[CartPreview 掃描組件]
        UseDeptConfig[useSyncDeptConfig Hook]
    end
    
    HomePage -->|讀取/寫入| ScanItems
    HomePage -->|讀取/寫入| DeptList
    HomePage -->|讀取/寫入| SelectedDept
    HomePage -->|同步| Storage
    
    CartPreview -->|讀取| ScanItems
    CartPreview -->|讀取| CurrentConfig
    CartPreview -->|讀取| SelectedDept
    CartPreview -->|寫入| ScanItems
    CartPreview -->|同步| Storage
    
    UseDeptConfig -->|讀取| DeptList
    UseDeptConfig -->|寫入| CurrentConfig
    
    Storage -->|持久化| ItemsKey
    Storage -->|持久化| DeptListKey
    Storage -->|持久化| SelectedDeptKey
```

## 掃描數據解析流程

```mermaid
flowchart TD
    ScanResult[掃描結果字符串] --> TrimContent[去除空白字符]
    TrimContent --> CheckDuplicate{檢查重複}
    
    CheckDuplicate -->|重複且啟用去重| ShowDuplicateMsg[顯示重複提示]
    CheckDuplicate -->|不重複或未啟用去重| SplitContent[使用 splitChar 分割]
    
    SplitContent --> ExtractKey[提取 keyPosition 位置]
    ExtractKey --> ExtractQty[提取 qtyPosition 位置]
    ExtractQty --> ExtractInfo[提取 infoPositions 位置]
    
    ExtractInfo --> BuildTitle[構建標題<br/>key + qty]
    BuildTitle --> BuildDetails[構建詳情<br/>infoPositions 合併]
    
    BuildDetails --> CreateItem[創建 ItemData 對象]
    CreateItem --> AddToList[添加到 scanItemsState]
    AddToList --> SaveToStorage[儲存到 Storage]
    SaveToStorage --> UpdateUI[更新 UI 顯示]
    
    ShowDuplicateMsg --> End([結束])
    UpdateUI --> End
    
    style ScanResult fill:#FFE4B5
    style CreateItem fill:#98FB98
    style ShowDuplicateMsg fill:#FFB6C1
```

## 配置轉換流程

```mermaid
flowchart TD
    Start([部門選擇]) --> GetDeptItems[獲取部門的 ItemData 列表]
    GetDeptItems --> FindConfigItems[查找配置項目]
    
    FindConfigItems --> ExtractSplitChar[提取 splitChar]
    ExtractSplitChar --> ExtractSpecialChar[提取 specialChar]
    ExtractSpecialChar --> ExtractKeyPos[提取 Key Position]
    ExtractKeyPos --> ExtractQtyPos[提取 QTY Position]
    ExtractQtyPos --> ExtractInfoPos[提取 Info Positions]
    ExtractInfoPos --> ExtractServer[提取 SERVER]
    ExtractServer --> ExtractUsername[提取 USERNAME]
    ExtractUsername --> ExtractScantype[提取 scantype]
    ExtractScantype --> ExtractProcess[提取 Process]
    ExtractProcess --> ExtractApiKey[提取 apiSecretKey]
    ExtractApiKey --> ExtractDeleteDup[提取 deleteDuplicates]
    
    ExtractDeleteDup --> BuildConfig[構建 DeptConfig 對象]
    BuildConfig --> ValidateConfig{驗證配置}
    
    ValidateConfig -->|有效| SetCurrentConfig[設定 currentConfigState]
    ValidateConfig -->|無效| UseDefault[使用預設配置]
    
    UseDefault --> SetCurrentConfig
    SetCurrentConfig --> End([配置同步完成])
    
    style Start fill:#90EE90
    style BuildConfig fill:#87CEEB
    style SetCurrentConfig fill:#98FB98
    style UseDefault fill:#FFB6C1
```

## 上傳流程詳解

```mermaid
flowchart TD
    Start([長按 SHARE 按鈕]) --> CheckItems{檢查項目數量}
    CheckItems -->|無項目| ShowWarning[顯示警告提示]
    CheckItems -->|有項目| ShowConfirmModal[顯示上傳確認 Modal]
    
    ShowConfirmModal --> UserConfirm{用戶確認}
    UserConfirm -->|取消| End1([結束])
    UserConfirm -->|確認| PrepareData[準備上傳數據]
    
    PrepareData --> GetConfig[獲取當前配置]
    GetConfig --> BuildFileName[構建文件名<br/>process-username-datetime.txt]
    BuildFileName --> GetRawData[獲取原始掃描數據]
    GetRawData --> CreateBlob[創建文件 Blob]
    CreateBlob --> BuildFormData[構建 FormData]
    
    BuildFormData --> GetApiKey[獲取 API Key]
    GetApiKey --> ShowLoading[顯示上傳中提示]
    ShowLoading --> SendPost[發送 POST 請求]
    
    SendPost --> CheckResponse{檢查響應}
    CheckResponse -->|成功 200| ShowSuccess[顯示成功提示]
    CheckResponse -->|失敗| ShowError[顯示錯誤提示]
    
    ShowSuccess --> ClearItems[清除掃描列表]
    ClearItems --> ResetState[重置 Recoil 狀態]
    ResetState --> ShareResult[分享上傳結果]
    ShareResult --> End2([結束])
    
    ShowError --> End2
    ShowWarning --> End1
    
    style Start fill:#90EE90
    style ShowSuccess fill:#98FB98
    style ShowError fill:#FF6B6B
    style ShowWarning fill:#FFB6C1
```

## 應用初始化流程

```mermaid
flowchart TD
    AppStart([應用啟動]) --> MountReact[掛載 React 應用]
    MountReact --> CreateRecoilRoot[創建 RecoilRoot]
    CreateRecoilRoot --> RenderApp[渲染 App 組件]
    
    RenderApp --> SetupRouter[設置路由]
    SetupRouter --> LoadHomePage[載入 HomePage]
    
    LoadHomePage --> InitEffect[執行初始化 useEffect]
    InitEffect --> CheckInitialized{檢查是否已初始化}
    
    CheckInitialized -->|已初始化| Skip[跳過初始化]
    CheckInitialized -->|未初始化| LoadStorage[從 Storage 載入數據]
    
    LoadStorage --> LoadItems[載入 CURRENT_ITEMS_KEY]
    LoadItems --> LoadDeptList[載入 DEPT_LIST_KEY]
    LoadDeptList --> LoadSelectedDept[載入 SELECTED_DEPT_ID_KEY]
    
    LoadSelectedDept --> CheckDeptList{檢查部門列表}
    CheckDeptList -->|為空| CreateDefaultDept[創建預設部門]
    CheckDeptList -->|不為空| ValidateDeptId{驗證選中的部門 ID}
    
    CreateDefaultDept --> SaveDefault[儲存預設配置]
    SaveDefault --> SetDefaultId[設定預設部門 ID]
    
    ValidateDeptId -->|有效| UseStoredId[使用儲存的部門 ID]
    ValidateDeptId -->|無效| UseFirstDept[使用第一個部門 ID]
    
    UseStoredId --> SetRecoilStates[設定 Recoil 狀態]
    UseFirstDept --> SetRecoilStates
    SetDefaultId --> SetRecoilStates
    
    SetRecoilStates --> SyncDeptConfig[同步部門配置]
    SyncDeptConfig --> MarkInitialized[標記為已初始化]
    MarkInitialized --> RenderUI[渲染 UI]
    
    Skip --> RenderUI
    
    style AppStart fill:#90EE90
    style RenderUI fill:#87CEEB
    style CreateDefaultDept fill:#FFE4B5
```





