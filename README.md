# R & A Life Lab 1.0

繁體中文、可離線的生活工具 PWA。內建的茶、咖啡、料理及優格配方可在「調整配方與計時」修改。茶與料理的初始時間是可調整的起點。

## 部署到 GitHub Pages

1. 建立獨立的公開儲存庫，例如 `life-lab`。GitHub Free 可使用公開儲存庫的 Pages。
2. 解壓縮後，將本資料夾內容放在新儲存庫的 `main` 根目錄。包含隱藏檔 `.nojekyll`。
3. 在儲存庫的 Settings → Pages 選擇 Deploy from a branch，選取 `main` 與 `/ (root)`。使用 Pages 產生的 HTTPS 專案網址。
4. 兩支 iPhone 可使用同一網址。第一次連線開啟後讓離線快取完成，再加入主畫面並測試離線開啟。

[GitHub Pages 發佈說明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 泡茶預設值

三款茶以各泡相同的注水溫度沖泡。預設秒數供試泡，可按茶葉批次、茶水比與口味調整。茶包裝有沖泡說明時，以該批茶的說明為準。

- 天池高山茶以 6 g 茶葉、每泡 150 g 水及 95 °C 注水試泡。七泡依序為 60、50、60、80、110、140、170 秒，前三泡選在參考範圍內，第四泡後依建議每泡延長 15–30 秒。[益春茶舍福壽山茶沖泡建議](https://www.yichuntea.tw/Introduction-to-Fushoushan-Tea)
- 阿里山烏龍以 92 °C 注水，首泡 40 秒，之後每泡加 10 秒。92 °C 位於製茶廠建議的 90–95 °C 範圍內。[太平製茶阿里山高山茶](https://taipintaiwantea.com/product?id=alishan)
- 台茶 18 號紅玉以 90 °C 注水，前三泡分別為 40、30、45 秒。第四泡起以每次加 15 秒作為試泡起點，茶湯轉淡時可提前結束。[日月老茶廠紅玉紅茶](https://www.assamteafarm.com.tw/zh-TW/products/tt18-ruby-150g)

## iPhone 計時器

每泡點「啟動計時器」，會把秒數交給已設定的 `Life Lab Timer`。捷徑以「時鐘」的「啟動計時器」動作開始倒數後結束，Life Lab 使用 Apple 的回呼網址開回該泡。出湯後點「完成」。需要確認捷徑時，可從「設定」測試 10 秒。iOS 決定以哪個視窗開啟回呼網址，可能會在 Safari 開啟同一頁。

[Apple 捷徑回呼網址說明](https://support.apple.com/guide/shortcuts/apdcd7f20a6f/ios)

## 私人資料

每部手機在自己的網頁 App 儲存紀錄、收藏、自訂配方與私人食譜。私人食譜可以從「設定」匯出 JSON 傳給對方。對方匯入後會新增或更新同一食譜並保留自己的紀錄。完整備份可還原整套資料，包含私人食譜與紀錄，請保存在私人位置。更換網址、清除網站資料或換手機前先備份。

## 本機開發與更新

使用任意靜態 HTTP 伺服器從這個目錄提供網站。直接開啟 index.html 可以瀏覽介面，離線安裝須使用 HTTPS 或 localhost。版本更新時一併更改 sw.js 的 cacheName，再推送到 Pages。
