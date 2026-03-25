# 🏠 家庭管理平台 v2.0

> 採購清單 + 幼兒聯絡簿，一個 App 全包辦

---

## 📦 完整專案結構

```
family-hub/
├── backend/
│   ├── package.json              # 含 @anthropic-ai/sdk、multer
│   ├── .env.example              # 所有環境變數說明
│   ├── prisma/
│   │   └── schema.prisma         # 完整 DB Schema（Users/Items/Purchases/Students/DailyLogs/Tasks）
│   └── src/
│       ├── index.js              # 主伺服器（採購 + 聯絡簿路由全整合）
│       ├── middleware/auth.js    # JWT 驗證（兩模組共用）
│       └── routes/
│           ├── auth.js           # 登入/註冊
│           ├── items.js          # 商品 CRUD + 條碼查詢
│           ├── purchases.js      # 購買紀錄
│           ├── analytics.js      # 採購統計
│           ├── invoice.js        # 財政部電子發票
│           ├── students.js       # 孩子資料 ★新增
│           ├── logs.js           # 每日聯絡簿 CRUD ★新增
│           ├── tasks.js          # 待辦事項 ★新增
│           ├── ocr.js            # Claude Vision OCR 辨識 ★新增
│           └── schoolAnalytics.js # 成長統計分析 ★新增
└── frontend/src/
    ├── App.jsx                   # 雙模組切換器 + Router ★更新
    ├── index.css                 # 全域樣式（含聯絡簿樣式）★更新
    ├── context/AuthContext.jsx   # 登入狀態（共用）
    ├── hooks/usePurchases.js     # 採購 React Query hooks
    └── pages/
        ├── LoginPage.jsx
        ├── SearchPage.jsx        # 採購模組
        ├── AddPurchasePage.jsx
        ├── DashboardPage.jsx
        ├── InventoryPage.jsx
        ├── RecordsPage.jsx
        ├── ScanPage.jsx
        ├── InvoicePage.jsx
        └── school/               # ★ 聯絡簿模組（全新）
            ├── SchoolDashboard.jsx   # 今日概況 + 待辦清單
            ├── NewEntry.jsx          # 拍照 + OCR 自動填表
            ├── SchoolHistory.jsx     # 歷史紀錄展開列表
            ├── SchoolAnalytics.jsx   # 體溫圖表 + 情緒/症狀統計
            └── SchoolSettings.jsx    # 新增/管理孩子資料
```

---

## 🚀 啟動步驟

### 1. 環境變數設定
```bash
cd backend
cp .env.example .env
```

編輯 `.env`：
```env
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/family_hub"
JWT_SECRET="your-super-secret-key"
FRONTEND_URL="http://localhost:3000"
PORT=4000

# 聯絡簿 OCR（必填才能使用自動辨識）
ANTHROPIC_API_KEY=sk-ant-...

# 電子發票（選填）
INVOICE_APP_ID=
INVOICE_API_KEY=
```

### 2. 安裝套件
```bash
# 後端
cd backend && npm install

# 前端
cd ../frontend && npm install
```

### 3. 資料庫 Migration
```bash
cd backend
npx prisma migrate dev --name add-school-module
node src/prisma/seed.js    # 建立示範資料
```

### 4. 啟動
```bash
# 終端機 1
cd backend && npm run dev   # → http://localhost:4000

# 終端機 2
cd frontend && npm start    # → http://localhost:3000
```

---

## 📡 API 端點總覽

### 採購模組
| 方法 | 路徑 | 說明 |
|------|------|------|
| POST | `/api/auth/login` | 登入 |
| GET  | `/api/items/search?q=` | 購買前查詢 |
| GET  | `/api/items/barcode/:code` | 條碼查詢 |
| POST | `/api/purchases` | 新增購買紀錄 |
| PATCH | `/api/purchases/item/:id/deplete-all` | 標記用完 |
| GET  | `/api/analytics/summary` | 採購統計 |
| POST | `/api/invoice/list` | 電子發票清單 |

### 聯絡簿模組（★新增）
| 方法 | 路徑 | 說明 |
|------|------|------|
| GET  | `/api/students` | 取得所有孩子 |
| POST | `/api/students` | 新增孩子 |
| GET  | `/api/logs?studentId=` | 取得聯絡簿紀錄 |
| POST | `/api/logs` | 新增每日紀錄 |
| PUT  | `/api/logs/:id` | 更新/修正紀錄 |
| GET  | `/api/tasks?studentId=&completed=false` | 待辦清單 |
| PATCH | `/api/tasks/:id/toggle` | 切換完成狀態 |
| POST | `/api/ocr/analyze` | Claude Vision OCR 辨識 |
| GET  | `/api/school-analytics/summary` | 成長統計 |

---

## 🤖 OCR 辨識流程

```
手機拍照
   ↓
前端壓縮為 base64
   ↓
POST /api/ocr/analyze
   ↓
Claude claude-sonnet-4-5 Vision API
   ↓
結構化 JSON（日期/體溫/情緒/老師評語/待辦...）
   ↓
前端顯示辨識結果供確認/修正
   ↓
POST /api/logs 儲存
```

**辨識欄位：**
- 日期（民國→西元自動轉換）
- 托送 / 接送時間
- 奶量 / 副食品
- 睡眠時段 + 品質
- 活動勾選項
- 排便狀況
- 情緒勾選
- 症狀勾選
- 體溫記錄
- 老師的話（手寫評語）
- 家長回覆
- 備品數量
- 待辦事項提取

---

## 📱 前端路由

| URL | 頁面 |
|-----|------|
| `/search` | 採購查詢（預設首頁） |
| `/scan` | 條碼掃描 |
| `/add` | 新增採購 |
| `/invoice` | 電子發票載具 |
| `/dashboard` | 採購統計 |
| `/inventory` | 庫存清單 |
| `/records` | 購買紀錄管理 |
| `/school` | 聯絡簿今日概況 |
| `/school/new-entry` | 拍照新增紀錄 |
| `/school/history` | 歷史記錄 |
| `/school/analytics` | 成長分析 |
| `/school/settings` | 孩子管理 |
