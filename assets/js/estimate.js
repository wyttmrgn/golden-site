// Estimate request: what, roughly how big, when, then where and who to call.
// No prices are shown. The request goes to the form pipeline through GL.sendLead (main.js).
(function () {
  const TYPES = [
    { id: 'patio', label: 'Patio or Walkway', desc: 'Pavers or stone, with borders and steps', unit: 'sq ft', min: 50, max: 2000, step: 10, def: 400, hint: 'Typical 150 to 800' },
    { id: 'wall', label: 'Retaining Wall', desc: 'Block walls for slopes, beds and terraces', unit: 'linear ft', min: 10, max: 300, step: 5, def: 50, hint: 'Typical 20 to 120' },
    { id: 'drain', label: 'French Drain', desc: 'Move standing water away from the yard and house', unit: 'linear ft', min: 10, max: 500, step: 10, def: 80, hint: 'Typical 40 to 200' },
    { id: 'fence', label: 'Fence', desc: 'Privacy, pets and property lines', unit: 'linear ft', min: 20, max: 1000, step: 10, def: 150, hint: 'Typical 100 to 400' },
    { id: 'light', label: 'Outdoor Lighting', desc: 'Landscape and roofline lighting', unit: 'lights', min: 2, max: 60, step: 1, def: 10, hint: 'Typical 6 to 20' },
    { id: 'sod', label: 'Sod and Beds', desc: 'New sod, beds, stone and plantings', unit: 'sq ft', min: 100, max: 10000, step: 50, def: 1000, hint: 'Typical 500 to 3,000' },
    { id: 'wash', label: 'Power Washing', desc: 'Siding, walks, patios and driveways' },
    { id: 'gutter', label: 'Gutter Cleaning', desc: 'Clear gutters and downspouts' },
    { id: 'other', label: 'Something Else', desc: 'Tell us about it on the last step' }
  ];
  const NAMES = ['Your project', 'Size and timing', 'Address and contact'];
  const KEY = 'gl-estimate-v4';
  const state = { step: 1, picked: new Set(), qty: {}, unsure: false, timeline: '' };   // no timing preselected: it's the customer's call
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      state.picked = new Set((saved.picked || []).filter((id) => TYPES.some((t) => t.id === id)));
      state.qty = saved.qty || {}; state.unsure = !!saved.unsure;
      state.timeline = saved.timeline || state.timeline;
      state.step = state.picked.size ? Math.min(saved.step || 1, 3) : 1;
    }
  } catch (e) { /* storage unavailable: start fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ picked: [...state.picked], qty: state.qty, unsure: state.unsure, timeline: state.timeline, step: state.step })); } catch (e) {} };
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => n.toLocaleString('en-US');
  const qty = (t) => state.qty[t.id] ?? t.def;
  const chosen = () => TYPES.filter((t) => state.picked.has(t.id));
  const sized = () => chosen().filter((t) => t.unit);
  const sizeText = (t) => (!t.unit ? '' : state.unsure ? 'size not sure' : `about ${fmt(qty(t))} ${t.unit}`);
  const tick = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';

  // Step 1
  $('types').innerHTML = TYPES.map((t) => `
    <button class="option" type="button" data-id="${t.id}" aria-pressed="${state.picked.has(t.id)}">
      <span class="row"><b>${t.label}</b><span class="tick">${tick}</span></span>
      <small>${t.desc}</small>
    </button>`).join('');
  $('types').addEventListener('click', (e) => {
    const b = e.target.closest('.option'); if (!b) return;
    const id = b.dataset.id;
    state.picked.has(id) ? state.picked.delete(id) : state.picked.add(id);
    b.setAttribute('aria-pressed', String(state.picked.has(id)));
    render();
  });

  // Step 2
  function buildSizes() {
    $('sizes').innerHTML = sized().map((t) => `
      <div class="size-card">
        <div class="row"><b class="h3" style="font-size: 20px;">${t.label}</b><output id="out-${t.id}" for="rng-${t.id}">${fmt(qty(t))} ${t.unit}</output></div>
        <input id="rng-${t.id}" type="range" min="${t.min}" max="${t.max}" step="${t.step}" value="${qty(t)}" data-id="${t.id}" aria-label="${t.label} size in ${t.unit}">
        <div class="scale"><span>${fmt(t.min)}</span><span>${t.hint}</span><span>${fmt(t.max)}+</span></div>
      </div>`).join('');
    $('sizes').querySelectorAll('input[type="range"]').forEach(fill);
    $('unsure-row').hidden = sized().length === 0;
    applyUnsure();
  }
  function applyUnsure() {
    $('unsure').checked = state.unsure;
    $('sizes').classList.toggle('is-off', state.unsure);
    $('sizes').querySelectorAll('input[type="range"]').forEach((r) => { r.disabled = state.unsure; });
  }
  $('unsure').addEventListener('change', (e) => { state.unsure = e.target.checked; applyUnsure(); renderSummary(); save(); });
  $('sizes').addEventListener('input', (e) => {
    const id = e.target.dataset.id; if (!id) return;
    const t = TYPES.find((x) => x.id === id);
    state.qty[id] = Number(e.target.value);
    fill(e.target);
    $('out-' + id).textContent = `${fmt(state.qty[id])} ${t.unit}`;
    renderSummary(); save();
  });
  function fill(r) { r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); }
  $('timelines').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('timelines').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    state.timeline = b.textContent.trim(); save();
  });
  $('timelines').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent.trim() === state.timeline)));
  if (state.step >= 2) buildSizes();

  // Navigation
  $('next').addEventListener('click', () => { if (state.step === 1) buildSizes(); state.step++; render(true); });
  $('back').addEventListener('click', () => { state.step--; render(true); });

  // Step 3: send the request
  $('contact').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (!GL.validate(f)) return;
    const sent = await GL.sendLead(f, {
      form_type: 'estimate',
      subject: 'New estimate request from the Golden Landscaping site',
      name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(),
      address: f.address.value.trim(),
      projects: chosen().map((t) => t.label + (t.unit ? ` (${sizeText(t)})` : '')).join(', '),
      timeline: state.timeline || 'Not Picked',
      notes: f.notes.value.trim()
    }, $('reveal'));
    if (!sent) return;
    $('done-name').textContent = f.name.value.trim().split(' ')[0];
    $('done-phone').textContent = f.phone.value.trim();
    state.step = 4; render(true);
    try { localStorage.removeItem(KEY); } catch (err) {}
  });

  function renderSummary() {
    const list = chosen();
    $('summary').innerHTML = list.length
      ? list.map((t) => `<div class="summary-row"><span>${t.label}</span><span>${state.step >= 2 ? sizeText(t) : ''}</span></div>`).join('')
        + (state.step >= 2 && state.timeline ? `<div class="summary-row"><span>Timing</span><span>${state.timeline}</span></div>` : '')
      : '<span class="muted" style="font-size: 14px;">Pick one or more projects to begin.</span>';
  }

  function render(moved) {
    const s = state.step;
    document.querySelectorAll('[data-step]').forEach((el) => { el.hidden = Number(el.dataset.step) !== s; });
    $('step-label').hidden = s === 4;
    if (s < 4) $('step-label').textContent = `${s} of 3`;
    $('back').hidden = s === 1 || s === 4;
    $('next').hidden = s >= 3;
    $('next').textContent = s === 1 ? 'Continue' : 'Continue to Your Details';
    $('next').disabled = s === 1 && state.picked.size === 0;
    $('reveal').hidden = s !== 3;
    $('est-nav').hidden = s === 4;
    renderSummary();
    if (s < 4) save();
    if (moved) {
      GL.enter(document.querySelector(`[data-step="${s}"]`));
      window.scrollTo({ top: 0, behavior: GL.reduceMotion ? 'auto' : 'smooth' });
      const h = document.querySelector(`[data-step="${s}"] h1`); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
  }
  render();
})();
