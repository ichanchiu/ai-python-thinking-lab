# Cloudflare Pages + D1 部署與 Google 登入設定指南

本課程平台部署於 **`https://learn-python.telearn.best`**（Cloudflare Pages + Pages Functions + D1，採 Fail-Closed 伺服端權限守門）。

## 1. 雲端資源清冊
- **Cloudflare Pages 專案**：`learn-python-telearn`（綁定 GitHub `ichanchiu/ai-python-thinking-lab` `main` 分支，每次 `git push` 自動部署）
- **自訂網域**：`https://learn-python.telearn.best`
- **Cloudflare D1 資料庫**：`learn-python-db`（UUID：`312259c7-6021-4242-a5f8-32f48893bacd`，區域：`apac`，Binding 名稱：`COURSE_DB`）
- **資料表結構**：見 `migrations/0001_learn_python_platform.sql`

## 2. 啟用 Google 一鍵登入（2 分鐘設定）

在 [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials) 開啟既有的 OAuth 2.0 Web Client（`936059716769-l49p9ijtck07u9flt09m9ln7c33v3nrk.apps.googleusercontent.com`）或建立新的 Web Client：

1. **已授權的 JavaScript 來源（Authorized JavaScript origins）** 新增：
   ```text
   https://learn-python.telearn.best
   ```
2. **已授權的重新導向 URI（Authorized redirect URIs）** 新增（請勿加尾斜線）：
   ```text
   https://learn-python.telearn.best/api/auth/google/callback
   ```
3. 至 Cloudflare Dashboard → **Workers & Pages → `learn-python-telearn` → Settings → Variables and Secrets**，新增 Encrypted Secret：
   - `GOOGLE_CLIENT_SECRET`：貼上該 OAuth Client 的 Client Secret（`GOOGLE_CLIENT_ID` 已預填完成）。
   - 儲存後重新部署（或觸發一次 Retry Deployment）即立刻啟用 Google 一鍵登入！

## 3. 環境變數與金鑰一覽

| 變數名稱 | 類型 | 說明 |
| --- | --- | --- |
| `COURSE_DB` | D1 Binding | `learn-python-db`（已綁定） |
| `INSTRUCTOR_EMAIL` | Plain text | 主講師授權信箱（`ichanchiu@gmail.com`） |
| `INSTRUCTOR_EMAILS` | Plain text | 多講師／助教授權名單（以逗號分隔，皆具完整講師後台權限） |
| `COURSE_AUTH_SECRET` | Secret | 課程代碼 HMAC 簽章用高強度隨機金鑰（已設定） |
| `INSTRUCTOR_PASSWORD` | Secret | 講師一般帳密登入初始密碼（登入後亦可於帳號中心自行變更） |
| `GOOGLE_CLIENT_ID` | Plain text | Google OAuth Web Client ID（已預填） |
| `GOOGLE_CLIENT_SECRET` | Secret | Google OAuth Web Client Secret（待至 Cloudflare Dashboard 填入） |
