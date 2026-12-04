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
    address: { missing: 'Add the property address so we can plan the visit.' }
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
    form.querySelectorAll('input.input').forEach((inp) => {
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
  // LIVE = false while this is a mockup: nothing is sent and Turnstile never loads. Each request is
  // kept on this device instead, so it shows up in the CRM mockup (crm.html). To go live, set LIVE
  // to true, add the site to the D1 sites table and the hostname to the Turnstile widget.
  const LIVE = false;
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
      setStatus(form, `Sorry, that didn't go through. Please try again, or call Jeff at <a href="${TEL}">${PHONE}</a>.`);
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

  // Consultation form: one easy question at a time, ending with who to call.
  // Answers carry across steps; Enter moves forward; a single-choice tap moves on by itself.
  const cForm = document.getElementById('consult-form');
  if (cForm) {
    const steps = [...cForm.querySelectorAll('.cstep')], total = steps.length;
    const label = document.getElementById('cform-label');
    const back = document.getElementById('cform-back'), next = document.getElementById('cform-next');
    const projects = document.getElementById('consult-projects'), projErr = document.getElementById('projects-error');
    let step = 1;
    // Answers are saved as people go, so a reload or a later visit picks up at the same question
    const CKEY = 'gl-consult-v1';
    const fields = ['address', 'name', 'phone', 'email'];
    const pressedIn = (id) => [...document.querySelectorAll(`#${id} [aria-pressed="true"]`)].map((b) => b.textContent.trim());
    // Question 2 moves on by itself once a timing is tapped, so its Continue button only shows when coming back to an answer already picked
    const syncNext = () => { next.hidden = step === 2 && !document.querySelector('#consult-timeline [aria-pressed="true"]'); };
    const save = () => {
      const data = { step, projects: pressedIn('consult-projects'), timeline: pressedIn('consult-timeline'), time: pressedIn('consult-time') };
      fields.forEach((f) => { data[f] = cForm[f].value; });
      try { localStorage.setItem(CKEY, JSON.stringify(data)); } catch (e) {}
    };
    const go = (n) => {
      step = n;
      steps.forEach((el, i) => { el.hidden = i + 1 !== n; });
      label.textContent = `Question ${n} of ${total}`;
      back.hidden = n === 1;
      next.textContent = n === total ? 'Send My Request' : 'Continue';
      syncNext();
      save();
      const cur = steps[n - 1]; enter(cur);
      const first = cur.querySelector('input.input');
      (first || cur.querySelector('legend')).focus({ preventScroll: true });
      // On a phone the next question can start above the screen; bring the form's top back into view
      const top = cForm.getBoundingClientRect().top, head = document.querySelector('.site-header');
      const off = head ? head.offsetHeight : 0;
      if (top < off || top > window.innerHeight * 0.6) window.scrollBy({ top: top - off - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    // Multi-select chips (projects), single-select chips (timeline, time to call)
    projects.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      projErr.hidden = true;
    });
    const single = (box, onPick) => box.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      box.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b && on)));
      if (onPick && on) onPick();
    });
    // Picking a timeline answers question 2, so move on after a beat that shows the choice landed
    single(document.getElementById('consult-timeline'), () => setTimeout(() => { if (step === 2) go(3); }, 220));
    document.getElementById('consult-timeline').addEventListener('click', syncNext);
    single(document.getElementById('consult-time'));
    document.querySelectorAll('a[href$="#consult"][data-project]').forEach((a) => a.addEventListener('click', () => {
      const chip = projects.querySelector(`[data-project="${a.dataset.project}"]`);
      if (chip) chip.setAttribute('aria-pressed', 'true');
    }));
    back.addEventListener('click', () => go(step - 1));
    cForm.addEventListener('input', save);
    cForm.addEventListener('click', (e) => { if (e.target.closest('.chip')) setTimeout(save, 0); });
    try {
      const saved = JSON.parse(localStorage.getItem(CKEY) || 'null');
      if (saved) {
        [['consult-projects', saved.projects], ['consult-timeline', saved.timeline], ['consult-time', saved.time]].forEach(([id, list]) => {
          document.querySelectorAll(`#${id} .chip`).forEach((c) => c.setAttribute('aria-pressed', String((list || []).includes(c.textContent.trim()))));
        });
        fields.forEach((f) => { if (saved[f]) cForm[f].value = saved[f]; });
        if (saved.step > 1 && saved.step <= total) {   // reopen at the same question, without stealing focus or scrolling
          step = saved.step;
          steps.forEach((el, i) => { el.hidden = i + 1 !== step; });
          label.textContent = `Question ${step} of ${total}`;
          back.hidden = false;
          next.textContent = step === total ? 'Send My Request' : 'Continue';
          syncNext();
        }
      }
    } catch (e) {}
    const picked = (sel) => [...document.querySelectorAll(sel + ' [aria-pressed="true"]')].map((b) => b.textContent.trim()).join(', ');
    cForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (step === 1 && !projects.querySelector('[aria-pressed="true"]')) { projErr.hidden = false; return; }
      if (!validate(cForm)) return;   // checks only the fields on the visible step
      if (step < total) { go(step + 1); return; }
      const t = document.querySelector('#consult-time [aria-pressed="true"]');
      const sent = await sendLead(cForm, {
        form_type: 'consultation',
        subject: 'New walk-through request from the Golden Landscaping site',
        name: cForm.name.value.trim(), phone: cForm.phone.value.trim(), email: cForm.email.value.trim(),
        address: cForm.address.value.trim(), projects: picked('#consult-projects'),
        timeline: picked('#consult-timeline'), best_time_to_call: picked('#consult-time')
      }, next);
      if (!sent) return;
      try { localStorage.removeItem(CKEY); } catch (err) {}
      document.getElementById('consult-when').textContent = t ? `in the ${t.textContent.toLowerCase()} ` : '';
      document.getElementById('consult-phone').textContent = cForm.phone.value;
      cForm.hidden = true;
      const done = document.getElementById('consult-done');
      done.hidden = false; enter(done); done.focus({ preventScroll: true });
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
