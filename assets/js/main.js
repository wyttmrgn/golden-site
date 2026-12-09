// Golden Landscaping: shared behaviour for every page.
(function () {
  document.documentElement.classList.remove('no-js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile menu
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    // instant: true for keyboard closes, which never animate
    const setOpen = (open, instant) => {
      menu.classList.toggle('no-anim', Boolean(instant));
      menu.classList.toggle('is-open', open);
      menu.inert = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      toggle.querySelector('.i-open').classList.toggle('swap-off', open);
      toggle.querySelector('.i-close').classList.toggle('swap-off', !open);
    };
    toggle.addEventListener('click', (e) => setOpen(!menu.classList.contains('is-open'), e.detail === 0));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false, true); toggle.focus(); } });
  }

  // Hero video: smaller file on phones, and none at all for people who ask for less motion (they get the still)
  const video = document.querySelector('.hero video');
  const saveData = navigator.connection && navigator.connection.saveData;   // data-saver phones keep the still poster
  if (video && !reduceMotion && !saveData) {
    const src = window.matchMedia('(max-width: 900px)').matches ? video.dataset.srcSmall : video.dataset.src;
    if (src) { video.src = src; video.play().catch(() => {}); }
  }

  // Before/after sliders
  document.querySelectorAll('[data-compare]').forEach(initCompare);
  function initCompare(frame) {
    const range = frame.querySelector('.compare-range');
    if (!range) return;
    // The seam moves with transform (--x in px). A click glides to the spot; a drag follows the finger 1:1;
    // arrow keys jump instantly.
    const set = (v) => {
      frame.style.setProperty('--pos', v + '%');
      frame.style.setProperty('--x', (frame.clientWidth * v) / 100 + 'px');
    };
    set(range.value);
    range.addEventListener('input', () => set(range.value));
    range.addEventListener('pointerdown', () => frame.classList.add('is-jump'));
    range.addEventListener('pointermove', (e) => { if (e.buttons) frame.classList.remove('is-jump'); });
    range.addEventListener('keydown', () => frame.classList.remove('is-jump'));
    if ('ResizeObserver' in window) new ResizeObserver(() => set(range.value)).observe(frame);
  }

  // Replays a short entrance on an element that just appeared (a step, a result, a confirmation)
  function enter(el, cls) {
    if (!el) return;
    cls = cls || 'enter';
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }
  // Form errors in our own words, under the field, instead of the browser's bubble.
  // Typed values stay; the first problem gets focus; each message clears as people fix it.
  const MESSAGES = {
    name: { missing: 'Add your name so we know who to ask for.' },
    phone: { missing: 'Add a phone number so we can call you.', bad: 'That number looks short. Use all 10 digits.' },
    email: { missing: 'Add your email so we can reply.', bad: 'Check the email: it needs an @ and a domain, like name@gmail.com.' },
    address: { missing: 'Add the property address so we can plan the visit.' },
    project_type: { missing: 'Pick the kind of project, or Something Else.' }
  };
  function problem(inp) {
    const v = inp.value.trim(), m = MESSAGES[inp.name] || { missing: 'Fill this in to continue.' };
    if (!v) return inp.required ? m.missing : '';
    if (inp.type === 'tel' && v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) return m.bad;
    if (inp.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return m.bad;
    if (inp.pattern && !new RegExp('^(?:' + inp.pattern + ')$').test(v)) return m.bad || m.missing;
    return '';
  }
  function showProblem(inp, msg) {
    const label = inp.closest('label') || inp.parentElement;
    let err = label.querySelector('.field-error');
    if (!msg) { if (err) err.remove(); inp.removeAttribute('aria-invalid'); inp.removeAttribute('aria-describedby'); return; }
    if (!err) {
      err = document.createElement('span'); err.className = 'field-error';
      err.id = 'err-' + Math.random().toString(36).slice(2, 8);
      label.appendChild(err);
    }
    err.textContent = msg;
    inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', err.id);
  }
  function validate(form) {
    let first = null;
    form.querySelectorAll('input.input, select.input, textarea.input').forEach((inp) => {
      if (inp.closest('[hidden]')) return;
      if (inp.type === 'tel') formatPhone(inp);   // pressing Enter skips blur, so tidy the number here too
      const msg = problem(inp); showProblem(inp, msg);
      if (msg && !first) first = inp;
    });
    if (first) first.focus();
    return !first;
  }
  document.querySelectorAll('form').forEach((f) => {
    f.noValidate = true;
    // Re-check a field once it has shown an error, so the message goes as soon as it's fixed
    f.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid')) showProblem(e.target, problem(e.target)); });
  });

  // Leads go to the Morgan Web Co form pipeline (handleFormIntake in the morgan-web-co Worker).
  // The Turnstile token is sent whole: it runs past 500 characters and a cut token fails.
  const FORMS_URL = 'https://dashboard.morganwebco.com/api/forms';
  // LIVE (since 7 Dec 2026): leads go to the dashboard (D1 site row "goldenlandscapingva.com" since launch,
  // 9 Dec 2026; the pipeline matches the page's hostname, www stripped). LIVE = false is demo mode: nothing is sent, Turnstile never
  // loads, and each request is kept on this device for the CRM mockup (crm.html).
  const LIVE = true;
  const DEMO_KEY = 'gl-demo-leads';
  if (LIVE && document.querySelector('.cf-turnstile')) {
    const ts = document.createElement('script');
    ts.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; ts.async = true; ts.defer = true;
    document.head.appendChild(ts);
  }
  const PHONE = '(571) 591-9283', TEL = 'tel:+15715919283';
  async function turnstileToken(form) {
    const field = () => form.querySelector('[name="cf-turnstile-response"]');
    for (let i = 0; i < 40 && !(field() && field().value); i++) await new Promise((r) => setTimeout(r, 250));
    return field() ? field().value : '';
  }
  function setStatus(form, msg) {
    let box = form.querySelector('.form-status');
    if (!msg) { if (box) box.hidden = true; return; }
    if (!box) { box = document.createElement('p'); box.className = 'form-status'; box.setAttribute('role', 'alert'); form.appendChild(box); }
    box.innerHTML = msg; box.hidden = false;
  }
  async function sendLead(form, fields, button) {
    setStatus(form, '');
    const label = button ? button.textContent : '';
    let slow;
    if (button) { button.disabled = true; slow = setTimeout(() => { button.textContent = 'Sending…'; }, 300); }
    try {
      if (!LIVE) {
        await new Promise((r) => setTimeout(r, 700));
        try {
          const saved = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]');
          saved.push(Object.assign({}, fields, { submitted_at: new Date().toISOString() }));
          localStorage.setItem(DEMO_KEY, JSON.stringify(saved.slice(-20)));
        } catch (e) { /* storage off: the demo still shows success */ }
        return true;
      }
      const token = await turnstileToken(form);
      const res = await fetch(FORMS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.assign({}, fields, {
          botcheck: (form.querySelector('[name="botcheck"]') || {}).value || '',
          'cf-turnstile-response': token
        }))
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw new Error('rejected');
      return true;
    } catch (err) {
      setStatus(form, `Sorry, that didn't go through. Please try again, or call us at <a href="${TEL}">${PHONE}</a>.`);
      return false;
    } finally {
      clearTimeout(slow);
      if (button) { button.disabled = false; button.textContent = label; }
      const w = form.querySelector('.cf-turnstile');
      if (w && window.turnstile) { try { window.turnstile.reset(w); } catch (e) {} }   // a token works once
    }
  }

  window.GL = Object.assign(window.GL || {}, { initCompare, enter, reduceMotion, validate, sendLead });

  // Gallery filters
  const filters = document.querySelectorAll('.filter[data-filter]');
  const shots = document.querySelectorAll('.shot[data-cat]');
  filters.forEach((btn) => btn.addEventListener('click', () => {
    const cat = btn.dataset.filter;
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    let i = 0;
    shots.forEach((s) => {
      s.hidden = !(cat === 'all' || s.dataset.cat === cat);
      if (!s.hidden) { s.style.animationDelay = Math.min(i++, 5) * 40 + 'ms'; enter(s, 'fade-enter'); }
    });
    trim();
  }));

  // On phones the gallery shows six photos, then the rest on request (the button hides itself on desktop)
  const gallery = document.getElementById('gallery'), more = document.getElementById('gallery-more');
  const SHOW = 6;
  function trim() {
    if (!gallery || !more) return;
    const vis = [...shots].filter((s) => !s.hidden);
    vis.forEach((s, i) => s.classList.toggle('is-extra', i >= SHOW));
    const collapsed = gallery.classList.contains('is-collapsed');
    more.hidden = !collapsed || vis.length <= SHOW;
    more.textContent = `Show All ${vis.length} Photos`;
  }
  if (more) more.addEventListener('click', () => {
    gallery.classList.remove('is-collapsed'); more.hidden = true;
    const extra = [...shots].filter((s) => !s.hidden && s.classList.contains('is-extra'));
    extra.forEach((s, i) => { s.style.animationDelay = Math.min(i, 5) * 40 + 'ms'; enter(s, 'fade-enter'); });
    if (extra[0]) extra[0].querySelector('.shot-open')?.focus({ preventScroll: true });
  });
  trim();

  // Gallery viewer: any photo opens full size; arrows move through what the filter shows
  const viewer = document.getElementById('viewer');
  if (viewer && shots.length) {
    const vImg = document.getElementById('viewer-img'), vCap = document.getElementById('viewer-cap');
    let at = 0, lastFocus = null;
    const visible = () => [...shots].filter((s) => !s.hidden);
    const show = (i) => {
      const list = visible(); at = (i + list.length) % list.length;
      const img = list[at].querySelector('img');
      vImg.src = img.dataset.full || img.src; vImg.alt = img.alt;
      vCap.textContent = list[at].querySelector('figcaption').textContent;
    };
    shots.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'shot-open';
      b.setAttribute('aria-label', 'View larger: ' + s.querySelector('figcaption').textContent);
      b.addEventListener('click', () => { lastFocus = b; show(visible().indexOf(s)); viewer.showModal(); });
      s.appendChild(b);
    });
    viewer.addEventListener('click', (e) => {
      const act = e.target.closest('[data-viewer]');
      if (act) { const a = act.dataset.viewer; if (a === 'close') viewer.close(); else show(at + (a === 'next' ? 1 : -1)); return; }
      if (e.target === viewer) viewer.close();   // a click on the backdrop closes it
    });
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(at + 1);
      if (e.key === 'ArrowLeft') show(at - 1);
    });
    viewer.addEventListener('close', () => { if (lastFocus) lastFocus.focus(); });
    // Swipe left or right on a phone to move through the photos
    let x0 = null, y0 = 0;
    viewer.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    viewer.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // Cross-section: layers set down bottom-up (soil, base, sand, pavers) the first time it's seen
  const xsec = document.querySelector('[data-xsec]');
  if (xsec && !reduceMotion && 'IntersectionObserver' in window) {
    xsec.classList.add('pre');
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { xsec.classList.remove('pre'); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(xsec);
  }

  // Mobile action bar: appears once the hero scrolls away
  const bar = document.querySelector('.action-bar');
  const hero = document.querySelector('.hero');
  if (bar) {
    if (hero && 'IntersectionObserver' in window) {
      bar.inert = true;
      new IntersectionObserver(([en]) => { bar.classList.toggle('is-visible', !en.isIntersecting); bar.inert = en.isIntersecting; }, { threshold: 0.15 }).observe(hero);
    } else {
      bar.classList.add('is-visible');
    }
  }

  // Estimate request: one regular form. It goes to the Morgan Web Co pipeline, which emails Jeff and logs
  // the lead in his CRM. The keys match the CRM's contractor fields (project_type, address) and message.
  const cForm = document.getElementById('consult-form');
  if (cForm) {
    const send = document.getElementById('cform-next');
    cForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validate(cForm)) return;
      const v = (n) => cForm[n].value.trim();
      const sent = await sendLead(cForm, {
        form_type: 'estimate',
        subject: `New estimate request: ${v('project_type')}`,
        name: v('name'), phone: v('phone'), email: v('email'),
        address: v('address'), project_type: v('project_type'), message: v('message')
      }, send);
      if (!sent) return;
      document.getElementById('consult-phone').textContent = cForm.phone.value;
      cForm.hidden = true;
      const done = document.getElementById('consult-done');
      done.hidden = false; enter(done); done.focus({ preventScroll: true });
      // The form was taller than the thank-you, so on a phone the page is left below it: bring it into view.
      const top = done.getBoundingClientRect().top;
      const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
      if (top < headerH || top > window.innerHeight * 0.6) {
        done.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  }


  // Phone numbers: accept any format, show one clean format back on blur (US numbers)
  function formatPhone(inp) {
    const d = inp.value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    if (d.length === 10) inp.value = `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
    else inp.value = inp.value.trim();
  }
  document.querySelectorAll('input[type="tel"]').forEach((inp) => inp.addEventListener('blur', () => formatPhone(inp)));
  document.querySelectorAll('input[type="email"], input[name="zip"], input[name="name"]').forEach((inp) => inp.addEventListener('blur', () => { inp.value = inp.value.trim(); }));

  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
