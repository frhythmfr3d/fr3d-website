(function () {
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 影片牆：分類篩選 + 顯示更多
  function mountGallery(root) {
    const items = window[root.dataset.source];
    const limit = Number(root.dataset.limit) || 8;
    const filters = el('div', 'filters');
    const grid = el('div', 'videos');
    const more = el('button', 'btn more');
    let category = '全部';
    let expanded = false;

    function render() {
      const list = items.filter((v) => category === '全部' || v[2] === category);
      grid.replaceChildren(...(expanded ? list : list.slice(0, limit)).map(([id, title]) => {
        const button = el('button', 'video');
        button.dataset.video = id;
        const thumb = el('span', 'thumb');
        const img = el('img');
        img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
        img.alt = `${title}（影片縮圖）`;
        img.loading = 'lazy';
        thumb.append(img);
        button.append(thumb, el('span', 'title', title));
        return button;
      }));
      more.hidden = expanded || list.length <= limit;
      more.textContent = `顯示全部 ${list.length} 支`;
    }

    ['全部', ...new Set(items.map((v) => v[2]))].forEach((name) => {
      const chip = el('button', '', name);
      chip.setAttribute('aria-pressed', String(name === category));
      chip.addEventListener('click', () => {
        category = name;
        expanded = false;
        [...filters.children].forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
        render();
      });
      filters.append(chip);
    });
    more.addEventListener('click', () => { expanded = true; render(); });
    root.replaceChildren(filters, grid, more);
    render();
  }
  const galleries = document.querySelectorAll('.gallery');
  galleries.forEach(mountGallery);
  // youtube-sync.js 抓到新影片時，重畫有變動的影片牆
  document.addEventListener('videos:updated', (e) => {
    galleries.forEach((g) => { if (e.detail.includes(g.dataset.source)) mountGallery(g); });
  });

  // 影片播放視窗
  const player = document.getElementById('player');
  const frame = player.querySelector('.frame');

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-video]');
    if (!trigger) return;
    const id = trigger.dataset.video;
    // 直接用檔案開啟 (file://) 時 YouTube 不允許內嵌，改開新分頁
    if (location.protocol === 'file:') {
      window.open(`https://www.youtube.com/watch?v=${id}`, '_blank', 'noopener');
      return;
    }
    const iframe = el('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    iframe.title = 'YouTube 影片';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.replaceChildren(iframe);
    player.showModal();
  });

  player.querySelector('.close').addEventListener('click', () => player.close());
  player.addEventListener('click', (e) => { if (e.target === player) player.close(); });
  player.addEventListener('close', () => frame.replaceChildren());

  // 去背角色與產品：用 cutouts.js 描好的輪廓當遮罩
  const svgNode = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };
  // 帶 data-lazy 的是大圖，快捲到時才載入
  const nearby = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.querySelector('image').setAttribute('href', window.CUTOUTS[entry.target.dataset.cutout].src);
      nearby.unobserve(entry.target);
    });
  }, { rootMargin: '900px 0px' });
  document.querySelectorAll('[data-cutout]').forEach((host, index) => {
    const cut = window.CUTOUTS[host.dataset.cutout];
    const [x, y, w, h] = cut.box;
    const id = `cut-${index}`;
    const svg = svgNode('svg', { viewBox: `${x} ${y} ${w} ${h}`, width: w, height: h, class: 'sticker' });
    if (host.dataset.alt) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', host.dataset.alt); }
    const mask = svgNode('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: cut.w, height: cut.h });
    mask.append(svgNode('path', { d: cut.d, fill: '#fff', 'fill-rule': 'evenodd', stroke: '#000', 'stroke-width': cut.trim }));
    const image = svgNode('image', { width: cut.w, height: cut.h, mask: `url(#${id})` });
    svg.append(mask, image);
    host.append(svg);
    if (nearby && host.hasAttribute('data-lazy')) nearby.observe(host);
    else image.setAttribute('href', cut.src);
  });

  // 主視覺角色跟著滑鼠產生景深
  const hero = document.querySelector('.hero');
  if (hero && !calm && window.matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--px', ((e.clientX - box.left) / box.width - .5).toFixed(3));
      hero.style.setProperty('--py', ((e.clientY - box.top) / box.height - .5).toFixed(3));
    });
  }

  // 獎項桂冠
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('.emblem').forEach((emblem) => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 200 150');
    svg.setAttribute('aria-hidden', 'true');
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 9; i++) {
        const angle = (20 + i * 16) * Math.PI / 180; // 由下往上
        const x = 100 + side * Math.sin(angle) * 82;
        const y = 75 + Math.cos(angle) * 66;
        const tilt = side * (90 - (20 + i * 16));
        [-1, 1].forEach((leafSide) => {
          const leaf = document.createElementNS(NS, 'ellipse');
          const lx = x + side * leafSide * Math.sin(angle) * 6;
          const ly = y + leafSide * Math.cos(angle) * 6;
          leaf.setAttribute('cx', lx.toFixed(1));
          leaf.setAttribute('cy', ly.toFixed(1));
          leaf.setAttribute('rx', (8.5 - i * .45).toFixed(1));
          leaf.setAttribute('ry', (3.2 - i * .16).toFixed(1));
          leaf.setAttribute('transform', `rotate(${tilt + side * leafSide * 28} ${lx.toFixed(1)} ${ly.toFixed(1)})`);
          svg.append(leaf);
        });
      }
    });
    emblem.prepend(svg);
  });

  // 捲動進場
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal').forEach((node) => io.observe(node));
  }

  // 手機選單
  const menu = document.querySelector('.menu');
  const links = document.getElementById('links');
  const setMenu = (open) => {
    links.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  };
  menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.addEventListener('click', () => setMenu(false));

  document.getElementById('year').textContent = new Date().getFullYear();
})();
