# 個人記帳 APP 產品規格書（PRD）

- **文件版本**：v1.0
- **目標平台**：Android（個人使用，輸出 APK 自行安裝，不上架 Google Play）
- **技術選型**：React Native + Expo (TypeScript) + 本機 SQLite（完全離線）
- **幣別與語系**：新台幣（TWD，整數）、繁體中文

---

## 1. 產品目標與範圍

### 1.1 產品定位
打造一款輕量、單機離線、零雲端依賴的個人記帳 Android APP，支援匯入既有的試算表 CSV 歷史帳目，提供日常收支與帳戶互轉記錄、多帳戶即時餘額追蹤（區分一般帳戶與信用卡帳戶）、月度收支 Donut Chart 統計分析，以及完整 JSON 手動備份與還原。

### 1.2 明確排除項目（Out of Scope）
為保持產品精簡與操作流暢，本版本**不包含**以下功能：
- 帳戶互轉手續費
- 多幣別與小數點金額
- 信用卡結帳日、繳款日、信用額度管理
- 每月預算上限與超支提醒
- 週期性／固定自動記帳
- 統計頁的「按年」或自訂區間切換（僅按月查看）
- 記帳金額輸入的內建計算機鍵盤
- 雲端帳號登入與自動同步
- 拍收據／附加照片／發票載具

---

## 2. 核心資料規則與業務邏輯

### 2.1 交易類型（Transaction Type）
| 類型代碼 | 顯示名稱 | 必填欄位 | 帳戶餘額影響 | 計入月度收支統計 |
| :--- | :--- | :--- | :--- | :---: |
| `expense` | 支出 | 日期、帳號、支出類別、金額 | 指定帳號 `− 金額` | 是（支出） |
| `income` | 收入 | 日期、帳號、收入類別、金額 | 指定帳號 `+ 金額` | 是（收入） |
| `transfer` | 帳戶互轉 | 日期、轉出帳號、轉入帳號、金額 | 轉出帳號 `− 金額`<br>轉入帳號 `+ 金額` | 否 |

> **備註**：`備註` 欄位為選填純文字，三種類型皆可填寫。

### 2.2 帳戶（Account）與餘額計算
- 使用者可自由**新增**、**編輯**（名稱、帳戶類型、初始餘額）、**排序**與**隱藏／恢復顯示**帳戶；帳戶名稱支援手動輸入換行（如 `LinePay\nMoney`）並於畫面依換行顯示。
- 帳戶分為三種類型：
  1. **一般帳戶（`general`）**：如現金、郵局、臺銀、永豐等日常資產帳戶。
  2. **股票帳戶（`stock`）**：如永豐股、國泰股等證券投資帳戶。
  3. **信用卡帳戶（`credit_card`）**：如永豐信用卡。
     - 刷卡消費時記為「支出」，使該信用卡帳戶餘額往負數增加（代表待繳卡費）。
     - 繳納卡費時記為「帳戶互轉」（例如：`永豐 → 永豐信用卡`），即可抵銷負額。
- **即時餘額公式**：
  ```text
  帳戶目前餘額 = 初始餘額
               + Σ(該帳戶為對象的收入金額)
               - Σ(該帳戶為對象的支出金額)
               + Σ(該帳戶為轉入帳號的互轉金額)
               - Σ(該帳戶為轉出帳號的互轉金額)
  ```
- **淨資產公式**：
  - `一般帳戶` = Σ(所有一般帳戶目前餘額)
  - `股票帳戶` = Σ(所有股票帳戶目前餘額)
  - `信用卡帳戶` = Σ(所有信用卡帳戶目前餘額)
  - `淨資產` = 一般帳戶 + 股票帳戶 + 信用卡帳戶（所有帳戶目前餘額總和）

### 2.3 類別（Category）
- **單層結構**（無子類別）。
- **支出類別**（`expense`）與**收入類別**（`income`）分開獨立管理。
- 支援**新增**、**編輯**（名稱、精選 16 款圖示 `icon`、Donut Chart 區分色）、**隱藏／恢復顯示**。

### 2.4 隱藏（封存）防呆規則
- 為避免刪除帳戶或類別造成歷史帳目遺失或統計錯誤，帳戶與類別採用**「隱藏（`is_hidden`）」**機制：
  - 隱藏後，該帳戶／類別不會出現在「新增記帳」的選擇清單中。
  - 所有歷史明細、搜尋篩選、月度統計與帳戶歷史餘額計算**完全保留不受影響**。
  - 若該帳戶／類別**沒有任何關聯交易紀錄**，才允許徹底刪除；否則僅提供隱藏操作。
  - 使用者隨時可在管理介面中檢視並取消隱藏。

### 2.5 日期與金額格式
- **日期**：僅記錄至「日」，不記錄時間。
  - 資料庫儲存標準格式：`YYYY-MM-DD`（利於索引與月份查詢）。
  - 介面顯示格式：明細頁每日標頭為 `MM/DD (週X)`（例：`12/04 (週五)`）；搜尋頁與記一筆表單保留年份 `YYYY/MM/DD (週X)`（例：`2026/12/04 (週五)`）。
- **金額**：正整數（台幣），介面顯示加上千分位逗號與 `$` 符號（例：`$12,325`）。

---

## 3. 資訊架構與畫面規格

APP 採用底部 5 格導覽列（`明細`｜`統計`｜`+`｜`帳戶`｜`設定`），正中央 `+` 鈕隨時快速開啟「記一筆」Modal：

```text
├── 明細 (首頁，內建篩選 Drawer)
├── 統計 (月度 Donut Chart + 類別明細)
├── ＋ (開啟新增記帳 Modal)
├── 帳戶 (資產總覽 + 帳戶清單與排序)
└── 設定 (MUI Accordion：支出類別 / 收入類別 / 資料匯入與備份)
```

### 3.1 分頁一：明細（預設首頁，整合備註搜尋）
- **頂部區域**：
  - 月份切換器：`< 2026年12月 >`（預設為當月，可左右切換）。
  - 右上角「搜尋」圖示：點擊於頂部原地展開**行內搜尋列**，輸入關鍵字即時搜尋備註內容（不分大小寫）。
  - 當月摘要列：顯示本月總支出、本月總收入、本月結餘。
- **主體列表**：
  - 顯示該月份**每一天的明細**，依日期由新到舊分組。
  - 每日標頭：顯示日期與星期（例：`12/04 (週五)`）及當日支出／收入小計。
  - 單筆明細卡片：
    - 支出／收入：顯示類別圖示、類別名稱、帳戶名稱、完整多行備註（若有）、金額（支出與收入以不同顏色區分）。
    - 帳戶互轉：顯示「互轉」標記、`轉出帳號 → 轉入帳號`、備註（若有）、金額。
  - 點擊任一筆明細可進入編輯或刪除。

### 3.3 分頁二：統計
- **頂部區域**：
  - 月份切換器：`< 2026年12月 >`（僅按月檢視）。
  - 類型切換 Tab：`支出` / `收入`（兩者共用同一套版型與互動邏輯）。
- **主體內容（由上而下）**：
  1. **總額標題**：大字體顯示 `每月支出 $xx,xxx`（切換至收入時顯示 `每月收入 $xx,xxx`）。
  2. **Donut Chart（甜甜圈圖）與圖例**：
     - 依該月各類別金額佔比繪製各區塊顏色，未選中時圓心留白。
     - 佔比 `< 5%` 且數量 ≥ 2 個的小類別，於 Donut Chart 與圖例自動合併為灰色「其餘項目」（保持 100% 真實比例，避免圖表與圖例過於擁擠）。
     - 圖表下方附緊湊圖例（Legend，百分比取整數），點擊扇區或圖例可高亮該類別並於圓心顯示類別名稱、金額與佔比。
  3. **各類別明細清單**：
     - 位於 Donut Chart 下方，依金額由高至低排序。
     - 每一列顯示：類別圖示、類別名稱、佔比百分比（如 `38.2%`）、筆數、該類別總金額。
     - **點擊任一類別**：開啟帶 `←` 返回鍵的「篩選明細次頁」（頂部顯示該類別名稱、下方可切換月份，並以精簡摘要條顯示本月合計與筆數，共用明細列表元件）。

### 3.4 分頁三：帳戶
- **頂部資產總覽卡**：顯示 `淨資產`、`一般帳戶`、`股票帳戶`、`信用卡帳戶`。
- **帳戶清單**：分為「一般帳戶」、「股票帳戶」與「信用卡帳戶」三個區塊顯示，每列呈現帳戶名稱與即時計算出的目前餘額。
  - 點擊任一帳戶：開啟帶 `←` 返回鍵的「篩選明細次頁」（頂部顯示該帳戶名稱、下方可切換月份，並以精簡摘要條顯示該帳戶目前餘額與本月筆數，共用明細列表元件）。
  - 長按或點擊右側編輯鈕：修改帳戶名稱、類型、初始餘額或隱藏帳戶。
- **底部／右上角功能**：
  - 「排序」模式：可調整一般帳戶與信用卡帳戶各自的顯示順序（同時套用至記一筆的帳號選單）。
  - 「新增」按鈕：新增帳戶。
  - 「顯示已隱藏帳戶」開關，方便查閱或恢復已隱藏的帳戶。

### 3.5 分頁四：設定
- **類別管理**：
  - 切換 `支出類別` / `收入類別`。
  - 支援新增、編輯名稱與圖示、隱藏／恢復顯示（目前不開放手動選色，由系統依所選圖示的預設色階自動配發並寫入資料庫，保留未來自訂顏色的擴充空間）。
- **匯入舊資料（CSV）**：選擇手機內 `.csv` 檔匯入歷史帳目（規格見第 4 節）。
- **備份與還原（JSON）**：
  - `匯出 JSON 備份`：產出完整資料備份檔並呼叫系統分享選單（可存至本機資料夾或自行上傳雲端）。
  - `匯入 JSON 還原`：選擇先前匯出的 `.json` 檔還原資料。
- **APP 資訊**：顯示 APP 版本號。

### 3.6 新增／編輯記帳畫面
- 頂部類型切換：`支出` / `收入` / `帳戶互轉`。
- 輸入欄位：
  1. **日期**：預設為今天，點擊開啟日期選擇器，顯示 `YYYY/M/D (週X)`。
  2. **金額**：數字鍵盤，僅接受正整數。
  3. **帳戶與類別（點擊從下而上彈出 Bottom Drawer 選擇）**：
     - 支出模式：點「帳號」彈出分區帳戶抽屜（依自訂順序排列）＋點「支出類別」彈出圖示網格抽屜。
     - 收入模式：點「帳號」彈出帳戶抽屜＋點「收入類別」彈出圖示網格抽屜。
     - 帳戶互轉模式：點「轉出帳號」與「轉入帳號」分別彈出帳戶抽屜（驗證兩者不可相同，隱藏類別欄位）。
  4. **備註**：選填純文字單行／多行輸入。
- 操作按鈕：`儲存`（統一主色藍；編輯模式於 Header 右上角提供垃圾桶刪除鈕，點擊跳出 Confirm Dialog 確認後刪除）。
- 儲存成功回饋：關閉表單後於底部顯示 Action Snackbar（`已儲存 · YYYY/MM/DD` ＋右側 `查看` 按鈕），點擊 `查看` 直接跳至明細頁並切換至所屬月份、**精準捲動定位到該天的該筆紀錄並高亮顯示（同帳戶排序的 active 樣式）**，方便即時修正誤選日期。

---

## 4. 資料匯入與備份規格

### 4.1 舊資料 CSV 匯入規格
- **檔案格式**：UTF-8（需相容 UTF-8 BOM），逗號（`,`）分隔，含標題列。
- **欄位定義（共 6 欄）**：
  ```csv
  日期,類型,帳號,類別,金額,備註
  2022/1/30 (週日),支出,郵局,生活用品,518,茶葉+HDMI
  2022/2/5 (週六),帳戶互轉,臺銀,現金,10000,
  2026/12/4 (週五),帳戶互轉,永豐,永豐信用卡,12325,
  ```
- **解析與對應規則**：
  1. **日期解析**：自動去除星期括號（如 ` (週日)`），支援 `YYYY/M/D`、`YYYY/MM/DD`、`YYYY-MM-DD`，統一轉換為 `YYYY-MM-DD`。
  2. **金額解析**：自動去除空白、貨幣符號 `$` 與千分位逗號 `,`（支援如 `"10,000"`），轉為正整數。
  3. **類型對應**：
     - `支出` → `type = 'expense'`、`account = 帳號`、`category = 類別`
     - `收入` → `type = 'income'`、`account = 帳號`、`category = 類別`
     - `帳戶互轉` → `type = 'transfer'`、`account = 帳號`（轉出）、`to_account = 類別`（轉入）、`category = null`
  4. **自動建立帳戶與信用卡判別**：
     - 若 `帳號`（或互轉時的 `類別` 欄位轉入帳號）尚未存在於資料庫，自動建立新帳戶，初始餘額預設為 `0`。
     - **帳戶類型自動判別規則**：名稱包含 `信用卡`（例如 `永豐信用卡`）→ `type = 'credit_card'`；名稱包含 `股`（例如 `永豐股`、`國泰股`）→ `type = 'stock'`；其餘 → `type = 'general'`。
  5. **自動建立類別**：
     - 若支出或收入的 `類別` 尚未存在於對應類型中，自動建立該類別並依內建調色盤自動配發圖表顏色。
  6. **錯誤處理與回饋**：
     - 跳過全空白列。
     - 單一 Transaction 批次寫入，確保要嘛全部成功、要嘛不留殘缺資料；若有無法解析的異常列，匯入後回報行號與原因。
     - 匯入完成後顯示摘要彈窗（例：成功匯入 X 筆交易、自動建立 Y 個帳戶、Z 個類別）。

### 4.2 JSON 備份與還原規格
- **匯出檔名**：`expense-tracker-backup-YYYYMMDD-HHmmss.json`
- **資料結構**：
  ```json
  {
    "schemaVersion": 1,
    "exportedAt": "2026-12-07T08:30:00+08:00",
    "accounts": [
      {
        "id": 1,
        "name": "永豐信用卡",
        "type": "credit_card",
        "initialBalance": 0,
        "isHidden": false,
        "sortOrder": 1
      }
    ],
    "categories": [
      {
        "id": 1,
        "name": "生活用品",
        "type": "expense",
        "icon": "cart-outline",
        "isHidden": false,
        "sortOrder": 1
      }
    ],
    "transactions": [
      {
        "id": 1,
        "date": "2022-01-30",
        "type": "expense",
        "accountId": 2,
        "toAccountId": null,
        "categoryId": 1,
        "amount": 518,
        "note": "茶葉+HDMI"
      }
    ]
  }
  ```
- **還原流程**：
  1. 選取 `.json` 檔案後，先驗證 `schemaVersion` 與必要欄位結構是否合法。
  2. 跳出警告確認視窗（顯示備份時間與筆數，提示將**覆蓋目前手機內所有資料**）。
  3. 確認後於單一 SQLite Transaction 內清空舊表並還原所有 `accounts`、`categories`、`transactions`（保留原始 ID 與關聯；JSON 僅儲存純業務資料不含 `color`，還原時依各類別 `icon` 以三層 fallback 規則自動配發顏色寫入資料庫）。

---

## 5. 資料模型（SQLite Schema）

```sql
-- 帳戶表
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('general', 'stock', 'credit_card')),
  initial_balance INTEGER NOT NULL DEFAULT 0,
  is_hidden INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 類別表（支出與收入分開，允許同名分屬不同類型）
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
  icon TEXT NOT NULL DEFAULT 'pricetag-outline',
  color TEXT NOT NULL,
  is_hidden INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  UNIQUE(name, type)
);

-- 交易明細表
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL, -- 格式: YYYY-MM-DD
  type TEXT NOT NULL CHECK (type IN ('expense', 'income', 'transfer')),
  account_id INTEGER NOT NULL,
  to_account_id INTEGER, -- 僅 transfer 使用
  category_id INTEGER,   -- 僅 expense / income 使用
  amount INTEGER NOT NULL CHECK (amount > 0),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (account_id) REFERENCES accounts(id),
  FOREIGN KEY (to_account_id) REFERENCES accounts(id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 常用查詢索引
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_to_account ON transactions(to_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
```

---

## 6. 技術架構建議

- **框架**：React Native + Expo (SDK 最新穩定版) + TypeScript
- **路由導航**：`expo-router`（支援檔案式路由與 Bottom Tabs）
- **本地資料庫**：`expo-sqlite`
- **圖表**：`react-native-gifted-charts`（搭配 `react-native-svg`，原生支援互動式 Donut Chart）
- **檔案與匯入匯出**：
  - `expo-document-picker`（選取 CSV / JSON）
  - `expo-file-system`（讀寫檔案）
  - `expo-sharing`（將匯出的 JSON 交給 Android 系統分享／儲存）
  - `papaparse`（輕量可靠解析含雙引號與逗號的 CSV）
- **Android APK 打包方式**：
  - **方案 A（免裝 Android SDK）**：使用 Expo EAS Build（免費額度，雲端編譯直接下載 `.apk`）。
  - **方案 B（純本機離線編譯）**：安裝 Android Studio / JDK 後執行 `npx expo prebuild --platform android` 並以 `./gradlew assembleRelease` 產出 `.apk`。

---

## 7. 開發里程碑（Roadmap）

1. **M1｜專案初始化與資料層**：建立 Expo TypeScript 專案、設定 `expo-router` 4 分頁結構、建立 SQLite Schema 與 Repository 存取層。
2. **M2｜帳戶、類別與核心記帳**：完成帳戶／類別管理（含隱藏機制）、新增／編輯／刪除交易、帳戶即時餘額與淨資產計算、首頁按月每日明細列表。
3. **M3｜統計圖表與搜尋篩選**：完成月度支出／收入 Donut Chart 與下方類別明細（含點擊下鑽），以及備註關鍵字搜尋與多條件篩選頁。
4. **M4｜CSV 匯入與 JSON 備份還原**：實作 6 欄 CSV 解析（含 `信用卡` 自動判別與自動建檔）與 JSON 完整匯出／覆蓋還原功能。
5. **M5｜體驗打磨與 APK 打包**：實測大量歷史資料（數千筆 CSV）滑動流暢度與邊界案例，打包 Release Android APK 並於實機安裝驗證。

---

## 8. 驗收標準（Acceptance Criteria）

- [ ] 可離線新增、編輯、刪除「支出」、「收入」、「帳戶互轉」三種交易，首頁正確按月份與日期分組顯示 `YYYY/M/D (週X)`。
- [ ] 可新增「一般帳戶」與「信用卡帳戶」並設定初始餘額；刷卡消費與帳戶互轉繳卡費後，帳戶餘額與淨資產計算完全正確。
- [ ] 隱藏帳戶或類別後，新增記帳選單不再出現，但歷史明細與統計數字不受影響。
- [ ] 統計頁切換月份與「支出／收入」時，總額、Donut Chart 比例與下方各類別明細一致，且帳戶互轉不計入支出或收入。
- [ ] 搜尋與篩選頁可透過備註關鍵字、特定帳戶或特定類別正確查出跨月歷史紀錄。
- [ ] 匯入既有的 6 欄逗號分隔 CSV 後，自動建立缺少的帳戶（名稱含 `信用卡` 自動設為信用卡帳戶）與類別，且互轉正確對應轉出／轉入帳戶。
- [ ] 手動匯出 JSON 後清除資料再匯入該 JSON，所有帳戶（含初始餘額與隱藏狀態）、類別與交易紀錄皆可 100% 完整還原。
- [ ] 成功建置 Android `.apk` 並可於 Android 手機直接安裝與離線使用。
