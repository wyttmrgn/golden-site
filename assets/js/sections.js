// Homepage sections: the Recent Work carousel, the before-and-after job picker, and the service area map.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Recent work: arrows page through the row; touch and trackpads scroll it directly ----------
  const track = document.getElementById('gallery');
  const arrows = [...document.querySelectorAll('[data-work]')];
  if (track && arrows.length) {
    // Both arrows always work: at the last photo Next goes back to the first, and at the first Previous goes to the last
    arrows.forEach((b) => b.addEventListener('click', () => {
      const dir = +b.dataset.work, max = track.scrollWidth - track.clientWidth;
      const behavior = reduce ? 'auto' : 'smooth';
      // At either end, fade out, jump straight to the other end and fade back in, instead of scrolling past every photo
      const wrapTo = (left) => {
        if (reduce) return track.scrollTo({ left, behavior: 'instant' });
        track.classList.add('is-wrapping');
        setTimeout(() => { track.scrollTo({ left, behavior: 'instant' }); track.classList.remove('is-wrapping'); }, 160);
      };
      if (dir > 0 && track.scrollLeft >= max - 2) return wrapTo(0);
      if (dir < 0 && track.scrollLeft <= 2) return wrapTo(max);
      // Page by whole photos: land each tap exactly on a photo's left edge, so the snap never fights the arrow
      const shots = [...track.querySelectorAll('.shot')];
      const lefts = shots.map((el) => el.offsetLeft - shots[0].offsetLeft);
      const now = lefts.reduce((best, x, i) => (Math.abs(x - track.scrollLeft) < Math.abs(lefts[best] - track.scrollLeft) ? i : best), 0);
      const perPage = Math.max(1, Math.round(track.clientWidth / (lefts[1] || track.clientWidth)) - 1);
      const to = Math.min(shots.length - 1, Math.max(0, now + dir * perPage));
      track.scrollTo({ left: Math.min(lefts[to], max), behavior });
    }));
    // "See Wall Work" and similar links land on the row already showing that kind of job
    document.querySelectorAll('[data-work-cat]').forEach((l) => l.addEventListener('click', () => {
      const shot = track.querySelector(`.shot[data-cat="${l.dataset.workCat}"]`);
      if (shot) track.scrollTo({ left: track.scrollLeft + shot.getBoundingClientRect().left - track.getBoundingClientRect().left, behavior: 'auto' });
    }));
  }

  // ---------- Before and after: pick a job, the slider swaps to it ----------
  const JOBS = [
    { after: 'front-bed-after', before: 'front-bed-before',
      afterAlt: 'After: sculpted front bed with a crisp edge and new shrubs', beforeAlt: 'Before: front porch bed with thin, uneven mulch',
      note: 'Thin, patchy mulch and a bed line that wandered. Now a sweeping bed line with a clean edge, fresh plantings stepped down toward the walk, and new mulch.' },
    { after: 'entry-after', before: 'entry-before',
      afterAlt: 'After: rebuilt front steps and refreshed foundation beds', beforeAlt: 'Before: cracked concrete steps and overgrown beds',
      note: 'Cracked concrete steps and overgrown beds at the front door. Now rebuilt steps and refreshed foundation beds.' },
    { after: 'stone-bed-after', before: 'stone-bed-before',
      afterAlt: 'After: white stone bed with fresh plantings and block edging', beforeAlt: 'Before: bare, patchy side bed',
      note: 'A bare, patchy side bed. Now white stone, fresh plantings and a block edge.' }
  ];
  const frame = document.getElementById('ba-frame');
  const jobBtns = [...document.querySelectorAll('[data-job]')];
  if (frame && jobBtns.length) {
    const imgA = document.getElementById('ba-after'), imgB = document.getElementById('ba-before');
    const range = frame.querySelector('.compare-range'), note = document.getElementById('ba-note');
    const set = (img, name, alt) => {
      img.src = `assets/img/${name}.jpg`;
      img.srcset = `assets/img/${name}-sm.jpg 600w, assets/img/${name}.jpg 1200w`;
      img.alt = alt;
    };
    jobBtns.forEach((b) => b.addEventListener('click', async () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      const job = JOBS[+b.dataset.job];
      jobBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      frame.classList.add('is-swapping');
      // Load both photos first so the seam never shows one job's before against another's after
      const pre = [job.after, job.before].map((n) => { const i = new Image(); i.src = `assets/img/${n}${innerWidth < 700 ? '-sm' : ''}.jpg`; return i.decode().catch(() => {}); });
      await Promise.all(pre);
      set(imgA, job.after, job.afterAlt); set(imgB, job.before, job.beforeAlt);
      note.textContent = job.note;
      range.value = 50; range.dispatchEvent(new Event('input'));
      frame.classList.remove('is-swapping');
    }));
  }

  // ---------- About: Jeff's intro reel plays muted on a loop while it's on screen (its captions are burned in) ----------
  const intro = document.getElementById('intro-video');
  if (intro) {
    if (reduce) intro.controls = true;
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { e.isIntersecting ? intro.play().catch(() => {}) : intro.pause(); }, { threshold: 0.25 }).observe(intro);
    } else intro.autoplay = true;
  }

  // ---------- Reviews: six show (three on phones); the button opens the rest ----------
  const more = document.getElementById('reviews-more');
  if (more) more.addEventListener('click', () => {
    const grid = document.getElementById('review-grid');
    const first = [...grid.children].find((r) => r.hidden || getComputedStyle(r).display === 'none');
    grid.querySelectorAll('.review[hidden]').forEach((r) => r.removeAttribute('hidden'));
    grid.classList.add('is-open');
    more.remove();
    const q = first?.querySelector('blockquote');
    if (q) { q.setAttribute('tabindex', '-1'); q.style.outline = 'none'; q.focus({ preventScroll: true }); }
  });

  // ---------- Service area map: loads when it's about to scroll into view ----------
  // Pin locations are placeholders spread around the towns Jeff serves; swap in each job's real town once he shares them.
  const PINS = [
    ['walkway-curve', 'Curved Paver Walkway', 'King George', 38.262, -77.201],
    ['wall-terrace', 'Terraced Backyard Wall', 'Fredericksburg', 38.318, -77.488],
    ['lit-home', 'Permanent Roofline Lighting', 'Dahlgren', 38.336, -77.040],
    ['deck-patio', 'Under-Deck Paver Patio', 'King George', 38.289, -77.152],
    ['stone-bed-after', 'Stone Bed and Plantings', 'Colonial Beach', 38.249, -76.975],
    ['wall-fence', 'Property-Line Wall', 'Stafford', 38.433, -77.392],
    ['walkway-side', 'Side-Yard Paver Path', 'Fredericksburg', 38.289, -77.447],
    ['fire-pit', 'Fire Pit Court', 'King George', 38.241, -77.226],
    ['lit-colonial', 'Colonial after Dark', 'Fredericksburg', 38.330, -77.502],
    ['walkway-path', 'Backyard Walkway', 'King George', 38.300, -77.110],
    ['sod', 'New Sod Install', 'Dahlgren', 38.318, -77.080],
    ['wall-deck', 'Slope Stabilization', 'Stafford', 38.401, -77.440],
    ['front-bed-after', 'Front Yard Renovation', 'King George', 38.276, -77.170],
    ['entry-after', 'Front Entry, New Steps and Beds', 'Colonial Beach', 38.262, -76.955]
  ];
  const mapEl = document.getElementById('area-map');
  let map = null;
  const towns = [...document.querySelectorAll('[data-town]')];
  towns.forEach((b) => b.addEventListener('click', () => {
    if (!map) return;
    towns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const [lat, lng] = b.dataset.town.split(',').map(Number);
    map.closePopup();
    map.flyTo([lat, lng], 12, { duration: reduce ? 0 : 0.8 });
  }));
  towns.forEach((b) => b.setAttribute('aria-pressed', 'false'));

  if (mapEl) {
    const start = () => loadMap().catch(() => {
      mapEl.querySelector('.area-fallback').textContent = 'The map could not load. Jeff works across King George, Fredericksburg and the surrounding counties.';
    });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '600px 0px' });
      io.observe(mapEl);
    } else start();
  }
  function addCss(href) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
  function addJs(src) {
    return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  }
  async function loadMap() {
    addCss('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
    addCss('https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css');
    await addJs('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');
    await addJs('https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js');
    const L = window.L;
    mapEl.querySelector('.area-fallback')?.remove();
    // One-finger drags scroll the page on phones; the zoom buttons, town chips and pins still work
    map = L.map(mapEl, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false }).setView([38.32, -77.22], 10);
    // Esri's dark gray canvas: free with attribution, no key needed
    const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
    L.tileLayer(esri + 'World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; OpenStreetMap contributors',
      maxZoom: 16
    }).addTo(map);
    L.tileLayer(esri + 'World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }).addTo(map);
    const group = L.markerClusterGroup({
      showCoverageOnHover: false, maxClusterRadius: 48, spiderfyOnMaxZoom: true,
      iconCreateFunction: (c) => L.divIcon({ html: `<span class="cluster">${c.getChildCount()}</span>`, className: '', iconSize: [40, 40] })
    });
    PINS.forEach(([img, title, town, lat, lng]) => {
      const icon = L.divIcon({ html: '<span class="pin"></span>', className: 'pin-wrap', iconSize: [16, 16] });
      const m = L.marker([lat, lng], { icon, title: `${title}, ${town}`, riseOnHover: true });
      const html = `<div class="job-pop"><img src="assets/img/${img}-sm.jpg" alt="${title}" width="240" height="140"><div><b>${title}</b><span>${town}, VA</span></div></div>`;
      m.on('click', () => {
        const ll = m.getLatLng();
        const show = () => L.popup({ offset: [0, -12], maxWidth: 260, autoPanPadding: [24, 24] }).setLatLng(ll).setContent(html).openOn(map);
        if (map.getZoom() < 12) { map.once('moveend', show); map.flyTo(ll, 13, { duration: reduce ? 0 : 0.9 }); }
        else show();
      });
      group.addLayer(m);
    });
    map.addLayer(group);
    map.fitBounds(group.getBounds(), { padding: [48, 48] });
  }
})();
