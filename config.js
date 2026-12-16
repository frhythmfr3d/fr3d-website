// YouTube 自動更新設定
//
// 把金鑰貼進下面的 apiKey 就會啟用；留空時，網站照常顯示 data.js 裡的清單。
//
// 申請金鑰（免費，用您自己的 Google 帳號）：
//   1. 開 https://console.cloud.google.com/ 建立一個專案
//   2. 「API 和服務」→「程式庫」→ 啟用 YouTube Data API v3
//   3. 「API 和服務」→「憑證」→「建立憑證」→「API 金鑰」
//   4. 編輯這把金鑰：
//      - 應用程式限制選「網站」，填您的網域，例如 https://example.com/*
//        （要在自己電腦測試，再加一筆 http://localhost:8765/*）
//      - API 限制只勾 YouTube Data API v3
//   金鑰會出現在網頁原始碼裡，所以第 4 步的限制一定要設。
window.YOUTUBE_SYNC = {
  apiKey: '',

  // 只自動加入這個時間之後上架的影片（更早的已整理在 data.js）
  since: '2026-12-12T00:00:00+08:00',

  // 標題含有這些字的新影片不會自動上架
  exclude: '李小龍|Bruce ?Lee',

  // 每個頻道的新影片，預設放到哪一區
  channels: [
    { id: 'UCPZExVThyJxYXq2C8ITOH1Q', section: 'GARB_VIDEOS' }, // 幻想曲動畫世界
    { id: 'UC6kskeNeMbKfXv2ceKmnIZg', section: 'EGG_VIDEOS' },  // EGGTACK硬起來-蛋蛋俠
    { id: 'UCkVl4BgKVEPa1O_6yHGNyHA', section: 'AD_VIDEOS' },   // MemoryLoss2010
  ],

  // 標題含有這些字時，改放到對應區塊（由上往下，第一個符合的算數）
  rules: [
    ['EGG_VIDEOS', '蛋蛋俠|eggtack'],
    ['GARB_VIDEOS', '海底大作戰|garb ?age'],
    ['MEMORY_VIDEOS', '憶世界|蝕憶|memory loss'],
    ['AD_VIDEOS', '廣告'],
  ],
};
