# R & A Life Lab 1.0

繁體中文、可離線的生活工具 PWA。內建的茶、咖啡、料理及優格配方可在「調整配方與計時」修改。茶與料理的初始時間是可調整的起點。

## 部署到 GitHub Pages

1. 建立獨立的公開儲存庫，例如 `life-lab`。GitHub Free 可使用公開儲存庫的 Pages。
2. 解壓縮後，將本資料夾內容放在新儲存庫的 `main` 根目錄。包含隱藏檔 `.nojekyll`。
3. 在儲存庫的 Settings → Pages 選擇 Deploy from a branch，選取 `main` 與 `/ (root)`。使用 Pages 產生的 HTTPS 專案網址。
4. 兩支 iPhone 可使用同一網址。第一次連線開啟後讓離線快取完成，再加入主畫面並測試離線開啟。

[GitHub Pages 發佈說明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## iPhone 計時

在 Safari 開啟網址，從分享選單選擇「加入主畫面」，如有「作為網頁 App 打開」則一併啟用。兩支手機各建立一次名為 `Life Lab Timer` 的捷徑。加入「從輸入取得數字」並選「捷徑輸入」，再加入時鐘的「啟動計時器」，時間填數字變數，單位選秒。若選不到「捷徑輸入」，先開啟該捷徑的分享表單設定並接受文字。

App 會使用 `shortcuts://run-shortcut?name=Life%20Lab%20Timer&input=text&text=60` 這類連結。從「設定」按 10 秒測試按鈕，確認 Clock 有倒數，鎖屏等候響鈴。再由主畫面 App 開啟天池高山茶並測試第三泡 60 秒。系統響鈴後回到 App 啟動下一段。iOS 可能顯示開啟捷徑的提示，實際行為以各台 iPhone 為準。App 的 iOS 紀錄代表已請求啟動捷徑。

[Apple 捷徑 URL 文件](https://support.apple.com/zh-tw/guide/shortcuts/apd624386f42/ios)  
[Apple 系統計時器說明](https://support.apple.com/guide/iphone/set-timers-iph8241d6b2a/ios)

## 私人資料

每部手機在自己的網頁 App 儲存紀錄、收藏、自訂配方與私人食譜。私人食譜可以從「設定」匯出 JSON 傳給對方。對方匯入後會新增或更新同一食譜並保留自己的紀錄。完整備份可還原整套資料，包含私人食譜與紀錄，請保存在私人位置。更換網址、清除網站資料或換手機前先備份。前景網頁計時需保持頁面開啟，建議手機鎖屏時使用 iPhone 系統計時。

## 本機開發與更新

使用任意靜態 HTTP 伺服器從這個目錄提供網站。直接開啟 index.html 可以瀏覽介面，離線安裝須使用 HTTPS 或 localhost。版本更新時一併更改 sw.js 的 cacheName，再推送到 Pages。
