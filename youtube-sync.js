// 抓 YouTube 頻道的新影片，加到各區影片牆最前面（分類「最新上架」）。設定在 config.js。
// 任何一步失敗都只記一行警告，網站維持 data.js 的內容。
(function () {
  const CACHE_MS = 30 * 60 * 1000; // 同一位訪客 30 分鐘內不重抓，節省 API 額度

  async function newUploads(channelId, apiKey, since) {
    const playlistId = 'UU' + channelId.slice(2); // 頻道的「上傳的影片」清單
    const cacheKey = `yt-sync:${playlistId}:${since}`;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey));
      if (cached && Date.now() - cached.at < CACHE_MS) return cached.videos;
    } catch (e) { /* 瀏覽器停用儲存時直接重抓 */ }

    const videos = [];
    let pageToken = '';
    for (let page = 0; page < 5; page++) {
      const params = new URLSearchParams({ part: 'snippet,contentDetails', maxResults: '50', playlistId, key: apiKey });
      if (pageToken) params.set('pageToken', pageToken);
      const response = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${params}`);
      if (!response.ok) throw new Error(`YouTube API 回應 ${response.status}`);
      const data = await response.json();

      let found = 0;
      for (const item of data.items || []) {
        const published = item.contentDetails?.videoPublishedAt; // 私人或已刪除的影片沒有這個欄位
        if (!published || Date.parse(published) < since) continue;
        videos.push({ id: item.contentDetails.videoId, title: item.snippet.title, published });
        found++;
      }
      pageToken = data.nextPageToken;
      if (!pageToken || !found) break;
    }

    try { localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), videos })); } catch (e) { /* 同上 */ }
    return videos;
  }

  async function sync() {
    const config = window.YOUTUBE_SYNC;
    if (!config || !config.apiKey) return;
    const since = Date.parse(config.since);

    const results = await Promise.allSettled(config.channels.map(async (channel) => {
      const videos = await newUploads(channel.id, config.apiKey, since);
      const hidden = config.exclude && new RegExp(config.exclude, 'i');
      return videos.filter((video) => !(hidden && hidden.test(video.title))).map((video) => {
        const rule = config.rules.find(([, words]) => new RegExp(words, 'i').test(video.title));
        return { ...video, section: rule ? rule[0] : channel.section };
      });
    }));
    results.filter((r) => r.status === 'rejected')
      .forEach((r) => console.warn('影片自動更新失敗：', r.reason.message));

    // 由舊到新逐一插到最前面，最後最新的排第一
    const fresh = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
      .sort((a, b) => a.published.localeCompare(b.published));
    const changed = new Set();
    fresh.forEach(({ id, title, section }) => {
      const list = window[section];
      if (!list || !/^[\w-]{11}$/.test(id) || list.some((v) => v[0] === id)) return;
      list.unshift([id, title, '最新上架']);
      changed.add(section);
    });
    if (changed.size) document.dispatchEvent(new CustomEvent('videos:updated', { detail: [...changed] }));
  }

  window.syncYouTube = sync;
  sync();
})();
