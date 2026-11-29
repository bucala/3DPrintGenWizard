import { PRINTERS, MATERIALS, MAINTENANCE, RESOURCES, getMaterial, getCalibrationRanges, WIKI_BASE } from './kb.js';
import { validateSetup, preflightChecklist, flowRateExact, flowRateVisual, maxVolumetricSpeed, volumetricFlow, checkCalibrationResult, SETUPS, dbCompatibility } from './engine.js';
import { t, setLang, getLang, num, issueText } from './i18n.js';
import { GUIDES } from './guides.js';
import { GLOSSARY, GLOSSARY_CATEGORIES } from './glossary.js';
import { VERSION, REPO_URL } from './version.js';

// ---------- Pomocné funkcie ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const parseNum = (v) => (v === '' || v == null ? NaN : Number(String(v).replace(',', '.')));
const icon = (name, cls = '') => `<span class="ms ${cls}" aria-hidden="true">${name}</span>`;
const L = (o) => (o ? o[getLang()] ?? o.sk : '');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* bez úložiska */ } },
  json(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
};

const ROUTES = [
  { id: 'home', icon: 'print', label: 'navHome' },
  { id: 'wizard', icon: 'fact_check', label: 'navWizard' },
  { id: 'guides', icon: 'menu_book', label: 'navGuides' },
  { id: 'materials', icon: 'inventory_2', label: 'navMaterials' },
  { id: 'calibration', icon: 'tune', label: 'navCalibration' },
  { id: 'glossary', icon: 'local_library', label: 'navGlossary' },
  { id: 'maintenance', icon: 'build', label: 'navMaintenance' },
  { id: 'resources', icon: 'link', label: 'navResources' },
];

const state = {
  setupKey: SETUPS[store.get('setup')] ? store.get('setup') : 'h2s-ams',
  wizard: null, // posledné hodnoty formulára validácie
  prefillNote: '',
};
const setup = () => SETUPS[state.setupKey];
const printer = () => PRINTERS[setup().printerId];
const setupLabel = (k) => t('setup_' + k.replace(/-/g, '_'));

function snackbar(msg) {
  const el = $('#snackbar');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(snackbar.timer);
  snackbar.timer = setTimeout(() => el.classList.remove('show'), 3200);
}

// ---------- Domov: výber tlačiarne ----------
function viewHome(root) {
  const s = setup();
  const p = printer();
  const chips = [
    [icon('deployed_code'), `${p.buildVolumeMm.join(' × ')} mm`],
    [icon('device_thermostat'), `${p.maxNozzleTempC} °C / ${p.maxBedTempC} °C`],
    [icon('speed'), `${p.maxSpeedMmS} mm/s`],
    [icon('water_drop'), `${p.maxFlowMm3S} mm³/s`],
    [icon('wifi'), p.wifiBands.join(' + ')],
  ];
  if (p.activeChamberHeatingC) chips.push([icon('heat'), `${t('chamber')} ${p.activeChamberHeatingC} °C`]);
  if (s.useAms) chips.push([icon('inventory'), 'AMS 2 Pro']);

  root.innerHTML = `
  <section class="hero">
    <div class="hero-stage"><img src="${s.img}" alt="${esc(setupLabel(s.key))}" class="hero-img"></div>
    <div class="hero-body">
      <span class="label-large accent">${esc(t('selected'))}</span>
      <h1 class="display">Bambu Lab ${esc(setupLabel(s.key))}</h1>
      <p class="body-large muted">${esc(t('setupDesc_' + s.key.replace(/-/g, '_')))} · ${p.models.join(' / ')}</p>
      <div class="chip-row">${chips.map(([i, v]) => `<span class="chip assist">${i}${esc(v)}</span>`).join('')}</div>
      <h2 class="title-medium">${esc(t('quickActions'))}</h2>
      <div class="actions">
        <a class="btn filled" href="#wizard">${icon('fact_check')}${esc(t('actValidate'))}</a>
        <a class="btn tonal" href="#guides">${icon('menu_book')}${esc(t('actGuide'))}</a>
        <a class="btn tonal" href="#materials">${icon('inventory_2')}${esc(t('actMaterials'))}</a>
        <a class="btn outlined" href="#calibration">${icon('tune')}${esc(t('actCalibrate'))}</a>
      </div>
    </div>
  </section>
  <h2 class="headline">${esc(t('pickPrinter'))}</h2>
  <p class="muted">${esc(t('pickPrinterHint'))}</p>
  <div class="printer-grid" role="radiogroup" aria-label="${esc(t('pickPrinter'))}">
    ${Object.values(SETUPS).map((x) => `
      <button class="printer-card ${x.key === s.key ? 'selected' : ''}" role="radio" aria-checked="${x.key === s.key}" data-setup="${x.key}">
        <span class="printer-stage"><img src="${x.img}" alt="" loading="lazy"></span>
        <span class="printer-name">${esc(setupLabel(x.key))}</span>
        <span class="printer-desc">${esc(t('setupDesc_' + x.key.replace(/-/g, '_')))}</span>
        ${x.key === s.key ? `<span class="check">${icon('check_circle', 'fill')}</span>` : ''}
      </button>`).join('')}
  </div>`;

  $$('[data-setup]', root).forEach((b) => b.addEventListener('click', () => {
    state.setupKey = b.dataset.setup;
    store.set('setup', state.setupKey);
    state.wizard = null;
    renderShell();
    snackbar(`${t('selected')}: Bambu Lab ${setupLabel(state.setupKey)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
}

// ---------- Validácia ----------
function wizardDefaults() {
  const s = setup();
  const m = getMaterial('PLA');
  return {
    materialId: 'PLA', nozzleDiameterMm: 0.4, nozzleTempC: 220, bedTempC: 55,
    layerHeightMm: 0.2, lineWidthMm: 0.42, speedMmS: 200, useAms: s.useAms,
    sx: '', sy: '', sz: '', spoolWidthMm: '', spoolDiameterMm: '', _m: m.id,
  };
}

function slider(id, label, min, max, step, value, unit) {
  return `<div class="slider-field">
    <div class="slider-head"><label for="${id}">${esc(label)}</label><output id="${id}Out">${num(value, 2)} ${unit}</output></div>
    <input type="range" id="${id}" name="${id}" min="${min}" max="${max}" step="${step}" value="${value}">
  </div>`;
}
function textField(id, label, value = '', attrs = '') {
  return `<label class="text-field"><input id="${id}" name="${id}" type="text" inputmode="decimal" placeholder=" " value="${esc(value)}" ${attrs}><span>${esc(label)}</span></label>`;
}

function viewWizard(root) {
  const s = setup();
  const p = printer();
  const w = state.wizard || (state.wizard = wizardDefaults());
  const matOpts = MATERIALS.map((m) => `<option value="${m.id}" ${m.id === w.materialId ? 'selected' : ''}>${esc(m.name)}</option>`).join('');

  root.innerHTML = `
  <div class="page-head">
    <img src="${s.img}" alt="" class="avatar-printer">
    <div><h1 class="headline">${esc(t('navWizard'))} · Bambu Lab ${esc(setupLabel(s.key))}</h1>
    <p class="muted">${esc(t('liveHint'))}</p></div>
  </div>
  ${state.prefillNote ? `<div class="banner">${icon('info')}${esc(state.prefillNote)}</div>` : ''}
  <div class="split">
    <form id="wizard" class="card" autocomplete="off">
      <label class="select-field"><select id="materialId" name="materialId">${matOpts}</select><span>${esc(t('material'))}</span></label>
      <div class="field-label">${esc(t('nozzleDiameter'))}</div>
      <div class="segmented" role="radiogroup">${p.nozzles.map((n) => `<label><input type="radio" name="nozzleDiameterMm" value="${n}" ${n === w.nozzleDiameterMm ? 'checked' : ''}><span>${num(n, 1)}</span></label>`).join('')}</div>
      ${slider('nozzleTempC', t('nozzleTemp'), 170, Math.max(350, p.maxNozzleTempC), 5, w.nozzleTempC, '°C')}
      ${slider('bedTempC', t('bedTemp'), 0, 120, 5, w.bedTempC, '°C')}
      ${slider('layerHeightMm', t('layerHeight'), 0.04, 0.6, 0.02, w.layerHeightMm, 'mm')}
      ${slider('lineWidthMm', t('lineWidth'), 0.2, 1.0, 0.01, w.lineWidthMm, 'mm')}
      ${slider('speedMmS', t('speed'), 20, 1000, 10, w.speedMmS, 'mm/s')}
      <div class="field-label">${esc(t('modelSize'))} <em>(${esc(t('optional'))})</em></div>
      <div class="triple">${textField('sx', 'X', w.sx)}${textField('sy', 'Y', w.sy)}${textField('sz', 'Z', w.sz)}</div>
      <label class="switch"><input type="checkbox" id="useAms" name="useAms" ${w.useAms ? 'checked' : ''}><span class="track"><span class="thumb"></span></span>${esc(t('useAms'))}</label>
      <div class="triple two" id="amsFields" ${w.useAms ? '' : 'hidden'}>${textField('spoolWidthMm', t('spoolWidth'), w.spoolWidthMm)}${textField('spoolDiameterMm', t('spoolDiameter'), w.spoolDiameterMm)}</div>
    </form>
    <div id="wizardOut"></div>
  </div>`;

  const form = $('#wizard', root);
  const read = () => {
    const fd = new FormData(form);
    const v = Object.fromEntries(fd.entries());
    Object.assign(w, {
      materialId: v.materialId, nozzleDiameterMm: Number(v.nozzleDiameterMm), nozzleTempC: Number(v.nozzleTempC), bedTempC: Number(v.bedTempC),
      layerHeightMm: Number(v.layerHeightMm), lineWidthMm: Number(v.lineWidthMm), speedMmS: Number(v.speedMmS),
      sx: v.sx, sy: v.sy, sz: v.sz, useAms: form.useAms.checked, spoolWidthMm: v.spoolWidthMm, spoolDiameterMm: v.spoolDiameterMm,
    });
  };
  const run = () => {
    read();
    for (const id of ['nozzleTempC', 'bedTempC', 'layerHeightMm', 'lineWidthMm', 'speedMmS']) {
      const unit = id.endsWith('C') ? '°C' : id === 'speedMmS' ? 'mm/s' : 'mm';
      $(`#${id}Out`, root).textContent = `${num(w[id], 2)} ${unit}`;
      const el = form[id];
      el.style.setProperty('--pct', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
    }
    $('#amsFields', root).hidden = !w.useAms;
    const input = {
      printerId: s.printerId, variant: s.variant, materialId: w.materialId, useAms: w.useAms,
      nozzleDiameterMm: w.nozzleDiameterMm, nozzleTempC: w.nozzleTempC, bedTempC: w.bedTempC,
      layerHeightMm: w.layerHeightMm, lineWidthMm: w.lineWidthMm, speedMmS: w.speedMmS,
      modelSizeMm: [w.sx, w.sy, w.sz].map(parseNum),
      spoolWidthMm: parseNum(w.spoolWidthMm) || undefined, spoolDiameterMm: parseNum(w.spoolDiameterMm) || undefined,
    };
    $('#wizardOut', root).innerHTML = renderResults(input);
  };
  form.materialId.addEventListener('change', () => {
    const m = getMaterial(form.materialId.value);
    form.nozzleTempC.value = Math.round((m.nozzle[0] + m.nozzle[1]) / 10) * 5;
    form.bedTempC.value = Math.round((m.bed[0] + m.bed[1]) / 10) * 5;
    state.prefillNote = '';
    run();
  });
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  form.addEventListener('submit', (e) => e.preventDefault());
  run();
}

function gauge(value, max, typicalMax) {
  const pct = Math.min(100, (value / max) * 100);
  const cls = value > max ? 'bad' : typicalMax && value > typicalMax ? 'warn' : 'good';
  const mark = typicalMax ? `<span class="gauge-mark" style="left:${Math.min(100, (typicalMax / max) * 100)}%" title="${num(typicalMax, 0)} mm³/s"></span>` : '';
  return `<div class="gauge ${cls}"><div class="gauge-bar" style="width:${pct}%"></div>${mark}</div>
    <div class="gauge-legend"><strong>${num(value, 2)} mm³/s</strong><span>${esc(t('ofMax'))} ${max} mm³/s</span></div>`;
}

function renderResults(input) {
  const p = PRINTERS[input.printerId];
  const issues = validateSetup(input);
  const order = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.level] - order[b.level]);
  const ico = { error: 'error', warning: 'warning', info: 'lightbulb' };
  const list = issues.length
    ? `<ul class="issues">${issues.map((i) => `<li class="issue ${i.level}">${icon(ico[i.level])}<div><strong>${esc(t('level_' + i.level))}</strong><span>${esc(issueText(i))}</span></div></li>`).join('')}</ul>`
    : `<p class="issue ok">${icon('check_circle')}<span>${esc(t('allGood'))}</span></p>`;
  const counts = ['error', 'warning', 'info'].map((l) => issues.filter((i) => i.level === l).length);

  const r = getCalibrationRanges(input.materialId);
  const flow = input.layerHeightMm && input.speedMmS ? volumetricFlow(input.layerHeightMm, input.lineWidthMm || input.nozzleDiameterMm, input.speedMmS) : 0;
  const pf = preflightChecklist(input);
  const rng = (a, d) => `${num(a[0], d)} – ${num(a[1], d)}`;
  const cal = r
    ? `<table><thead><tr><th></th><th>${esc(t('testRange'))}</th><th>${esc(t('typical'))}</th></tr></thead><tbody>
        <tr><th>${esc(t('paLabel'))}</th><td>${rng(r.pa.test, 3)}</td><td>${rng(r.pa.typical, 3)}</td></tr>
        <tr><th>${esc(t('mvsLabel'))}</th><td>${rng(r.mvs.test, 0)} mm³/s</td><td>${rng(r.mvs.typical, 0)} mm³/s</td></tr>
      </tbody></table><p class="note">${esc(t('calRangesNote'))}</p>`
    : `<p class="note">${esc(t('noCalData'))}</p>`;

  return `
    <section class="card">
      <div class="card-head"><h2 class="title-large">${esc(t('results'))}</h2>
        <div class="badges"><span class="badge error">${counts[0]}</span><span class="badge warning">${counts[1]}</span><span class="badge info">${counts[2]}</span></div></div>
      ${list}
    </section>
    <section class="card"><h2 class="title-medium">${icon('water_drop')} ${esc(t('flowGauge'))}</h2>${gauge(flow, p.maxFlowMm3S, r?.mvs.typical[1])}</section>
    <section class="card"><h2 class="title-medium">${icon('checklist')} ${esc(t('preflight'))}</h2>
      <ul class="checklist">${pf.map((id) => `<li><label><input type="checkbox"><span>${esc(t('pf_' + id))}</span></label></li>`).join('')}</ul></section>
    <section class="card"><h2 class="title-medium">${icon('tune')} ${esc(t('calRanges'))}</h2>${cal}</section>`;
}

// ---------- Návody ----------
function viewGuides(root) {
  const s = setup();
  const g = GUIDES[s.guide];
  const steps = g.steps.filter((x) => !x.only || x.only === s.variant);
  const key = `guide:${s.guide}:${s.variant}`;
  const done = new Set(store.json(key + ':done', []));
  let idx = Math.min(Number(store.get(key + ':idx', 0)) || 0, steps.length - 1);

  root.innerHTML = `
  <div class="page-head">
    <img src="${s.img}" alt="" class="avatar-printer">
    <div><h1 class="headline">${esc(L(g.title))}</h1>
    <p class="muted">${esc(g.source)} · <a href="${g.video}" target="_blank" rel="noopener">${icon('play_circle')} ${esc(t('watchVideo'))}</a></p></div>
  </div>
  <div class="card guide">
    <div class="guide-progress"><div class="linear"><div id="gBar"></div></div><span id="gCount" class="label-medium"></span></div>
    <div class="guide-body">
      <figure class="guide-figure"><img id="gImg" alt=""></figure>
      <div class="guide-text">
        <span id="gStep" class="label-large accent"></span>
        <h2 id="gTitle" class="title-large"></h2>
        <div id="gWarn"></div>
        <ol id="gList" class="steps"></ol>
        <label class="switch"><input type="checkbox" id="gDone"><span class="track"><span class="thumb"></span></span>${esc(t('markDone'))}</label>
        <div class="guide-nav">
          <button class="btn outlined" id="gPrev">${icon('arrow_back')}${esc(t('prev'))}</button>
          <button class="btn filled" id="gNext">${esc(t('next'))}${icon('arrow_forward')}</button>
        </div>
      </div>
    </div>
    <div class="thumbs" id="gThumbs">${steps.map((x, i) => `<button data-i="${i}" title="${esc(L(x.title))}"><img src="${x.img}" alt="" loading="lazy"><span>${i + 1}</span></button>`).join('')}</div>
    <p class="note">${esc(t('guideSource'))} <button class="btn text small" id="gReset">${icon('restart_alt')}${esc(t('resetProgress'))}</button></p>
  </div>`;

  const show = () => {
    const st = steps[idx];
    $('#gImg', root).src = st.img;
    $('#gImg', root).alt = L(st.title);
    $('#gStep', root).textContent = t('stepOf', { n: idx + 1, total: steps.length }) + (st.only ? ` · ${t('laserOnly')}` : '');
    $('#gTitle', root).textContent = L(st.title);
    $('#gWarn', root).innerHTML = st.warn ? `<div class="banner warn">${icon('warning')}${esc(L(st.warn))}</div>` : '';
    $('#gList', root).innerHTML = (st[getLang()] || st.sk).map((x) => `<li>${esc(x)}</li>`).join('');
    $('#gDone', root).checked = done.has(idx);
    $('#gPrev', root).disabled = idx === 0;
    $('#gNext', root).innerHTML = idx === steps.length - 1 ? `${icon('done_all')}${esc(t('done'))}` : `${esc(t('next'))}${icon('arrow_forward')}`;
    $('#gBar', root).style.width = `${(done.size / steps.length) * 100}%`;
    $('#gCount', root).textContent = `${t('progress')}: ${done.size}/${steps.length}`;
    $$('#gThumbs button', root).forEach((b, i) => { b.classList.toggle('active', i === idx); b.classList.toggle('done', done.has(i)); });
    $('#gThumbs .active', root)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    store.set(key + ':idx', idx);
  };
  const save = () => store.set(key + ':done', JSON.stringify([...done]));
  const go = (i) => { idx = Math.max(0, Math.min(steps.length - 1, i)); show(); };
  $('#gPrev', root).onclick = () => go(idx - 1);
  $('#gNext', root).onclick = () => { done.add(idx); save(); if (idx < steps.length - 1) go(idx + 1); else show(); };
  $('#gDone', root).onchange = (e) => { e.target.checked ? done.add(idx) : done.delete(idx); save(); show(); };
  $('#gThumbs', root).onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) go(Number(b.dataset.i)); };
  $('#gReset', root).onclick = () => { done.clear(); save(); go(0); };
  root.onkeydown = (e) => { if (e.key === 'ArrowRight') go(idx + 1); if (e.key === 'ArrowLeft') go(idx - 1); };
  show();
}

// ---------- Materiály (OpenPrintTag) ----------
let DB = null;
async function loadDb() {
  if (DB) return DB;
  const res = await fetch('data/openprinttag.json');
  if (!res.ok) throw new Error(res.status);
  const raw = await res.json();
  const F = raw.fields;
  const ix = Object.fromEntries(F.map((f, i) => [f, i]));
  DB = {
    meta: raw,
    brands: raw.brands,
    items: raw.materials.map((r) => {
      const brand = raw.brands[r[ix.b]];
      return {
        brand: brand.n, brandSlug: brand.s, slug: r[ix.slug], name: r[ix.name], type: r[ix.type] || '?', color: r[ix.color],
        tags: (r[ix.tags] || []).map((i) => raw.tags[i]),
        tMin: r[ix.tMin], tMax: r[ix.tMax], bMin: r[ix.bMin], bMax: r[ix.bMax], cMin: r[ix.cMin], cMax: r[ix.cMax],
        dryT: r[ix.dryT], dryH: r[ix.dryH], shoreA: r[ix.shoreA], shoreD: r[ix.shoreD], density: r[ix.density],
        diam: r[ix.diam], url: r[ix.url], photo: r[ix.photo],
        search: `${brand.n} ${r[ix.name]} ${r[ix.type]}`.toLowerCase(),
      };
    }),
  };
  DB.types = [...new Set(DB.items.map((m) => m.type))].sort();
  return DB;
}

const range = (a, b, u) => (a || b ? `${a ?? '?'}${b && b !== a ? `–${b}` : ''} ${u}` : '—');

function viewMaterials(root) {
  const f = store.json('dbFilter', { q: '', brand: '', type: '', compat: false, ams: false });
  root.innerHTML = `
  <div class="page-head"><img src="${setup().img}" alt="" class="avatar-printer">
    <div><h1 class="headline">${esc(t('dbTitle'))}</h1><p class="muted">${esc(t('dbIntro'))}</p></div></div>
  <div class="card filters">
    <label class="text-field search">${icon('search')}<input id="q" type="search" placeholder=" " value="${esc(f.q)}"><span>${esc(t('searchMaterials'))}</span></label>
    <label class="select-field"><select id="fBrand"><option value="">${esc(t('allBrands'))}</option></select><span>${esc(t('brand'))}</span></label>
    <label class="select-field"><select id="fType"><option value="">${esc(t('allTypes'))}</option></select><span>${esc(t('type'))}</span></label>
    <div class="chip-row">
      <label class="chip filter"><input type="checkbox" id="fCompat" ${f.compat ? 'checked' : ''}>${icon('check')}${esc(t('onlyCompatible'))} · ${esc(setupLabel(state.setupKey))}</label>
      <label class="chip filter"><input type="checkbox" id="fAms" ${f.ams ? 'checked' : ''}>${icon('check')}${esc(t('onlyAmsOk'))}</label>
    </div>
  </div>
  <p id="dbMeta" class="muted">${esc(t('dbLoading'))}</p>
  <div id="dbList" class="mat-grid"></div>
  <div class="center"><button class="btn tonal" id="dbMore" hidden>${esc(t('showMore'))}</button></div>
  <section class="card">
    <h2 class="title-medium">${icon('travel_explore')} ${esc(t('otherDbs'))}</h2>
    <ul class="link-list">
      <li><a href="https://openprinttag.org" target="_blank" rel="noopener">openprinttag.org</a> – ${esc(t('db_openprinttag'))} (<a href="https://database.openprinttag.org" target="_blank" rel="noopener">database.openprinttag.org</a>)</li>
      <li><a href="https://filamentdb.app/#explorer" target="_blank" rel="noopener">filamentdb.app</a> – ${esc(t('db_filamentdb'))}</li>
      <li><a href="https://filamentcheatsheet.com/database/" target="_blank" rel="noopener">filamentcheatsheet.com</a> – ${esc(t('db_cheatsheet'))}</li>
      <li><a href="https://3dfilamentprofiles.com/" target="_blank" rel="noopener">3dfilamentprofiles.com</a> – ${esc(t('db_3dfp'))}</li>
    </ul>
    <p class="note">${esc(t('otherDbsNote'))}</p>
  </section>`;

  let limit = 60;
  let filtered = [];
  const list = $('#dbList', root);

  loadDb().then((db) => {
    $('#fBrand', root).insertAdjacentHTML('beforeend', db.brands.map((b) => `<option value="${esc(b.s)}" ${b.s === f.brand ? 'selected' : ''}>${esc(b.n)}</option>`).join(''));
    $('#fType', root).insertAdjacentHTML('beforeend', db.types.map((x) => `<option ${x === f.type ? 'selected' : ''}>${esc(x)}</option>`).join(''));
    apply();
  }).catch(() => { $('#dbMeta', root).textContent = t('dbError'); });

  function apply() {
    Object.assign(f, { q: $('#q', root).value.trim(), brand: $('#fBrand', root).value, type: $('#fType', root).value, compat: $('#fCompat', root).checked, ams: $('#fAms', root).checked });
    store.set('dbFilter', JSON.stringify(f));
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    const s = setup();
    filtered = DB.items.filter((m) => (!f.brand || m.brandSlug === f.brand) && (!f.type || m.type === f.type) && words.every((w) => m.search.includes(w)));
    if (f.compat) filtered = filtered.filter((m) => dbCompatibility(m, s).status !== 'error');
    if (f.ams) filtered = filtered.filter((m) => dbCompatibility(m, { ...s, printerId: 'H2S' }, { useAms: true }).status === 'ok');
    limit = 60;
    $('#dbMeta', root).textContent = `${num(filtered.length, 0)} ${t('resultsCount')} · ${DB.brands.length} ${t('brandsCount')} · ${num(DB.items.length, 0)} ${t('materialsCount')} · ${t('dbUpdated')}: ${(DB.meta.lastModified || '').slice(0, 10)}`;
    draw();
  }

  function draw() {
    const s = setup();
    list.innerHTML = filtered.slice(0, limit).map((m, i) => {
      const c = dbCompatibility(m, s);
      const photo = m.photo ? `https://files.openprinttag.org/${m.brandSlug}/${m.slug}/${m.photo}` : '';
      return `<article class="mat-card" data-i="${i}">
        <div class="mat-visual" style="--swatch:${m.color || '#9aa'}">${photo ? `<img src="${photo}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
        <div class="mat-info">
          <span class="label-medium muted">${esc(m.brand)}</span>
          <h3 class="title-small">${esc(m.name)}</h3>
          <div class="chip-row tight"><span class="chip small">${esc(m.type)}</span><span class="chip small compat ${c.status}">${icon(c.status === 'ok' ? 'check' : c.status === 'warning' ? 'warning' : 'block')}${esc(t('compat_' + c.status))}</span></div>
          <dl class="mat-specs">
            <dt>${icon('device_thermostat')}</dt><dd>${range(m.tMin, m.tMax, '°C')}</dd>
            <dt>${icon('heat')}</dt><dd>${range(m.bMin, m.bMax, '°C')}</dd>
            ${m.dryT ? `<dt>${icon('air')}</dt><dd>${m.dryT} °C${m.dryH ? ` / ${num(m.dryH, 1)} h` : ''}</dd>` : ''}
          </dl>
        </div>
        <div class="mat-detail" hidden></div>
      </article>`;
    }).join('');
    $('#dbMore', root).hidden = filtered.length <= limit;
  }

  list.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    const card = e.target.closest('.mat-card');
    if (!card) return;
    const m = filtered[Number(card.dataset.i)];
    const d = $('.mat-detail', card);
    if (!d.hidden) { d.hidden = true; card.classList.remove('open'); return; }
    const c = dbCompatibility(m, setup());
    const extra = [
      m.cMin || m.cMax ? `${t('chamberShort')}: ${range(m.cMin, m.cMax, '°C')}` : '',
      m.density ? `${t('density')}: ${num(m.density, 2)} g/cm³` : '',
      m.shoreA ? `${t('hardness')}: ${m.shoreA}A` : m.shoreD ? `${t('hardness')}: ${m.shoreD}D` : '',
      m.diam ? `⌀ ${m.diam.map((x) => num(x, 2)).join(' / ')} mm` : '',
    ].filter(Boolean);
    d.innerHTML = `
      ${extra.length ? `<p class="body-small">${extra.map(esc).join(' · ')}</p>` : ''}
      ${m.tags.length ? `<div class="chip-row tight">${m.tags.map((x) => `<span class="chip small">${esc(x.replace(/_/g, ' '))}</span>`).join('')}</div>` : ''}
      ${c.issues.length ? `<ul class="issues compact">${c.issues.map((i) => `<li class="issue ${i.level}">${esc(issueText(i))}</li>`).join('')}</ul>` : ''}
      <div class="actions">
        ${c.kbId ? `<button class="btn filled small" data-use>${icon('fact_check')}${esc(t('useInWizard'))}</button>` : ''}
        ${m.url ? `<a class="btn text small" href="${esc(m.url)}" target="_blank" rel="noopener">${icon('open_in_new')}${esc(t('productPage'))}</a>` : ''}
        <a class="btn text small" href="https://github.com/OpenPrintTag/openprinttag-database/blob/main/data/materials/${esc(m.brandSlug)}/${esc(m.slug)}.yaml" target="_blank" rel="noopener">${icon('code')}${esc(t('openSource'))}</a>
      </div>`;
    d.hidden = false;
    card.classList.add('open');
    const use = $('[data-use]', d);
    if (use) use.onclick = () => {
      const base = wizardDefaults();
      const kb = getMaterial(c.kbId);
      const mid = (a, b, fb) => (a && b ? Math.round((a + b) / 10) * 5 : a || b || fb);
      state.wizard = { ...base, materialId: c.kbId, nozzleTempC: mid(m.tMin, m.tMax, (kb.nozzle[0] + kb.nozzle[1]) / 2), bedTempC: mid(m.bMin, m.bMax, (kb.bed[0] + kb.bed[1]) / 2) };
      state.prefillNote = t('appliedFromDb', { name: `${m.brand} ${m.name}` });
      location.hash = '#wizard';
    };
  });

  let timer;
  $('#q', root).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => DB && apply(), 200); });
  for (const id of ['#fBrand', '#fType', '#fCompat', '#fAms']) $(id, root).addEventListener('change', () => DB && apply());
  $('#dbMore', root).addEventListener('click', () => { limit += 60; draw(); });
}

// ---------- Slovník ----------
function viewGlossary(root) {
  let cat = '';
  root.innerHTML = `
  <h1 class="headline">${esc(t('navGlossary'))}</h1>
  <div class="card filters">
    <label class="text-field search">${icon('search')}<input id="gq" type="search" placeholder=" "><span>${esc(t('searchGlossary'))}</span></label>
    <div class="chip-row" id="gCats">
      <button class="chip filter-btn selected" data-c="">${esc(t('all'))}</button>
      ${Object.entries(GLOSSARY_CATEGORIES).map(([k, v]) => `<button class="chip filter-btn" data-c="${k}">${esc(L(v))}</button>`).join('')}
    </div>
  </div>
  <p id="gMeta" class="muted"></p>
  <div id="gList" class="gloss-list"></div>`;
  const draw = () => {
    const q = $('#gq', root).value.trim().toLowerCase();
    const items = GLOSSARY.filter((g) => (!cat || g.cat === cat) && (!q || `${g.sk} ${g.en} ${g.defSk} ${g.defEn}`.toLowerCase().includes(q)));
    $('#gMeta', root).textContent = `${items.length} ${t('terms')}`;
    const en = getLang() === 'en';
    $('#gList', root).innerHTML = items.map((g) => `
      <details class="gloss card">
        <summary><span class="title-small">${esc(en ? g.en : g.sk)}</span><span class="muted label-medium">${esc(en ? g.sk : g.en)}</span><span class="chip small">${esc(L(GLOSSARY_CATEGORIES[g.cat]))}</span></summary>
        <p>${esc(en ? g.defEn : g.defSk)}</p>
        ${!en && g.tipSk ? `<p class="banner">${icon('lightbulb')}<span><strong>${esc(t('inPractice'))}:</strong> ${esc(g.tipSk)}</span></p>` : ''}
      </details>`).join('');
  };
  $('#gq', root).addEventListener('input', draw);
  $('#gCats', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    cat = b.dataset.c;
    $$('#gCats .chip', root).forEach((x) => x.classList.toggle('selected', x === b));
    draw();
  });
  draw();
}

// ---------- Kalibrácia ----------
function field(id, label, value = '') { return textField(id, label, value); }
function viewCalibration(root) {
  const matOpts = MATERIALS.filter((m) => getCalibrationRanges(m.id)).map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('');
  root.innerHTML = `
  <h1 class="headline">${esc(t('navCalibration'))}</h1>
  <div class="cols">
    <form class="card calc" id="cExact">
      <h2 class="title-medium">${icon('straighten')} ${esc(t('calFlowExact'))}</h2>
      <p class="note">${esc(t('calFlowExactHelp'))}</p>
      <p class="note">${esc(t('copy3mf'))}</p>
      <label class="text-field"><input id="meas" type="text" inputmode="decimal" placeholder=" "><span>${esc(t('measurements'))} – 0,41 0,43 0,42</span></label>
      ${field('origFlow', t('originalFlow'), '0,98')}
      ${field('lw', t('lineWidth'), '0,4')}
      <output></output>
    </form>
    <form class="card calc" id="cVisual">
      <h2 class="title-medium">${icon('visibility')} ${esc(t('calFlowVisual'))}</h2>
      <p class="note">${esc(t('calFlowVisualHelp'))}</p>
      ${field('ff', t('filamentFlow'), '0,98')}
      ${field('of', t('objectFlow'), '1,0')}
      <output></output>
    </form>
    <form class="card calc" id="cMvs">
      <h2 class="title-medium">${icon('speed')} ${esc(t('calMvs'))}</h2>
      <p class="note">${esc(t('calMvsHelp'))}</p>
      <label class="select-field"><select id="mvsMat">${matOpts}</select><span>${esc(t('material'))}</span></label>
      ${field('mh', t('measuredHeight'))}
      ${field('sf', t('startFlow'), '5')}
      ${field('st', t('stepFlow'), '0,5')}
      <output></output>
    </form>
    <form class="card calc" id="cPa">
      <h2 class="title-medium">${icon('show_chart')} ${esc(t('calPa'))}</h2>
      <label class="select-field"><select id="paMat">${matOpts}</select><span>${esc(t('material'))}</span></label>
      ${field('k', t('paResult'))}
      <output></output>
    </form>
    <form class="card calc" id="cFlow">
      <h2 class="title-medium">${icon('water_drop')} ${esc(t('flowCalc'))}</h2>
      ${field('fh', t('layerHeight'), '0,2')}
      ${field('fw', t('lineWidth'), '0,42')}
      ${field('fs', t('speed'), '200')}
      <output></output>
    </form>
  </div>`;

  const out = (form, html) => { $('output', form).innerHTML = html; };
  const row = (label, value) => `<div class="res"><span>${esc(label)}</span><strong>${value}</strong></div>`;
  const rangeCheck = (mat, kind, v) => {
    const c = checkCalibrationResult(mat, kind, v);
    return c === 'unknown' ? '' : `<p class="issue ${c === 'ok' ? 'ok' : 'warning'}">${icon(c === 'ok' ? 'check_circle' : 'warning')}<span>${esc(t('check_' + c))}</span></p>`;
  };
  const handlers = {
    cExact(f) {
      const vals = f.meas.value.split(/[\s;]+/).map(parseNum).filter((v) => !Number.isNaN(v));
      const r = flowRateExact(vals, parseNum(f.origFlow.value), parseNum(f.lw.value));
      out(f, r ? row(t('avgWidth'), `${num(r.averageWidth, 4)} mm`) + row(t('newFlow'), num(r.newFlow, 4)) : '');
    },
    cVisual(f) {
      const r = flowRateVisual(parseNum(f.ff.value), parseNum(f.of.value));
      out(f, r ? row(t('realFlow'), num(r, 4)) : '');
    },
    cMvs(f) {
      const r = maxVolumetricSpeed(parseNum(f.mh.value), parseNum(f.sf.value), parseNum(f.st.value));
      out(f, r ? row(t('mvsMax'), `${num(r.max, 2)} mm³/s`) + row(t('mvsStandard'), `${num(r.standard, 2)} mm³/s`) + row(t('mvsSafe'), `${num(r.safe, 2)} mm³/s`) + rangeCheck(f.mvsMat.value, 'mvs', r.max) : '');
    },
    cPa(f) {
      const k = parseNum(f.k.value);
      const r = getCalibrationRanges(f.paMat.value);
      const ranges = r ? row(t('testRange'), `${num(r.pa.test[0], 3)} – ${num(r.pa.test[1], 3)}`) + row(t('typical'), `${num(r.pa.typical[0], 3)} – ${num(r.pa.typical[1], 3)}`) : '';
      out(f, ranges + (Number.isNaN(k) ? '' : rangeCheck(f.paMat.value, 'pa', k)));
    },
    cFlow(f) {
      const h = parseNum(f.fh.value), w = parseNum(f.fw.value), s = parseNum(f.fs.value);
      if ([h, w, s].some(Number.isNaN)) return out(f, '');
      const v = volumetricFlow(h, w, s);
      out(f, Object.values(PRINTERS).map((p) => `<div class="res"><span>${esc(p.name)}</span></div>${gauge(v, p.maxFlowMm3S)}`).join(''));
    },
  };
  for (const [id, fn] of Object.entries(handlers)) {
    const f = $('#' + id, root);
    f.addEventListener('input', () => fn(f));
    f.addEventListener('change', () => fn(f));
    f.addEventListener('submit', (e) => e.preventDefault());
    fn(f);
  }
}

// ---------- Údržba ----------
function viewMaintenance(root) {
  const order = [setup().printerId, ...Object.keys(MAINTENANCE).filter((k) => k !== setup().printerId)];
  const ico = { weekly: 'event_repeat', monthly: 'calendar_month', quarterly: 'date_range', periodic: 'oil_barrel', ongoing: 'visibility' };
  root.innerHTML = `<h1 class="headline">${esc(t('navMaintenance'))}</h1><div class="cols">${order.map((pid, n) => {
    const p = PRINTERS[pid];
    const img = Object.values(SETUPS).find((s) => s.printerId === pid).img;
    return `<section class="card ${n === 0 ? 'primary-container' : ''}">
      <div class="card-head"><h2 class="title-large">${esc(p.name)}</h2><img src="${img}" alt="" class="avatar-printer small"></div>
      <ul class="maint">${MAINTENANCE[pid].map((x) => `<li>${icon(ico[x.interval])}<div><span class="label-large">${esc(t('interval_' + x.interval))}</span><p>${esc(t('maint_' + x.id))}</p></div></li>`).join('')}</ul>
      <a class="btn text" href="${p.maintenanceUrl}" target="_blank" rel="noopener">${icon('open_in_new')}${esc(t('officialGuide'))}</a></section>`;
  }).join('')}</div>`;
}

// ---------- Zdroje ----------
function viewResources(root) {
  const wiki = (x) => `${WIKI_BASE}/search?q=${encodeURIComponent(x)}`;
  const links = (arr) => `<ul class="link-list">${arr.map((x) => `<li><a href="${wiki(x)}" target="_blank" rel="noopener">${esc(x)}</a></li>`).join('')}</ul>`;
  const group = (k, arr) => `<h3 class="title-small">${esc(t(k))}</h3>${links(arr)}`;
  const h2s = PRINTERS.H2S.laserUrls;
  root.innerHTML = `
  <h1 class="headline">${esc(t('navResources'))}</h1>
  <p class="muted">${esc(t('res_searchHint'))} <a href="${RESOURCES.hub}" target="_blank" rel="noopener">wiki.bambulab.com/en/studio-handy</a></p>
  <div class="cols">
    <section class="card"><h2 class="title-medium">${icon('desktop_windows')} ${esc(t('res_studio'))}</h2>
      ${group('res_calibrations', RESOURCES.studio.calibrations)}${group('res_slicing', RESOURCES.studio.slicing)}${group('res_troubleshooting', RESOURCES.studio.troubleshooting)}</section>
    <section class="card"><h2 class="title-medium">${icon('smartphone')} ${esc(t('res_handy'))}</h2>
      ${group('res_guides', RESOURCES.handy.guides)}${group('res_troubleshooting', RESOURCES.handy.troubleshooting)}
      <h3 class="title-small">${esc(t('res_support'))}</h3><div class="chip-row">${RESOURCES.handy.support.map((s) => `<span class="chip small">${esc(s)}</span>`).join('')}</div></section>
    <section class="card ${setup().variant === 'laser' ? 'primary-container' : ''}"><h2 class="title-medium">${icon('flare')} ${esc(t('res_suite'))}</h2>
      ${group('res_guides', RESOURCES.suite.guides)}
      <h3 class="title-small">${esc(t('res_laserHw'))}</h3>
      <ul class="link-list"><li><a href="${h2s.installation}" target="_blank" rel="noopener">${esc(t('res_laserInstall'))}</a></li><li><a href="${h2s.upgrade}" target="_blank" rel="noopener">${esc(t('res_laserUpgrade'))}</a></li></ul></section>
  </div>`;
}

// ---------- Shell ----------
const VIEWS = { home: viewHome, wizard: viewWizard, guides: viewGuides, materials: viewMaterials, calibration: viewCalibration, glossary: viewGlossary, maintenance: viewMaintenance, resources: viewResources };
const route = () => { const r = location.hash.slice(1); return VIEWS[r] ? r : 'home'; };

function renderShell() {
  const r = route();
  document.documentElement.lang = getLang();
  document.title = `${t('appTitle')} · ${t(ROUTES.find((x) => x.id === r).label)}`;
  $('#appTitle').textContent = t('appTitle');
  $('#printerBtn').innerHTML = `<img src="${setup().img}" alt=""><span>${esc(setupLabel(state.setupKey))}</span>`;
  $('#lang').textContent = getLang() === 'sk' ? 'EN' : 'SK';
  $('#footer').innerHTML = `<p>${esc(t('footer'))}</p><p class="version"><a href="${REPO_URL}/blob/main/CHANGELOG.md" target="_blank" rel="noopener">${icon('new_releases')} v${VERSION} · Changelog</a> · <a href="${REPO_URL}" target="_blank" rel="noopener">GitHub</a></p>`;
  $('#nav').innerHTML = ROUTES.map((x) => `<a href="#${x.id}" class="nav-item ${x.id === r ? 'active' : ''}" ${x.id === r ? 'aria-current="page"' : ''}><span class="nav-ind">${icon(x.icon, x.id === r ? 'fill' : '')}</span><span class="nav-label">${esc(t(x.label))}</span></a>`).join('');
  const main = $('#main');
  main.classList.remove('enter');
  void main.offsetWidth;
  main.classList.add('enter');
  VIEWS[r](main);
}

function applyTheme(th) {
  if (th) document.documentElement.dataset.theme = th; else delete document.documentElement.dataset.theme;
  $('#theme').innerHTML = icon(th === 'dark' ? 'light_mode' : 'dark_mode');
}

document.addEventListener('DOMContentLoaded', () => {
  setLang(store.get('lang', 'sk'));
  applyTheme(store.get('theme', ''));
  window.addEventListener('hashchange', () => { if (route() !== 'wizard') state.prefillNote = ''; renderShell(); window.scrollTo(0, 0); });
  $('#lang').addEventListener('click', () => { setLang(getLang() === 'sk' ? 'en' : 'sk'); store.set('lang', getLang()); renderShell(); });
  $('#theme').addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    const th = dark ? 'light' : 'dark';
    store.set('theme', th);
    applyTheme(th);
  });
  $('#printerBtn').addEventListener('click', () => { location.hash = '#home'; });
  renderShell();
});
