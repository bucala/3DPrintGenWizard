import { PRINTERS, MATERIALS, AMS_HT, htCompatible, getMaterial, getCalibrationRanges, getAccessory } from './kb.js';
import {
  validateSetup, preflightChecklist, flowRateExact, flowRateVisual, maxVolumetricSpeed, volumetricFlow,
  getSetup, accessoryCompatible, dbCompatibility, calibrationPlan, reviewCalibration, buildStudioPreset, cubeStl, studioProfile, nozzleKey, mapDbMaterial,
} from './engine.js';
import { t, setLang, getLang, num, issueText } from './i18n.js';
import { GUIDES } from './guides.js';
import { GLOSSARY, GLOSSARY_CATEGORIES } from './glossary.js';
import { DEVICE_SPECS } from './devices.js';
import { MAINTENANCE_DEVICES, MAINT_INTERVALS } from './maintenance.js';
import { STUDIO } from './studio.js';
import { PROBLEMS, TS_CATEGORIES, WHERE, VIDEO_TIPS } from './troubleshoot.js';
import { VERSION, REPO_URL } from './version.js';
import { DRYING_SOURCE, dryingFor } from './drying.js';
import { costEstimate, gramsFromLength, maintenanceStatus, newSyncCode, validCode, normalizeCode, syncId, encryptJson, decryptJson } from './tools.js';
import { nfcSupported, scanNfc } from './nfc.js';
import { profilesFor, recommend } from './filament-profiles.js';
import { PRINTER_TIPS, PROCESS_PROFILES, COMMUNITY_SOURCES, COMMUNITY_LINKS, buildProcessPreset } from './community.js';
import { credentials, api, PERSONAL_KEYS, PERSONAL_PREFIXES, SHARED_KEYS, isPersonalKey, readCollections, writeCollections, diffCollections, applyRemote, personalOverrides, effectiveSettings } from './account.js';

// ---------- Pomocné funkcie ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Farby a URL z dát (tím, NFC, záloha, databáza) sa do HTML vkladajú len po overení formátu.
const safeColor = (c, d = '#9aa') => (/^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : d);
const safeHttps = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const parseNum = (v) => (v === '' || v == null ? NaN : Number(String(v).replace(',', '.')));
const icon = (name, cls = '') => `<span class="ms ${cls}" aria-hidden="true">${name}</span>`;
const L = (o) => (o == null ? '' : typeof o === 'string' ? o : o[getLang()] ?? o.sk);
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(getLang() === 'sk' ? 'sk-SK' : 'en-GB') : '');
// Úložisko je rozdelené podľa účtu a priestoru (prefix NS), aby sa súkromné a tímové dáta nemiešali ani na jednom zariadení.
let NS = '';
const store = {
  get(k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, v); } catch { /* bez úložiska */ } onStoreWrite(k); },
  json(k, d) { try { return JSON.parse(localStorage.getItem(NS + k)) ?? d; } catch { return d; } },
  setJson(k, v) { this.set(k, JSON.stringify(v)); },
};
// Globálne kľúče mimo účtu (relácia, režim bez účtu, jazyk prihlasovacej obrazovky).
const globalStore = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* */ } },
  json(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } },
};
function download(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

const ROUTES = [
  { id: 'home', icon: 'print', label: 'navHome' },
  { id: 'wizard', icon: 'fact_check', label: 'navWizard' },
  { id: 'calibration', icon: 'tune', label: 'navCalibration' },
  { id: 'troubleshoot', icon: 'healing', label: 'navTroubleshoot' },
  { id: 'guides', icon: 'menu_book', label: 'navGuides' },
  { id: 'materials', icon: 'inventory_2', label: 'navMaterials' },
  { id: 'studio', icon: 'desktop_windows', label: 'navStudio' },
  { id: 'maintenance', icon: 'build', label: 'navMaintenance' },
  { id: 'tools', icon: 'construction', label: 'navTools' },
  { id: 'glossary', icon: 'local_library', label: 'navGlossary' },
];

// ---------- Stav ----------
const state = { printerId: 'H2S', useAms: true, useHt: false, materialId: 'PLA', nozzle: 0.4, wizard: null, prefillNote: '' };
function loadState() {
  state.printerId = PRINTERS[store.get('printer')] ? store.get('printer') : 'H2S';
  state.useAms = store.get('ams', '1') === '1';
  state.useHt = store.get('amsHt', '0') === '1';
  state.materialId = getMaterial(store.get('material')) ? store.get('material') : 'PLA';
  state.nozzle = Number(store.get('nozzle', '0.4')) || 0.4;
  state.wizard = null;
}
const setup = () => getSetup(state.printerId, state.useAms, state.useHt);
const printer = () => PRINTERS[state.printerId];
const setupLabel = () => `${state.printerId}${setup().extrasLabel ? ' · ' + setup().extrasLabel : ''}`;
function setPrinter(id) { state.printerId = id; store.set('printer', id); state.wizard = null; }
function setAms(on) { state.useAms = on; store.set('ams', on ? '1' : '0'); if (state.wizard) state.wizard.useAms = setup().useAms; }
function setHt(on) { state.useHt = on; store.set('amsHt', on ? '1' : '0'); }
function setMaterial(id) { state.materialId = id; store.set('material', id); }
function setNozzle(n) { state.nozzle = Number(n); store.set('nozzle', String(n)); }

// Kalibrované profily: { "H2S:0.4:PLA": { temp, bed, flow, pa, mvs, retraction, name, vendor, date } }
// Staršie kľúče bez trysky ("H2S:PLA") sa pri načítaní preklopia na trysku 0,4 mm.
function profiles() {
  const all = store.json('calProfiles', {});
  let changed = false;
  for (const k of Object.keys(all)) {
    const parts = k.split(':');
    if (parts.length === 2) { all[`${parts[0]}:0.4:${parts[1]}`] = all[k]; delete all[k]; changed = true; }
  }
  if (changed) store.setJson('calProfiles', all);
  return all;
}
const profKey = (pid, mid, nz = state.nozzle) => `${pid}:${nozzleKey(nz)}:${mid}`;
const parseProfKey = (k) => { const [pid, nz, mid] = k.split(':'); return { pid, nz, mid }; };
const profileFor = (pid, mid, nz = state.nozzle) => profiles()[profKey(pid, mid, nz)] || null;
function saveProfile(pid, mid, data, nz = state.nozzle) { const all = profiles(); all[profKey(pid, mid, nz)] = { ...data, date: today() }; store.setJson('calProfiles', all); }
function deleteProfile(key) { const all = profiles(); delete all[key]; store.setJson('calProfiles', all); }

// ---------- Záloha (export / import) ----------
const BACKUP_KEYS = ['calProfiles', 'maintLog', 'maintCounters', 'spools', 'costSettings', 'printer', 'ams', 'amsHt', 'nozzle', 'material', 'lang', 'theme'];
function backupData() {
  const data = {};
  for (const k of BACKUP_KEYS) { const v = store.get(k, null); if (v != null) data[k] = v; }
  for (let i = 0; i < localStorage.length; i++) {
    const full = localStorage.key(i);
    if (!full || !full.startsWith(NS)) continue;
    const k = full.slice(NS.length);
    if (!k.includes('|') && (k.startsWith('calDraft:') || k.startsWith('guide:'))) data[k] = localStorage.getItem(full);
  }
  return { app: '3DPrintGenWizard', version: VERSION, exported: new Date().toISOString(), data };
}
function restoreBackup(obj) {
  if (!obj || obj.app !== '3DPrintGenWizard' || typeof obj.data !== 'object') throw new Error('format');
  for (const [k, v] of Object.entries(obj.data)) {
    const known = BACKUP_KEYS.includes(k) || /^(calDraft|guide):[\w.:-]{1,80}$/.test(k);
    if (known && typeof v === 'string' && v.length <= 2 * 1024 * 1024) store.set(k, v);
  }
  state.printerId = PRINTERS[store.get('printer')] ? store.get('printer') : state.printerId;
  state.useAms = store.get('ams', '1') === '1';
  state.useHt = store.get('amsHt', '0') === '1';
  state.nozzle = Number(store.get('nozzle', '0.4')) || 0.4;
  state.materialId = getMaterial(store.get('material')) ? store.get('material') : state.materialId;
  state.wizard = null;
}
function exportBackup() { download(`3dprintgenwizard-zaloha-${today()}.json`, JSON.stringify(backupData(), null, 2), 'application/json'); }
function importBackup(file, done) {
  if (!file) return;
  file.text().then((txt) => { restoreBackup(JSON.parse(txt)); snackbar(t('backupRestored')); renderShell(); done?.(); })
    .catch(() => snackbar(t('backupInvalid')));
}

function snackbar(msg) {
  const el = $('#snackbar');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(snackbar.timer);
  snackbar.timer = setTimeout(() => el.classList.remove('show'), 3200);
}

// ---------- Zariadenia ----------
function specTables(id) {
  return `<div class="spec-grid">${DEVICE_SPECS[id].map((g) => `
    <section class="spec-group"><h3 class="title-small">${icon(g.icon)} ${esc(L(g.title))}</h3>
      <dl class="specs">${g.rows.map(([k, v]) => `<dt>${esc(L(k))}</dt><dd>${esc(L(v))}</dd>`).join('')}</dl></section>`).join('')}</div>`;
}

function viewHome(root) {
  const s = setup();
  const p = printer();
  const acc = getAccessory(state.printerId);
  const ams = Boolean(acc);
  const htOk = htCompatible(state.printerId);
  const st = store.get('specTab', 'printer');
  const specTab = st === 'ams' && s.useAms ? 'ams' : st === 'ht' && s.useHt ? 'ht' : 'printer';
  root.innerHTML = `
  <section class="setup-hero">
    <div class="setup-stage"><img src="${s.img}" alt="${esc(setupLabel())}">${s.useHt ? `<img class="stage-extra" src="${AMS_HT.img}" alt="AMS HT">` : ''}</div>
    <div class="setup-body">
      <span class="label-large accent">${esc(t('myDevice'))}</span>
      <h1 class="headline-large">Bambu Lab ${esc(setupLabel())}</h1>
      <div class="chip-row">
        <span class="chip assist">${icon('deployed_code')}${p.buildVolumeMm.join(' × ')} mm</span>
        <span class="chip assist">${icon('device_thermostat')}${p.maxNozzleTempC} / ${p.maxBedTempC} °C</span>
        <span class="chip assist">${icon('speed')}${p.maxSpeedMmS} mm/s</span>
        <span class="chip assist">${icon('water_drop')}${p.maxFlowMm3S} mm³/s</span>
        ${s.useAms ? `<span class="chip assist">${icon('inventory')}${esc(acc.name)}</span>` : ''}
        ${s.useHt ? `<span class="chip assist">${icon('local_fire_department')}AMS HT · 85 °C</span>` : ''}
      </div>
      <div class="actions">
        <a class="btn filled" href="#wizard">${icon('fact_check')}${esc(t('actValidate'))}</a>
        <a class="btn tonal" href="#calibration">${icon('tune')}${esc(t('actCalibrate'))}</a>
        <a class="btn tonal" href="#guides">${icon('menu_book')}${esc(t('actGuide'))}</a>
        <a class="btn outlined" href="#materials">${icon('inventory_2')}${esc(t('actMaterials'))}</a>
      </div>
    </div>
  </section>

  <div class="device-pick">
    <section>
      <h2 class="title-medium">${icon('print')} ${esc(t('printerSection'))}</h2>
      <div class="device-row" role="radiogroup" aria-label="${esc(t('printerSection'))}">
        ${Object.values(PRINTERS).map((x) => `
          <button class="device-card ${x.id === state.printerId ? 'selected' : ''}" role="radio" aria-checked="${x.id === state.printerId}" data-printer="${x.id}">
            <span class="device-thumb"><img src="${getSetup(x.id).printerImg}" alt=""></span>
            <span class="device-text"><strong>${esc(x.name)}</strong><small>${esc(t('printerDesc_' + x.id))}</small><small class="muted">${x.models.join(' / ')}</small></span>
            ${x.id === state.printerId ? icon('check_circle', 'fill check') : ''}
          </button>`).join('')}
      </div>
    </section>
    <section>
      <h2 class="title-medium">${icon('extension')} ${esc(t('accessorySection'))}</h2>
      <label class="device-card accessory ${s.useAms ? 'selected' : ''} ${ams ? '' : 'disabled'}">
        <span class="device-thumb"><img src="${acc.img}" alt=""></span>
        <span class="device-text"><strong>${esc(acc.name)}${acc.model ? ` <span class="muted">(${acc.model})</span>` : ''}</strong><small>${esc(t('amsDesc_' + acc.id))}</small></span>
        <span class="switch compact"><input type="checkbox" id="amsToggle" ${s.useAms ? 'checked' : ''} aria-label="${esc(t('useAccessory', { acc: acc.name }))}"><span class="track"><span class="thumb"></span></span></span>
      </label>
      <label class="device-card accessory ${s.useHt ? 'selected' : ''} ${htOk ? '' : 'disabled'}">
        <span class="device-thumb"><img src="${AMS_HT.img}" alt=""></span>
        <span class="device-text"><strong>AMS HT</strong><small>${esc(t('amsDesc_AMS_HT'))}</small>${htOk ? '' : `<small class="muted">${esc(t('htNotForA1'))}</small>`}</span>
        <span class="switch compact"><input type="checkbox" id="htToggle" ${s.useHt ? 'checked' : ''} ${htOk ? '' : 'disabled'} aria-label="${esc(t('useAccessory', { acc: 'AMS HT' }))}"><span class="track"><span class="thumb"></span></span></span>
      </label>
      ${s.useHt ? `<p class="note">${icon('power')} ${esc(t('htPowerNote'))}</p>` : ''}
    </section>
  </div>

  <section class="card">
    <div class="card-head"><h2 class="title-large">${esc(t('specsTitle'))}</h2>
      <div class="segmented small" role="radiogroup" aria-label="${esc(t('specsTitle'))}">
        <label><input type="radio" name="specTab" value="printer" ${specTab === 'printer' ? 'checked' : ''}><span>${esc(state.printerId)}</span></label>
        ${s.useAms ? `<label><input type="radio" name="specTab" value="ams" ${specTab === 'ams' ? 'checked' : ''}><span>${esc(acc.name)}</span></label>` : ''}
        ${s.useHt ? `<label><input type="radio" name="specTab" value="ht" ${specTab === 'ht' ? 'checked' : ''}><span>AMS HT</span></label>` : ''}
      </div></div>
    ${specTables(specTab === 'ams' ? acc.id : specTab === 'ht' ? 'AMS_HT' : state.printerId)}
  </section>`;

  $$('[data-printer]', root).forEach((b) => b.addEventListener('click', () => {
    setPrinter(b.dataset.printer);
    renderShell();
    snackbar(`${t('selected')}: Bambu Lab ${setupLabel()}`);
  }));
  $('#amsToggle', root).addEventListener('change', (e) => { setAms(e.target.checked); renderShell(); snackbar(`Bambu Lab ${setupLabel()}`); });
  $('#htToggle', root).addEventListener('change', (e) => { setHt(e.target.checked); renderShell(); snackbar(`Bambu Lab ${setupLabel()}`); });
  $$('[name=specTab]', root).forEach((r) => r.addEventListener('change', () => { store.set('specTab', r.value); renderShell(); }));
}

// ---------- Validácia ----------
function wizardDefaults() {
  const m = getMaterial(state.materialId);
  const prof = profileFor(state.printerId, m.id);
  return {
    materialId: m.id, nozzleDiameterMm: state.nozzle,
    nozzleTempC: prof?.temp || Math.round((m.nozzle[0] + m.nozzle[1]) / 10) * 5, bedTempC: prof?.bed || Math.round((m.bed[0] + m.bed[1]) / 10) * 5,
    layerHeightMm: 0.2, lineWidthMm: 0.42, speedMmS: 200, useAms: setup().useAms,
    sx: '', sy: '', sz: '', spoolWidthMm: '', spoolDiameterMm: '',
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
function pageHead(title, sub = '') {
  return `<div class="page-head"><img src="${setup().img}" alt="" class="avatar-printer"><div><h1 class="headline">${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div></div>`;
}

function viewWizard(root) {
  const s = setup();
  const p = printer();
  const w = state.wizard || (state.wizard = wizardDefaults());
  w.useAms = w.useAms && s.useAms;
  const matOpts = MATERIALS.map((m) => `<option value="${m.id}" ${m.id === w.materialId ? 'selected' : ''}>${esc(m.name)}</option>`).join('');

  root.innerHTML = `
  ${pageHead(`${esc(t('navWizard'))} · Bambu Lab ${esc(setupLabel())}`, esc(t('liveHint')))}
  ${state.prefillNote ? `<div class="banner">${icon('info')}${esc(state.prefillNote)}</div>` : ''}
  <div class="split">
    <form id="wizard" class="card" autocomplete="off">
      <label class="select-field"><select id="materialId" name="materialId">${matOpts}</select><span>${esc(t('material'))}</span></label>
      <div id="calCard"></div>
      <div class="field-label">${esc(t('nozzleDiameter'))}</div>
      <div class="segmented" role="radiogroup">${p.nozzles.map((n) => `<label><input type="radio" name="nozzleDiameterMm" value="${n}" ${n === w.nozzleDiameterMm ? 'checked' : ''}><span>${num(n, 1)}</span></label>`).join('')}</div>
      ${slider('nozzleTempC', t('nozzleTemp'), 170, 350, 5, w.nozzleTempC, '°C')}
      ${slider('bedTempC', t('bedTemp'), 0, 120, 5, w.bedTempC, '°C')}
      ${slider('layerHeightMm', t('layerHeight'), 0.04, 0.6, 0.02, w.layerHeightMm, 'mm')}
      ${slider('lineWidthMm', t('lineWidth'), 0.2, 1.0, 0.01, w.lineWidthMm, 'mm')}
      ${slider('speedMmS', t('speed'), 20, 1000, 10, w.speedMmS, 'mm/s')}
      <div class="field-label">${esc(t('modelSize'))} <em>(${esc(t('optional'))})</em></div>
      <div class="triple">${textField('sx', 'X', w.sx)}${textField('sy', 'Y', w.sy)}${textField('sz', 'Z', w.sz)}</div>
      ${s.useAms ? `<label class="switch"><input type="checkbox" id="useAms" name="useAms" ${w.useAms ? 'checked' : ''}><span class="track"><span class="thumb"></span></span>${esc(t('useAms'))}</label>` : ''}
      ${s.useAms || s.useHt ? `<div class="triple two" id="amsFields" ${w.useAms || s.useHt ? '' : 'hidden'}>${textField('spoolWidthMm', t('spoolWidth'), w.spoolWidthMm)}${textField('spoolDiameterMm', t('spoolDiameter'), w.spoolDiameterMm)}</div>` : ''}
    </form>
    <div id="wizardOut"></div>
  </div>`;

  const form = $('#wizard', root);
  const drawCal = () => {
    const m = getMaterial(w.materialId);
    const prof = profileFor(s.printerId, m.id);
    $('#calCard', root).innerHTML = prof
      ? `<div class="cal-card ok">${icon('verified', 'fill')}<div><strong>${esc(t('calHave', { date: fmtDate(prof.date) }))} · ${num(state.nozzle, 1)} mm</strong>
          <div class="chip-row tight">${prof.temp ? `<span class="chip small">${prof.temp} °C</span>` : ''}${prof.flow ? `<span class="chip small">flow ${num(prof.flow, 3)}</span>` : ''}${prof.pa != null ? `<span class="chip small">K ${num(prof.pa, 3)}</span>` : ''}${prof.mvs ? `<span class="chip small">${num(prof.mvs, 1)} mm³/s</span>` : ''}${prof.retraction != null ? `<span class="chip small">${num(prof.retraction, 2)} mm</span>` : ''}</div>
          <div class="actions"><button type="button" class="btn tonal small" id="calApply">${icon('download_done')}${esc(t('calApply'))}</button><a class="btn text small" href="#calibration">${icon('edit')}${esc(t('calEdit'))}</a></div></div></div>`
      : `<div class="cal-card">${icon('tune')}<div><span>${esc(t('calNone', { material: m.name, printer: `${s.printerId} (${num(state.nozzle, 1)} mm)` }))}</span>
          <div class="actions"><a class="btn tonal small" href="#calibration">${icon('tune')}${esc(t('calStart', { material: m.name }))}</a></div></div></div>`;
    const apply = $('#calApply', root);
    if (apply) apply.onclick = () => {
      if (prof.temp) form.nozzleTempC.value = prof.temp;
      if (prof.bed) form.bedTempC.value = prof.bed;
      run();
      snackbar(t('calApplied'));
    };
  };
  const read = () => {
    const v = Object.fromEntries(new FormData(form).entries());
    Object.assign(w, {
      materialId: v.materialId, nozzleDiameterMm: Number(v.nozzleDiameterMm), nozzleTempC: Number(v.nozzleTempC), bedTempC: Number(v.bedTempC),
      layerHeightMm: Number(v.layerHeightMm), lineWidthMm: Number(v.lineWidthMm), speedMmS: Number(v.speedMmS),
      sx: v.sx, sy: v.sy, sz: v.sz, useAms: Boolean(form.useAms?.checked), spoolWidthMm: v.spoolWidthMm || '', spoolDiameterMm: v.spoolDiameterMm || '',
    });
    if (w.nozzleDiameterMm !== state.nozzle) { setNozzle(w.nozzleDiameterMm); drawCal(); }
  };
  const run = () => {
    read();
    for (const id of ['nozzleTempC', 'bedTempC', 'layerHeightMm', 'lineWidthMm', 'speedMmS']) {
      const unit = id.endsWith('C') ? '°C' : id === 'speedMmS' ? 'mm/s' : 'mm';
      $(`#${id}Out`, root).textContent = `${num(w[id], 2)} ${unit}`;
      const el = form[id];
      el.style.setProperty('--pct', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
    }
    const af = $('#amsFields', root);
    if (af) af.hidden = !(w.useAms || s.useHt);
    const cal = profileFor(s.printerId, w.materialId);
    const input = {
      printerId: s.printerId, materialId: w.materialId, useAms: w.useAms, useHt: s.useHt, calibration: cal,
      nozzleDiameterMm: w.nozzleDiameterMm, nozzleTempC: w.nozzleTempC, bedTempC: w.bedTempC,
      layerHeightMm: w.layerHeightMm, lineWidthMm: w.lineWidthMm, speedMmS: w.speedMmS,
      modelSizeMm: [w.sx, w.sy, w.sz].map(parseNum),
      spoolWidthMm: parseNum(w.spoolWidthMm) || undefined, spoolDiameterMm: parseNum(w.spoolDiameterMm) || undefined,
    };
    $('#wizardOut', root).innerHTML = renderResults(input, cal);
  };
  form.materialId.addEventListener('change', () => {
    const m = getMaterial(form.materialId.value);
    setMaterial(m.id);
    const prof = profileFor(s.printerId, m.id);
    form.nozzleTempC.value = prof?.temp || Math.round((m.nozzle[0] + m.nozzle[1]) / 10) * 5;
    form.bedTempC.value = prof?.bed || Math.round((m.bed[0] + m.bed[1]) / 10) * 5;
    state.prefillNote = '';
    run();
    drawCal();
  });
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  form.addEventListener('submit', (e) => e.preventDefault());
  drawCal();
  run();
}

function gauge(value, max, mark, markLabel = '') {
  const pct = Math.min(100, (value / max) * 100);
  const cls = value > max ? 'bad' : mark && value > mark ? 'warn' : 'good';
  const m = mark ? `<span class="gauge-mark" style="left:${Math.min(100, (mark / max) * 100)}%" title="${esc(markLabel)} ${num(mark, 1)} mm³/s"></span>` : '';
  return `<div class="gauge ${cls}"><div class="gauge-bar" style="width:${pct}%"></div>${m}</div>
    <div class="gauge-legend"><strong>${num(value, 2)} mm³/s</strong><span>${mark ? `${esc(markLabel)} ${num(mark, 1)} · ` : ''}${esc(t('ofMax'))} ${max} mm³/s</span></div>`;
}

function issueList(issues) {
  const order = { error: 0, warning: 1, info: 2 };
  const ico = { error: 'error', warning: 'warning', info: 'lightbulb' };
  issues.sort((a, b) => order[a.level] - order[b.level]);
  return issues.length
    ? `<ul class="issues">${issues.map((i) => `<li class="issue ${i.level}">${icon(ico[i.level])}<div><strong>${esc(t('level_' + i.level))}</strong><span>${esc(issueText(i))}</span></div></li>`).join('')}</ul>`
    : `<p class="issue ok">${icon('check_circle')}<span>${esc(t('allGood'))}</span></p>`;
}

function renderResults(input, cal) {
  const p = PRINTERS[input.printerId];
  const issues = validateSetup(input);
  const counts = ['error', 'warning', 'info'].map((l) => issues.filter((i) => i.level === l).length);
  const r = getCalibrationRanges(input.materialId);
  const flow = input.layerHeightMm && input.speedMmS ? volumetricFlow(input.layerHeightMm, input.lineWidthMm || input.nozzleDiameterMm, input.speedMmS) : 0;
  const mark = cal?.mvs || r?.mvs.typical[1];
  const pf = preflightChecklist(input);
  return `
    <section class="card">
      <div class="card-head"><h2 class="title-large">${esc(t('results'))}</h2>
        <div class="badges"><span class="badge error">${counts[0]}</span><span class="badge warning">${counts[1]}</span><span class="badge info">${counts[2]}</span></div></div>
      ${issueList(issues)}
    </section>
    <section class="card"><h2 class="title-medium">${icon('water_drop')} ${esc(t('flowGauge'))}</h2>${gauge(flow, p.maxFlowMm3S, mark, cal?.mvs ? t('calMarker') : t('typical'))}</section>
    <section class="card"><h2 class="title-medium">${icon('checklist')} ${esc(t('preflight'))}</h2>
      <ul class="checklist">${pf.map((id) => `<li><label><input type="checkbox"><span>${esc(t('pf_' + id))}</span></label></li>`).join('')}</ul></section>`;
}

// ---------- Kalibrácia ----------
const CAL_STEPS = ['temp', 'flow', 'pa', 'mvs', 'retraction', 'summary'];

function viewCalibration(root) {
  const s = setup();
  const p = printer();
  const mid = state.materialId;
  const m = getMaterial(mid);
  const nz = nozzleKey(p.nozzles.includes(state.nozzle) ? state.nozzle : 0.4);
  const plan = calibrationPlan(s.printerId, mid, nz);
  const draftKey = `calDraft:${s.printerId}:${nz}:${mid}`;
  const saved = profileFor(s.printerId, mid);
  const d = store.json(draftKey, null) || {
    name: saved?.name || '', vendor: saved?.vendor || '',
    temp: saved?.temp ?? '', bed: saved?.bed ?? Math.round((m.bed[0] + m.bed[1]) / 10) * 5, flow: saved?.flow ?? '', pa: saved?.pa ?? '', mvs: saved?.mvs ?? '', retraction: saved?.retraction ?? '',
    meas: '', origFlow: plan.flowRate.base, ff: plan.flowRate.base, of: '', mh: '', open: 'temp',
  };
  const saveDraft = () => store.setJson(draftKey, d);
  const matOpts = MATERIALS.map((x) => `<option value="${x.id}" ${x.id === mid ? 'selected' : ''}>${esc(x.name)}${studioProfile(x.id, s.printerId, nz) ? '' : ' *'}</option>`).join('');
  const studioRow = (k) => `<div class="studio-hint">${icon('desktop_windows')}<div><span class="label-medium">${esc(t('inStudio'))}</span><strong>${esc(L(STUDIO.menu[k]))}</strong></div></div>`;
  const rangeTable = (rows) => `<table class="mini"><thead><tr><th></th><th>${esc(t('start'))}</th><th>${esc(t('end'))}</th><th>${esc(t('step'))}</th></tr></thead><tbody>${rows.map((r) => `<tr><th>${esc(r[0])}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>`;
  const field = (id, label, extra = '') => textField(`c_${id}`, label, d[id] === '' || d[id] == null ? '' : num(d[id], 4), `data-k="${id}" ${extra}`);
  const valOf = (k) => (d[k] === '' || d[k] == null ? null : Number(d[k]));

  const stepBody = {
    temp: () => `<p>${esc(t('stepTempHelp'))}</p>${studioRow('temperature')}
      <h4 class="label-large">${esc(t('recommended'))}</h4>${rangeTable([[`${t('nozzleTemp')}`, `${plan.temperature.start} °C`, `${plan.temperature.end} °C`, `${plan.temperature.step} °C`]])}
      <div class="triple two">${field('temp', t('tempResult'))}${field('bed', t('bedResult'))}</div>`,
    flow: () => `<p>${esc(t('stepFlowHelp'))}</p>
      <div class="sub-card"><h4 class="title-small">${icon('straighten')} ${esc(t('exactMethod'))}</h4>
        <div class="actions"><a class="btn filled small" href="assets/calibration/flow-cube-${s.printerId}-${nz}.3mf" download="flow-cube-${s.printerId}-${nz}mm.3mf">${icon('deployed_code')}${esc(t('download3mf', { printer: s.printerId, nozzle: num(Number(nz), 1) }))}</a>
        <button type="button" class="btn tonal small" id="dlStl">${icon('download')}${esc(t('downloadStl'))}</button></div>
        <p class="note">${esc(t('download3mfNote'))}</p>
        <p class="label-medium muted">${esc(t('sliceSettings'))}</p>
        <ul class="bullets"><li>${esc(t('slice1', { lw: num(plan.flowRate.lineWidth, 2) }))}</li><li>${esc(t('slice2'))}</li><li>${esc(t('slice3', { flow: num(plan.flowRate.base, 2) }))}</li></ul>
        <label class="text-field"><input id="c_meas" data-k="meas" type="text" placeholder=" " value="${esc(d.meas)}"><span>${esc(t('measurements'))}</span></label>
        ${textField('c_origFlow', t('originalFlow'), num(d.origFlow, 4), 'data-k="origFlow"')}
        <output id="exactOut"></output></div>
      <div class="sub-card"><h4 class="title-small">${icon('visibility')} ${esc(t('visualMethod'))}</h4>${studioRow('flowRate')}
        <div class="triple two">${textField('c_ff', t('filamentFlow'), num(d.ff, 4), 'data-k="ff"')}${textField('c_of', t('objectFlow'), d.of === '' ? '' : num(d.of, 4), 'data-k="of"')}</div>
        <output id="visualOut"></output></div>
      ${field('flow', t('flowResult'))}`,
    pa: () => `<p>${esc(t('stepPaHelp'))}</p>${studioRow('pa')}
      <h4 class="label-large">${esc(t('recommended'))}</h4>${rangeTable([['K', num(plan.pa.start, 3), num(plan.pa.end, 3), num(plan.pa.step, 3)]])}
      ${plan.pa.typical ? `<p class="note">${esc(t('typical'))}: ${num(plan.pa.typical[0], 3)} – ${num(plan.pa.typical[1], 3)}</p>` : ''}
      ${field('pa', t('paResult'))}`,
    mvs: () => `<p>${esc(t('stepMvsHelp'))}</p>${studioRow('mvs')}
      <h4 class="label-large">${esc(t('recommended'))}</h4>${rangeTable([['mm³/s', num(plan.mvs.start, 1), num(plan.mvs.end, 1), num(plan.mvs.step, 1)]])}
      ${plan.mvs.typical ? `<p class="note">${esc(t('typical'))}: ${num(plan.mvs.typical[0], 0)} – ${num(plan.mvs.typical[1], 0)} mm³/s · ${esc(t('ofMax'))} ${p.maxFlowMm3S} mm³/s</p>` : ''}
      ${textField('c_mh', t('measuredHeight'), d.mh === '' ? '' : num(d.mh, 2), 'data-k="mh"')}
      <output id="mvsOut"></output>
      ${field('mvs', t('mvsResult'))}`,
    retraction: () => `<p>${esc(t('stepRetractionHelp'))}</p>${studioRow('retraction')}
      <h4 class="label-large">${esc(t('recommended'))}</h4>${rangeTable([['mm', num(plan.retraction.start, 1), num(plan.retraction.end, 1), num(plan.retraction.step, 1)]])}
      ${field('retraction', t('retractionResult'))}`,
    summary: () => {
      const res = { temp: valOf('temp'), flow: valOf('flow'), pa: valOf('pa'), mvs: valOf('mvs'), retraction: valOf('retraction') };
      const review = reviewCalibration(s.printerId, mid, res);
      const vendor = d.vendor || 'Generic';
      const preset = buildStudioPreset({ printerId: s.printerId, materialId: mid, nozzle: nz, name: d.name || `${vendor} ${m.name}`, vendor, results: res, bedTemp: valOf('bed'), appVersion: VERSION });
      const row = (k, v) => `<div class="res"><span>${esc(k)}</span><strong>${v ?? '—'}</strong></div>`;
      return `<p>${esc(t('summaryHelp'))}</p>
        <div class="triple two">${textField('c_name', t('filamentName'), d.name, 'data-k="name" inputmode="text"')}${textField('c_vendor', t('vendor'), d.vendor, 'data-k="vendor" inputmode="text"')}</div>
        ${row(t('tempResult'), res.temp != null ? `${res.temp} °C` : null)}${row(t('bedResult'), valOf('bed') != null ? `${valOf('bed')} °C` : null)}
        ${row(t('flowResult'), res.flow != null ? num(res.flow, 4) : null)}${row(t('paResult'), res.pa != null ? num(res.pa, 4) : null)}
        ${row(t('mvsResult'), res.mvs != null ? num(res.mvs, 1) : null)}${row(t('retractionResult'), res.retraction != null ? num(res.retraction, 2) : null)}
        ${review.length ? issueList(review) : ''}
        <div class="actions">
          <button type="button" class="btn filled" id="saveProf">${icon('save')}${esc(t('saveProfile'))}</button>
          ${preset ? `<button type="button" class="btn tonal" id="dlPreset">${icon('download')}${esc(t('downloadPreset'))}</button>` : ''}
          <a class="btn text" href="#wizard">${icon('fact_check')}${esc(t('validateNow'))}</a>
        </div>
        ${preset ? `<div class="sub-card"><h4 class="title-small">${icon('upload_file')} ${esc(t('importHow'))}</h4><ol class="steps">
            <li>${esc(t('import1', { menu: L(STUDIO.menu.import) }))}</li>
            <li>${esc(t('import2', { name: preset.name, base: preset.inherits }))}</li>
            ${res.pa != null ? `<li>${esc(t('import3', { menu: L(STUDIO.menu.paSave) }))}</li>` : ''}</ol></div>`
          : `<div class="banner warn">${icon('warning')}${esc(t('noStudioProfile', { printer: s.printerId }))}</div>`}`;
    },
  };
  const titles = { temp: t('stepTemp'), flow: t('stepFlow'), pa: t('stepPa'), mvs: t('stepMvs'), retraction: t('stepRetraction'), summary: t('summary') };
  const doneOf = (k) => (k === 'summary' ? Boolean(saved) : valOf(k) != null);
  const summaryValue = (k) => ({ temp: valOf('temp') != null ? `${valOf('temp')} °C` : '', flow: valOf('flow') != null ? num(valOf('flow'), 3) : '', pa: valOf('pa') != null ? `K ${num(valOf('pa'), 3)}` : '', mvs: valOf('mvs') != null ? `${num(valOf('mvs'), 1)} mm³/s` : '', retraction: valOf('retraction') != null ? `${num(valOf('retraction'), 2)} mm` : '', summary: saved ? fmtDate(saved.date) : '' }[k]);

  const allProfiles = Object.entries(profiles()).filter(([k]) => k.startsWith(s.printerId + ':'));
  const nozzleSeg = `<div class="field-label">${esc(t('nozzleDiameter'))}</div><div class="segmented small" id="calNz">${p.nozzles.map((n) => `<label><input type="radio" name="calNz" value="${n}" ${nozzleKey(n) === nz ? 'checked' : ''}><span>${num(n, 1)}</span></label>`).join('')}</div>`;
  root.innerHTML = `
  ${pageHead(`${esc(t('navCalibration'))} · ${esc(m.name)} · ${esc(p.name)} · ${num(Number(nz), 1)} mm`, esc(t('calIntro')))}
  <div class="split cal-layout">
    <div>
      <div class="card">
        <label class="select-field"><select id="calMat">${matOpts}</select><span>${esc(t('material'))}</span></label>
        ${nozzleSeg}
        ${plan.nozzleNote ? `<p class="note">${icon('info')} ${esc(t('nozzleRangesNote'))}</p>` : ''}
        <div class="progress-row"><div class="linear"><div style="width:${(CAL_STEPS.filter(doneOf).length / CAL_STEPS.length) * 100}%"></div></div><span class="label-medium">${CAL_STEPS.filter(doneOf).length}/${CAL_STEPS.length}</span></div>
      </div>
      <div class="card">
        <h2 class="title-medium">${icon('bookmarks')} ${esc(t('savedProfiles'))}</h2>
        ${allProfiles.length ? `<ul class="profile-list">${allProfiles.map(([k, v]) => { const pk = parseProfKey(k); return `<li><span class="mat-dot"></span><div><strong>${esc(v.name || getMaterial(pk.mid)?.name)}</strong><small class="muted">${esc(getMaterial(pk.mid)?.name)} · ${esc(pk.nz)} mm · ${fmtDate(v.date)}</small></div>
          <button class="icon-btn" data-openprof="${esc(k)}" title="${esc(t('open'))}">${icon('edit')}</button><button class="icon-btn" data-delprof="${esc(k)}" title="${esc(t('delete'))}">${icon('delete')}</button></li>`; }).join('')}</ul>` : `<p class="muted">${esc(t('noProfiles'))}</p>`}
        <div class="actions"><button class="btn tonal small" id="bkExport">${icon('download')}${esc(t('backupExport'))}</button><label class="btn outlined small">${icon('upload')}${esc(t('backupImport'))}<input type="file" id="bkImport" accept="application/json,.json" hidden></label></div>
      </div>
    </div>
    <ol class="stepper">${CAL_STEPS.map((k, i) => `
      <li class="vstep ${d.open === k ? 'open' : ''} ${doneOf(k) ? 'done' : ''}" data-step="${k}">
        <button type="button" class="vstep-head" data-toggle="${k}"><span class="vstep-num">${doneOf(k) ? icon('check') : i + 1}</span><span class="vstep-title">${esc(titles[k])}</span><span class="vstep-val">${esc(summaryValue(k))}</span>${icon('expand_more', 'chev')}</button>
        <div class="vstep-body">${d.open === k ? stepBody[k]() : ''}</div>
      </li>`).join('')}</ol>
  </div>`;

  const rerender = () => { saveDraft(); viewCalibration(root); };
  $('#calMat', root).onchange = (e) => { setMaterial(e.target.value); state.wizard = null; viewCalibration(root); };
  $$('[data-toggle]', root).forEach((b) => b.onclick = () => { d.open = d.open === b.dataset.toggle ? '' : b.dataset.toggle; rerender(); });
  $$('[data-openprof]', root).forEach((b) => b.onclick = () => { const pk = parseProfKey(b.dataset.openprof); setNozzle(Number(pk.nz)); setMaterial(pk.mid); viewCalibration(root); });
  $$('[name=calNz]', root).forEach((r) => r.onchange = () => { setNozzle(Number(r.value)); state.wizard = null; viewCalibration(root); });
  $('#bkExport', root).onclick = exportBackup;
  $('#bkImport', root).onchange = (e) => importBackup(e.target.files[0], () => viewCalibration(root));
  $$('[data-delprof]', root).forEach((b) => b.onclick = () => { deleteProfile(b.dataset.delprof); viewCalibration(root); });

  const body = $('.vstep.open .vstep-body', root);
  if (!body) return;
  const computeHelpers = () => {
    const eo = $('#exactOut', body);
    if (eo) {
      const r = flowRateExact(String(d.meas).split(/[\s;]+/).map(parseNum).filter((v) => !Number.isNaN(v)), Number(d.origFlow), plan.flowRate.lineWidth);
      eo.innerHTML = r ? `<div class="res"><span>${esc(t('avgWidth'))}</span><strong>${num(r.averageWidth, 4)} mm</strong></div><div class="res"><span>${esc(t('newFlow'))}</span><strong>${num(r.newFlow, 4)} <button type="button" class="btn text small" data-use="flow" data-v="${r.newFlow}">${esc(t('useValue'))}</button></strong></div>` : '';
    }
    const vo = $('#visualOut', body);
    if (vo) {
      const r = flowRateVisual(Number(d.ff), Number(d.of));
      vo.innerHTML = r ? `<div class="res"><span>${esc(t('realFlow'))}</span><strong>${num(r, 4)} <button type="button" class="btn text small" data-use="flow" data-v="${r}">${esc(t('useValue'))}</button></strong></div>` : '';
    }
    const mo = $('#mvsOut', body);
    if (mo) {
      const r = d.mh === '' ? null : maxVolumetricSpeed(Number(d.mh), plan.mvs.start, plan.mvs.step);
      mo.innerHTML = r ? [['mvsMax', r.max], ['mvsStandard', r.standard], ['mvsSafe', r.safe]].map(([k, v]) => `<div class="res"><span>${esc(t(k))}</span><strong>${num(v, 1)} mm³/s <button type="button" class="btn text small" data-use="mvs" data-v="${Math.min(v, p.maxFlowMm3S)}">${esc(t('useValue'))}</button></strong></div>`).join('') : '';
    }
  };
  body.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const raw = e.target.value;
    d[k] = ['meas', 'name', 'vendor'].includes(k) ? raw : (Number.isNaN(parseNum(raw)) ? '' : parseNum(raw));
    saveDraft();
    computeHelpers();
  });
  body.addEventListener('change', (e) => { if (e.target.dataset.k && !['meas', 'name', 'vendor', 'origFlow', 'ff', 'of', 'mh'].includes(e.target.dataset.k)) rerender(); });
  body.addEventListener('click', (e) => {
    const u = e.target.closest('[data-use]');
    if (u) { d[u.dataset.use] = Number(u.dataset.v); rerender(); }
  });
  computeHelpers();
  const stl = $('#dlStl', body);
  if (stl) stl.onclick = () => download('flow-cube-20mm.stl', new Blob([cubeStl(20)], { type: 'model/stl' }));
  const sp = $('#saveProf', body);
  if (sp) sp.onclick = () => {
    const pick = (k) => (d[k] === '' ? null : Number(d[k]));
    saveProfile(s.printerId, mid, { name: d.name, vendor: d.vendor, temp: pick('temp'), bed: pick('bed'), flow: pick('flow'), pa: pick('pa'), mvs: pick('mvs'), retraction: pick('retraction') });
    state.wizard = null;
    snackbar(t('profileSaved'));
    viewCalibration(root);
  };
  const dp = $('#dlPreset', body);
  if (dp) dp.onclick = () => {
    const vendor = d.vendor || 'Generic';
    const res = { temp: valOf('temp'), flow: valOf('flow'), pa: valOf('pa'), mvs: valOf('mvs'), retraction: valOf('retraction') };
    const preset = buildStudioPreset({ printerId: s.printerId, materialId: mid, nozzle: nz, name: d.name || `${vendor} ${m.name}`, vendor, results: res, bedTemp: valOf('bed'), appVersion: VERSION });
    download(`${preset.name.replace(/[^\w.-]+/g, '_')}.json`, JSON.stringify(preset, null, 4), 'application/json');
  };
}

// ---------- Návody ----------
function viewGuides(root) {
  const s = setup();
  const g = GUIDES[s.guide];
  const steps = g.steps;
  const key = `guide:${s.key}`;
  const done = new Set(store.json(key + ':done', []));
  let idx = Math.min(Number(store.get(key + ':idx', 0)) || 0, steps.length - 1);
  const amsNote = s.printerId === 'H2S' ? `<p class="note">${icon('inventory')} ${esc(t(s.useAms ? 'guideWithAms' : 'guideNoAms'))}</p>${s.useHt ? `<p class="note">${icon('local_fire_department')} ${esc(t('guideHt'))} <a href="${AMS_HT.wikiUrl}/manual/unboxing-and-setup" target="_blank" rel="noopener">wiki.bambulab.com</a></p>` : ''}` : '';

  root.innerHTML = `
  ${pageHead(esc(L(g.title)), `${esc(g.source)} · <a href="${g.video}" target="_blank" rel="noopener">${icon('play_circle')} ${esc(t('watchVideo'))}</a>`)}
  ${amsNote}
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
          <button class="btn filled" id="gNext"></button>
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
    $('#gStep', root).textContent = t('stepOf', { n: idx + 1, total: steps.length }) + (st.ams ? ' · AMS 2 Pro' : '');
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
  const save = () => store.setJson(key + ':done', [...done]);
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
  const [res, pres] = await Promise.all([fetch('data/openprinttag.json'), fetch('data/filament-profiles.json').catch(() => null)]);
  if (!res.ok) throw new Error(res.status);
  const raw = await res.json();
  const profData = pres?.ok ? await pres.json() : null;
  const ix = Object.fromEntries(raw.fields.map((f, i) => [f, i]));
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
  DB.prof = profData;
  return DB;
}
// Odporúčané parametre (s označením zdroja) pre položku databázy a zvolenú tlačiareň – počíta sa až pri zobrazení.
function recFor(m, printerId = state.printerId) {
  m.rec ||= {};
  if (!m.rec[printerId]) {
    m.kbId ??= mapDbMaterial(m);
    m.src ??= profilesFor(m, DB?.prof);
    m.rec[printerId] = recommend(m, m.src, printerId, m.kbId ? dryingFor(m.kbId) : null);
  }
  return m.rec[printerId];
}
const OFFICIAL_KINDS = ['maker', 'official'];
function srcBadge(v, short = false) {
  if (!v) return '';
  const k = v.kind;
  const cls = OFFICIAL_KINDS.includes(k) ? 'official' : k === 'community' ? 'community' : 'typical';
  const ic = cls === 'official' ? 'verified' : cls === 'community' ? 'groups' : 'category';
  const title = `${t('src_' + k)} – ${v.from}`;
  return short ? `<span class="src-dot ${cls}" role="img" title="${esc(title)}" aria-label="${esc(title)}">${icon(ic)}</span>`
    : `<span class="src-badge ${cls}" title="${esc(v.from)}">${icon(ic)}${esc(t('src_' + k))}</span>`;
}
const fmtRange = (r, u) => (r ? `${r[0]}${r[1] != null && r[1] !== r[0] ? `–${r[1]}` : ''} ${u}` : '—');
const range = (a, b, u) => (a || b ? `${a ?? '?'}${b && b !== a ? `–${b}` : ''} ${u}` : '—');
const mid5 = (a, b, fb) => (a && b ? Math.round((a + b) / 10) * 5 : a || b || fb);

function viewMaterials(root) {
  const f = store.json('dbFilter', { q: '', brand: '', type: '', compat: false, ams: false });
  const s = setup();
  root.innerHTML = `
  ${pageHead(esc(t('dbTitle')), esc(t('dbIntro')))}
  <div class="card filters">
    <label class="text-field search">${icon('search')}<input id="q" type="search" placeholder=" " value="${esc(f.q)}"><span>${esc(t('searchMaterials'))}</span></label>
    <label class="select-field"><select id="fBrand"><option value="">${esc(t('allBrands'))}</option></select><span>${esc(t('brand'))}</span></label>
    <label class="select-field"><select id="fType"><option value="">${esc(t('allTypes'))}</option></select><span>${esc(t('type'))}</span></label>
    <div class="chip-row">
      <label class="chip filter"><input type="checkbox" id="fCompat" ${f.compat ? 'checked' : ''}>${icon('check')}${esc(t('onlyCompatible'))} · ${esc(setupLabel())}</label>
      ${s.useAms ? `<label class="chip filter"><input type="checkbox" id="fAms" ${f.ams ? 'checked' : ''}>${icon('check')}${esc(t('onlyAmsOk'))}</label>` : ''}
      <label class="chip filter"><input type="checkbox" id="fOfficial" ${f.official ? 'checked' : ''}>${icon('check')}${esc(t('onlyOfficial'))}</label>
    </div>
  </div>
  <p class="src-legend note">${esc(t('srcLegend'))} ${srcBadge({ kind: 'maker', from: 'OpenPrintTag' })} ${srcBadge({ kind: 'official', from: 'Bambu Studio' })} ${srcBadge({ kind: 'generic', from: 'Bambu Studio' })} ${srcBadge({ kind: 'community', from: 'OrcaSlicer / SpoolmanDB' })}</p>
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
    Object.assign(f, { q: $('#q', root).value.trim(), brand: $('#fBrand', root).value, type: $('#fType', root).value, compat: $('#fCompat', root).checked, ams: Boolean($('#fAms', root)?.checked), official: $('#fOfficial', root).checked });
    store.setJson('dbFilter', f);
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    filtered = DB.items.filter((m) => (!f.brand || m.brandSlug === f.brand) && (!f.type || m.type === f.type) && words.every((w) => m.search.includes(w)));
    if (f.compat) filtered = filtered.filter((m) => dbCompatibility(m, s).status !== 'error');
    if (f.ams && s.useAms) filtered = filtered.filter((m) => dbCompatibility(m, s, { useAms: true }).status === 'ok');
    if (f.official) filtered = filtered.filter((m) => OFFICIAL_KINDS.includes(recFor(m).nozzle?.kind));
    limit = 60;
    $('#dbMeta', root).textContent = `${num(filtered.length, 0)} ${t('resultsCount')} · ${DB.brands.length} ${t('brandsCount')} · ${num(DB.items.length, 0)} ${t('materialsCount')} · ${t('dbUpdated')}: ${(DB.meta.lastModified || '').slice(0, 10)}`;
    draw();
  }
  function draw() {
    list.innerHTML = filtered.slice(0, limit).map((m, i) => {
      const c = dbCompatibility(m, s);
      const r = recFor(m);
      const photo = m.photo ? `https://files.openprinttag.org/${[m.brandSlug, m.slug, m.photo].map((x) => encodeURIComponent(x)).join('/')}` : '';
      return `<article class="mat-card" data-i="${i}">
        <div class="mat-visual" style="--swatch:${safeColor(m.color)}">${photo ? `<img src="${esc(photo)}" alt="" loading="lazy" data-hide-on-error>` : ''}</div>
        <div class="mat-info">
          <span class="label-medium muted">${esc(m.brand)}</span>
          <h3 class="title-small">${esc(m.name)}</h3>
          <div class="chip-row tight"><span class="chip small">${esc(m.type)}</span><span class="chip small compat ${c.status}">${icon(c.status === 'ok' ? 'check' : c.status === 'warning' ? 'warning' : 'block')}${esc(t('compat_' + c.status))}</span></div>
          <dl class="mat-specs">
            <dt>${icon('device_thermostat')}</dt><dd>${fmtRange(r.nozzle?.value, '°C')} ${srcBadge(r.nozzle, true)}</dd>
            <dt>${icon('heat')}</dt><dd>${fmtRange(r.bed?.value, '°C')} ${srcBadge(r.bed, true)}</dd>
            ${r.dry ? `<dt>${icon('local_fire_department')}</dt><dd>${esc(t('dryShort'))} ${r.dry.value.t} °C${r.dry.value.h ? ` / ${r.dry.value.h} h` : ''} ${srcBadge(r.dry, true)}</dd>` : ''}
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
    const det = $('.mat-detail', card);
    if (!det.hidden) { det.hidden = true; card.classList.remove('open'); return; }
    const c = dbCompatibility(m, s);
    const extra = [
      m.cMin || m.cMax ? `${t('chamberShort')}: ${range(m.cMin, m.cMax, '°C')}` : '',
      m.density ? `${t('density')}: ${num(m.density, 2)} g/cm³` : '',
      m.shoreA ? `${t('hardness')}: ${m.shoreA}A` : m.shoreD ? `${t('hardness')}: ${m.shoreD}D` : '',
      m.diam ? `⌀ ${m.diam.map((x) => num(x, 2)).join(' / ')} mm` : '',
    ].filter(Boolean);
    const r = recFor(m);
    const row = (label, val, v) => (v ? `<tr><th scope="row">${esc(label)}</th><td>${val}</td><td>${srcBadge(v)}</td></tr>` : '');
    const plates = r.plates ? Object.entries(r.plates.value).map(([k, x]) => `${esc(t('plate_' + k))} ${x} °C`).join(' · ') : '';
    const dry = r.dry?.value;
    const dryVal = !dry ? '' : dry.ams2pro
      ? [[s.useHt ? 'AMS HT' : '', dry.amsHt], ['AMS 2 Pro', dry.ams2pro], [t('dryOven'), { t: dry.t, h: dry.h }], [s.useHt ? '' : 'AMS HT', dry.amsHt]]
        .filter(([l]) => l).map(([l, v]) => `${esc(l)}: ${v.t} °C / ${v.h} h${v.partial ? ' ⚠' : ''}`).join('<br>')
      : `${dry.t} °C${dry.h ? ` / ${dry.h} h` : ''}`;
    const params = `<table class="param-table"><caption>${esc(t('paramsFor', { printer: s.printerId }))}</caption><tbody>
      ${row(t('pNozzleRange'), fmtRange(r.nozzle?.value, '°C'), r.nozzle)}
      ${row(t('pNozzle'), r.temp ? `${r.temp.value} °C` : '', r.temp)}
      ${row(t('pBed'), fmtRange(r.bed?.value, '°C'), r.bed)}
      ${row(t('pPlates'), plates, r.plates)}
      ${row(t('chamberShort'), fmtRange(r.chamber?.value, '°C'), r.chamber)}
      ${row(t('pMvs'), r.mvs ? `${r.mvs.value} mm³/s` : '', r.mvs)}
      ${row(t('pFlow'), r.flow ? num(r.flow.value, 3) : '', r.flow)}
      ${row(t('pFan'), r.fan ? fmtRange(r.fan.value, '%') : '', r.fan)}
      ${row(t('pSoft'), r.soft ? `${r.soft.value} °C` : '', r.soft)}
      ${row(t('density'), r.density ? `${num(r.density.value, 2)} g/cm³` : '', r.density)}
      ${row(t('pDry'), dryVal, r.dry)}
    </tbody></table>
    ${!OFFICIAL_KINDS.includes(r.nozzle?.kind) ? `<p class="banner warn">${icon('groups')}<span>${esc(t('noOfficialNote'))}</span></p>` : ''}`;
    det.innerHTML = `
      ${params}
      ${extra.length ? `<p class="body-small">${extra.map(esc).join(' · ')}</p>` : ''}
      ${m.tags.length ? `<div class="chip-row tight">${m.tags.map((x) => `<span class="chip small">${esc(x.replace(/_/g, ' '))}</span>`).join('')}</div>` : ''}
      ${c.issues.length ? `<ul class="issues compact">${c.issues.map((i) => `<li class="issue ${i.level}">${esc(issueText(i))}</li>`).join('')}</ul>` : ''}
      <div class="actions">
        ${c.kbId ? `<button class="btn filled small" data-use>${icon('fact_check')}${esc(t('useInWizard'))}</button><button class="btn tonal small" data-cal>${icon('tune')}${esc(t('calibrateThis'))}</button>${studioProfile(c.kbId, s.printerId, state.nozzle) ? `<button class="btn tonal small" data-preset>${icon('upload_file')}${esc(t('presetFromDb'))}</button>` : ''}` : ''}
        <button class="btn outlined small" data-stock>${icon('add_box')}${esc(t('addToStock'))}</button>
        ${safeHttps(m.url) ? `<a class="btn text small" href="${esc(safeHttps(m.url))}" target="_blank" rel="noopener noreferrer">${icon('open_in_new')}${esc(t('productPage'))}</a>` : ''}
        <a class="btn text small" href="https://github.com/OpenPrintTag/openprinttag-database/blob/main/data/materials/${esc(m.brandSlug)}/${esc(m.slug)}.yaml" target="_blank" rel="noopener">${icon('code')}${esc(t('openSource'))}</a>
      </div>`;
    det.hidden = false;
    card.classList.add('open');
    const kb = c.kbId && getMaterial(c.kbId);
    const use = $('[data-use]', det);
    if (use) use.onclick = () => {
      setMaterial(c.kbId);
      const rn = r.nozzle?.value; const rb = r.bed?.value;
      state.wizard = { ...wizardDefaults(), nozzleTempC: r.temp?.value || mid5(rn?.[0], rn?.[1], (kb.nozzle[0] + kb.nozzle[1]) / 2), bedTempC: mid5(rb?.[0], rb?.[1], (kb.bed[0] + kb.bed[1]) / 2) };
      state.prefillNote = t('appliedFromDb', { name: `${m.brand} ${m.name}` });
      location.hash = '#wizard';
    };
    const pb = $('[data-preset]', det);
    if (pb) pb.onclick = () => {
      const name = m.name.toLowerCase().startsWith(m.brand.toLowerCase()) ? m.name : `${m.brand} ${m.name}`;
      const preset = buildStudioPreset({ printerId: s.printerId, materialId: c.kbId, nozzle: state.nozzle, name, vendor: m.brand,
        results: { temp: r.temp?.value || (r.nozzle ? mid5(r.nozzle.value[0], r.nozzle.value[1], null) : null), flow: r.flow?.kind === 'official' ? r.flow.value : null, mvs: r.mvs?.kind === 'official' ? r.mvs.value : null },
        bedTemp: r.bed ? mid5(r.bed.value[0], r.bed.value[1], null) : null, appVersion: VERSION });
      preset.filament_notes += `\nOpenPrintTag: ${m.brandSlug}/${m.slug}` + (r.nozzle ? `\n${t('src_' + r.nozzle.kind)}: ${r.nozzle.from}` : '');
      download(`${preset.name.replace(/[^\w.-]+/g, '_')}.json`, JSON.stringify(preset, null, 4), 'application/json');
      snackbar(t('presetDownloaded', { menu: L(STUDIO.menu.import) }));
    };
    $('[data-stock]', det).onclick = () => {
      addSpool({ source: 'db', brand: m.brand, name: m.name, type: m.type, kbId: c.kbId, color: m.color, weight: 1000, remaining: 1000, diameter: (m.diam || [1.75])[0], density: m.density, tMin: m.tMin, tMax: m.tMax, tags: m.tags, shoreA: m.shoreA });
      snackbar(t('spoolAdded'));
    };
    const calb = $('[data-cal]', det);
    if (calb) calb.onclick = () => {
      setMaterial(c.kbId);
      const key = `calDraft:${s.printerId}:${nozzleKey(state.nozzle)}:${c.kbId}`;
      const draft = store.json(key, {});
      store.setJson(key, { ...draft, name: m.name.startsWith(m.brand) ? m.name : `${m.brand} ${m.name}`, vendor: m.brand, temp: draft.temp ?? mid5(m.tMin, m.tMax, ''), bed: draft.bed ?? mid5(m.bMin, m.bMax, ''), open: 'temp' });
      location.hash = '#calibration';
    };
  });
  let timer;
  $('#q', root).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => DB && apply(), 200); });
  for (const id of ['#fBrand', '#fType', '#fCompat', '#fAms', '#fOfficial']) $(id, root)?.addEventListener('change', () => DB && apply());
  $('#dbMore', root).addEventListener('click', () => { limit += 60; draw(); });
}

// ---------- Riešenie problémov ----------
function viewTroubleshoot(root) {
  const f = store.json('tsFilter', { q: '', cat: '' });
  const open = store.get('tsOpen', '');
  const stepName = { temp: 'stepTemp', flow: 'stepFlow', pa: 'stepPa', mvs: 'stepMvs', retraction: 'stepRetraction' };
  const m = getMaterial(state.materialId);
  const prof = profileFor(state.printerId, m.id);
  const matHint = `<p class="banner">${icon('texture')}<span>${esc(t('tsForMaterial', { material: m.name, min: m.nozzle[0], max: Math.min(m.nozzle[1], printer().maxNozzleTempC), bmin: m.bed[0], bmax: Math.min(m.bed[1], printer().maxBedTempC), cal: prof?.temp ? t('tsCalibrated', { temp: prof.temp }) : '' }))}</span></p>`;

  if (open) {
    const pr = PROBLEMS.find((x) => x.id === open);
    if (pr) {
      const videos = VIDEO_TIPS.filter((v) => v.problem === pr.id);
      root.innerHTML = `
      <button class="btn text" id="tsBack">${icon('arrow_back')}${esc(t('tsBack'))}</button>
      <div class="ts-detail">
        <div class="ts-compare">
          <figure class="ts-fig bad"><div class="ts-art">${pr.art.bad}</div><figcaption>${icon('close')} ${esc(t('tsBad'))}</figcaption></figure>
          <figure class="ts-fig good"><div class="ts-art">${pr.art.good}</div><figcaption>${icon('check')} ${esc(t('tsGood'))}</figcaption></figure>
        </div>
        <div>
          <span class="label-large accent">${esc(L(TS_CATEGORIES[pr.cat]))}</span>
          <h1 class="headline">${esc(L(pr.title))}</h1>
          <h2 class="title-small">${esc(t('tsSymptom'))}</h2><p>${esc(L(pr.symptom))}</p>
          <h2 class="title-small">${esc(t('tsCauses'))}</h2><ul class="bullets">${L(pr.causes).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
          <div class="actions">
            ${pr.cal ? `<button class="btn filled small" id="tsCal">${icon('tune')}${esc(t('tsRunCal', { step: t(stepName[pr.cal]) }))}</button>` : ''}
            ${pr.glossary ? `<button class="btn tonal small" id="tsGloss">${icon('local_library')}${esc(t('tsGlossary'))}</button>` : ''}
            ${videos.map((v) => `<a class="btn outlined small" href="${v.url}" target="_blank" rel="noopener">${icon('smart_display')}${esc(v.author)}</a>`).join('')}
          </div>
        </div>
      </div>
      ${matHint}
      <section class="card">
        <h2 class="title-medium">${icon('build')} ${esc(t('tsFixes'))}</h2>
        <p class="note">${esc(t('tsOrder'))}</p>
        <ol class="fix-list">${pr.fixes.map((x) => `
          <li><span class="chip small where ${x.where}">${esc(L(WHERE[x.where]))}</span>
            <div><span class="label-medium muted">${esc(L(x.path))}</span><strong>${esc(L(x.param))}</strong>${x.key ? ` <code>${esc(x.key)}</code>` : ''}<p>${esc(L(x.change))}</p></div></li>`).join('')}</ol>
        <p class="note">${icon('info')} ${esc(t('tsParamNote'))}</p>
      </section>`;
      $('#tsBack', root).onclick = () => { store.set('tsOpen', ''); viewTroubleshoot(root); window.scrollTo(0, 0); };
      const c = $('#tsCal', root);
      if (c) c.onclick = () => { const k = `calDraft:${state.printerId}:${nozzleKey(state.nozzle)}:${state.materialId}`; store.setJson(k, { ...store.json(k, {}), open: pr.cal }); location.hash = '#calibration'; };
      const g = $('#tsGloss', root);
      if (g) g.onclick = () => { state.glossaryQuery = pr.glossary; location.hash = '#glossary'; };
      return;
    }
  }

  root.innerHTML = `
  ${pageHead(esc(t('navTroubleshoot')), esc(t('tsIntro')))}
  <div class="card filters">
    <label class="text-field search">${icon('search')}<input id="tsq" type="search" placeholder=" " value="${esc(f.q)}"><span>${esc(t('tsSearch'))}</span></label>
    <div class="chip-row" id="tsCats">
      <button class="chip filter-btn ${!f.cat ? 'selected' : ''}" data-c="">${esc(t('all'))}</button>
      ${Object.entries(TS_CATEGORIES).map(([k, v]) => `<button class="chip filter-btn ${f.cat === k ? 'selected' : ''}" data-c="${k}">${esc(L(v))}</button>`).join('')}
    </div>
  </div>
  <div id="tsGrid" class="ts-grid"></div>
  <section class="card"><h2 class="title-medium">${icon('smart_display')} ${esc(t('tsVideos'))}</h2>
    <ul class="link-list">${VIDEO_TIPS.map((v) => `<li><a href="${v.url}" target="_blank" rel="noopener">${esc(v.title)}</a> – ${esc(v.author)}${v.problem ? ` <span class="muted">(${esc(t('tsVideoFor', { title: L(PROBLEMS.find((p) => p.id === v.problem).title) }))})</span>` : ''}</li>`).join('')}</ul></section>`;

  const draw = () => {
    const q = f.q.toLowerCase();
    const items = PROBLEMS.filter((p) => (!f.cat || p.cat === f.cat) && (!q || `${p.id} ${p.title.sk} ${p.title.en} ${p.symptom.sk} ${p.symptom.en}`.toLowerCase().includes(q)));
    $('#tsGrid', root).innerHTML = items.map((p) => `
      <button class="ts-card" data-p="${p.id}">
        <span class="ts-art small">${p.art.bad}</span>
        <span class="ts-card-text"><span class="label-medium accent">${esc(L(TS_CATEGORIES[p.cat]))}</span><strong>${esc(L(p.title))}</strong><small>${esc(L(p.symptom))}</small></span>
      </button>`).join('');
  };
  $('#tsq', root).addEventListener('input', (e) => { f.q = e.target.value; store.setJson('tsFilter', f); draw(); });
  $('#tsCats', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    f.cat = b.dataset.c;
    store.setJson('tsFilter', f);
    $$('#tsCats .chip', root).forEach((x) => x.classList.toggle('selected', x === b));
    draw();
  });
  $('#tsGrid', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (b) { store.set('tsOpen', b.dataset.p); viewTroubleshoot(root); window.scrollTo(0, 0); }
  });
  draw();
}

// ---------- Nástroje: náklady, sušenie, sklad cievok, záloha a synchronizácia ----------
const spools = () => store.json('spools', []);
const saveSpools = (list) => store.setJson('spools', list);
function addSpool(sp) {
  const list = spools();
  list.unshift({ id: (crypto.randomUUID?.() || String(Date.now())), added: today(), dried: null, location: '', ...sp });
  saveSpools(list);
}
const kbIdForSpool = (sp) => mapDbMaterial({ type: sp.type, name: sp.name, tags: sp.tags || [], shoreA: sp.shoreA });
const dryText = (d, acc, useHt = false) => {
  if (!d) return t('dryNotInTable');
  if (useHt && d.amsHt) return `${t('dryAmsHt')} ${d.amsHt.t} °C / ${d.amsHt.h} h${d.amsHt.partial ? ' ⚠' : ''}`;
  const a = acc?.id === 'AMS_2_PRO' ? `${t('dryAms2')} ${d.ams2pro.t} °C / ${d.ams2pro.h} h${d.ams2pro.partial ? ' ⚠' : ''}` : `${t('dryOven')} ${d.oven.t} °C / ${d.oven.h} h`;
  return a;
};
let nfcStop = null;

function viewTools(root) {
  const tab = store.get('toolsTab', 'cost');
  const tabs = [['cost', 'calculate', 'tabCost'], ['drying', 'local_fire_department', 'tabDrying'], ['spools', 'album', 'tabSpools'], ['sync', 'sync', 'tabSync']];
  root.innerHTML = `
  ${pageHead(esc(t('navTools')), esc(t('toolsIntro')))}
  <div class="dev-tabs" role="tablist">${tabs.map(([k, ic, l]) => `<button role="tab" aria-selected="${k === tab}" class="dev-tab icon ${k === tab ? 'active' : ''}" data-tab="${k}">${icon(ic)}<span>${esc(t(l))}</span></button>`).join('')}</div>
  <div id="toolBody"></div>`;
  $$('[data-tab]', root).forEach((b) => b.onclick = () => { if (nfcStop) { nfcStop(); nfcStop = null; } store.set('toolsTab', b.dataset.tab); viewTools(root); });
  ({ cost: toolCost, drying: toolDrying, spools: toolSpools, sync: toolSync })[tab]($('#toolBody', root));
}

function toolCost(el) {
  const def = { grams: 50, meters: '', pricePerKg: 25, hours: 3, powerW: state.printerId === 'H2S' ? 300 : 150, kwhPrice: 0.2, wastePct: setup().useAms ? 10 : 2, extraPerHour: 0.05, qty: 1, markupPct: 0, spool: '' };
  const c = { ...def, ...store.json('costSettings', {}) };
  const list = spools();
  const F = (id, label, val, hint = '') => `${textField('k_' + id, label, val === '' ? '' : num(val, 3), `data-k="${id}"`)}${hint ? `<p class="note">${esc(hint)}</p>` : ''}`;
  el.innerHTML = `<div class="split">
    <form class="card" id="costForm" autocomplete="off">
      <h2 class="title-medium">${icon('calculate')} ${esc(t('costTitle'))}</h2>
      <label class="select-field"><select id="k_spool" data-k="spool"><option value="">${esc(t('costNoSpool'))}</option>${list.map((s) => `<option value="${esc(s.id)}" ${s.id === c.spool ? 'selected' : ''}>${esc(`${s.brand} ${s.name}`.trim())} (${s.remaining ?? '?'} g)</option>`).join('')}</select><span>${esc(t('costFromSpool'))}</span></label>
      <div class="triple two">${F('grams', t('costWeight'), c.grams)}${F('meters', t('costLength'), c.meters)}</div>
      <div class="triple two">${F('pricePerKg', t('costPrice'), c.pricePerKg)}${F('hours', t('costHours'), c.hours)}</div>
      <div class="triple two">${F('powerW', t('costPower'), c.powerW)}${F('kwhPrice', t('costKwh'), c.kwhPrice)}</div>
      <p class="note">${esc(t('costPowerHint'))}</p>
      <div class="triple">${F('wastePct', t('costWaste'), c.wastePct)}${F('extraPerHour', t('costWear'), c.extraPerHour)}${F('qty', t('costQty'), c.qty)}</div>
      ${F('markupPct', t('costMarkup'), c.markupPct)}
    </form>
    <section class="card" id="costOut" aria-live="polite"></section></div>`;
  const form = $('#costForm', el);
  const run = () => {
    for (const inp of $$('[data-k]', form)) c[inp.dataset.k] = inp.dataset.k === 'spool' ? inp.value : (Number.isNaN(parseNum(inp.value)) ? '' : parseNum(inp.value));
    const sp = list.find((s) => s.id === c.spool);
    let grams = Number(c.grams) || 0;
    if (c.meters) grams = gramsFromLength(Number(c.meters), sp?.diameter || 1.75, sp?.density || getMaterial(kbIdForSpool(sp || {}) || 'PLA')?.density || 1.24);
    if (sp?.price && !c.pricePerKg) c.pricePerKg = sp.price;
    store.setJson('costSettings', c);
    const r = costEstimate({ ...c, grams });
    const row = (k, v) => `<div class="res"><span>${esc(t(k))}</span><strong>${v}</strong></div>`;
    const eur = (v) => `${num(v, 2)} €`;
    $('#costOut', el).innerHTML = `<h2 class="title-medium">${icon('receipt_long')} ${esc(t('costTotal'))}</h2>
      <p class="display">${eur(r.total)}</p>
      ${row('costMaterial', `${eur(r.material)} · ${r.gramsWithWaste} g`)}${row('costEnergy', `${eur(r.energy)} · ${num(r.kwh, 2)} kWh`)}${row('costWearRes', eur(r.wear))}${row('costPerPiece', eur(r.perPiece))}
      ${sp ? `<div class="actions"><button class="btn tonal" id="costDeduct">${icon('remove_circle')}${esc(t('costDeduct', { g: r.gramsWithWaste }))}</button></div>` : ''}`;
    const d = $('#costDeduct', el);
    if (d) d.onclick = () => {
      const all = spools(); const s = all.find((x) => x.id === sp.id);
      s.remaining = Math.max(0, (s.remaining ?? s.weight ?? 0) - r.gramsWithWaste);
      saveSpools(all); snackbar(t('costDeducted', { g: r.gramsWithWaste })); toolCost(el);
    };
  };
  form.addEventListener('input', run);
  form.addEventListener('change', run);
  form.addEventListener('submit', (e) => e.preventDefault());
  run();
}

function toolDrying(el) {
  const s = setup();
  const acc = s.useAms ? s.accessory : null;
  const enclosed = PRINTERS[state.printerId].enclosed;
  const cell = (v) => (v ? `${v.t} °C · ${v.h} h${v.partial ? ' ⚠' : ''}` : '—');
  const rows = MATERIALS.map((m) => ({ m, d: dryingFor(m.id) }));
  el.innerHTML = `<section class="card">
    <h2 class="title-medium">${icon('local_fire_department')} ${esc(t('dryTitle'))}</h2>
    <p class="note">${esc(t('dryIntro'))}</p>
    <div class="banner">${icon('print')}<span><strong>${esc(t('dryForSetup'))}:</strong> ${esc([acc?.id === 'AMS_2_PRO' ? 'AMS 2 Pro – max. 65 °C' : acc?.id === 'AMS_LITE' ? t('dryAmsLite') : '', s.useHt ? 'AMS HT – max. 85 °C' : ''].filter(Boolean).join(' · '))} ${esc(enclosed ? '' : t('dryBedA1'))}</span></div>
    ${s.useHt ? `<p class="banner">${icon('power')}<span>${esc(t('htDryHow'))}</span></p>` : ''}
    <div class="table-wrap"><table class="dry-table">
      <thead><tr><th>${esc(t('material'))}</th><th></th><th>${esc(t('dryAms2'))}</th><th>${esc(t('dryAmsHt'))}</th><th>${esc(t('dryOven'))}</th>${enclosed ? `<th>${esc(t('dryBed'))}</th>` : ''}</tr></thead>
      <tbody>${rows.map(({ m, d }) => `<tr class="${m.id === state.materialId ? 'hl' : ''}"><th>${esc(m.name)}</th>${d
        ? `<td><span class="chip small ${d.need === 'required' ? 'compat error' : 'compat warning'}">${esc(t('dryNeed_' + d.need))}</span></td><td class="${acc?.id === 'AMS_2_PRO' ? 'hl-col' : ''}">${cell(d.ams2pro)}</td><td class="${s.useHt ? 'hl-col' : ''}">${cell(d.amsHt)}</td><td>${cell(d.oven)}</td>${enclosed ? `<td>${cell(d.heatbed)}</td>` : ''}`
        : `<td colspan="${enclosed ? 5 : 4}" class="muted">${esc(t('dryNotInTable'))}</td>`}</tr>`).join('')}</tbody>
    </table></div>
    <p class="note"><a href="${DRYING_SOURCE}" target="_blank" rel="noopener">${esc(t('drySource'))}</a></p></section>`;
}

function toolSpools(el) {
  const list = spools();
  const total = list.reduce((a, s) => a + (s.remaining || 0), 0);
  const nfcOk = nfcSupported();
  el.innerHTML = `
  <section class="card">
    <div class="card-head"><h2 class="title-medium">${icon('album')} ${esc(t('spoolsTitle'))}</h2><span class="muted label-medium">${esc(t('spoolTotal', { n: list.length, kg: num(total / 1000, 2) }))}</span></div>
    <div class="actions">
      ${nfcOk ? `<button class="btn filled" id="nfcBtn">${icon('nfc')}${esc(t(nfcStop ? 'nfcStop' : 'nfcScan'))}</button>` : ''}
      <button class="btn tonal" id="spAddBtn">${icon('add')}${esc(t('spoolAdd'))}</button>
      <a class="btn outlined" href="#materials">${icon('inventory_2')}${esc(t('dbTitle'))}</a>
    </div>
    ${nfcOk ? `<p class="note" id="nfcHint">${esc(nfcStop ? t('nfcHint') : '')}</p>` : `<p class="note">${icon('info')} ${esc(t('nfcUnsupported'))}</p>`}
    <form id="spForm" class="sub-card" hidden autocomplete="off">
      <div class="triple two">${textField('s_brand', t('spoolBrand'), '', 'inputmode="text"')}${textField('s_name', t('spoolName'), '', 'inputmode="text"')}</div>
      <div class="triple">
        <label class="select-field"><select id="s_type">${MATERIALS.map((m) => `<option value="${m.id}" ${m.id === state.materialId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select><span>${esc(t('spoolType'))}</span></label>
        ${textField('s_weight', t('spoolWeight'), '1000')}
        <label class="text-field color"><input id="s_color" type="color" value="#00ae42"><span>${esc(t('spoolColor'))}</span></label>
      </div>
      ${textField('s_loc', t('spoolLocation'), '', 'inputmode="text"')}
      <button class="btn filled" type="submit">${icon('save')}${esc(t('spoolAdd'))}</button>
    </form>
  </section>
  ${list.length ? `<div class="spool-grid">${list.map((s) => {
    const kb = getMaterial(s.kbId || kbIdForSpool(s)) || null;
    const pct = s.weight ? Math.round(((s.remaining ?? s.weight) / s.weight) * 100) : null;
    const d = kb && dryingFor(kb.id);
    return `<article class="spool-card" data-id="${esc(s.id)}">
      <div class="spool-swatch" style="--swatch:${safeColor(s.color)}">${icon(s.source === 'nfc' ? 'nfc' : 'album')}</div>
      <div class="spool-info">
        <span class="label-medium muted">${esc(s.brand || '—')}${s.location ? ` · ${esc(s.location)}` : ''}</span>
        <strong>${esc(s.name || kb?.name || s.type)}</strong>
        <div class="chip-row tight"><span class="chip small">${esc(kb?.name || s.type || '?')}</span>${pct != null && pct < 15 ? `<span class="chip small compat warning">${esc(t('spoolLow'))}</span>` : ''}${s.dried ? `<span class="chip small">${icon('local_fire_department')}${fmtDate(s.dried)}</span>` : ''}</div>
        ${pct != null ? `<div class="gauge ${pct < 15 ? 'warn' : 'good'}"><div class="gauge-bar" style="width:${pct}%"></div></div><div class="gauge-legend"><strong>${s.remaining ?? s.weight} g</strong><span>${s.weight} g</span></div>` : ''}
        ${d ? `<p class="note">${esc(t('spoolDryInfo', { info: dryText(d, setup().useAms ? setup().accessory : null, setup().useHt) }))}</p>` : ''}
        <div class="actions">
          <label class="text-field mini"><input type="text" inputmode="decimal" placeholder=" " data-use="${esc(s.id)}"><span>${esc(t('spoolUse'))}</span></label>
          <button class="btn text small" data-dried="${esc(s.id)}">${icon('local_fire_department')}${esc(t('spoolMarkDried'))}</button>
          <button class="btn text small" data-empty="${esc(s.id)}">${icon('task_alt')}${esc(t('spoolEmptyIt'))}</button>
          <button class="icon-btn" data-del="${esc(s.id)}" aria-label="${esc(t('spoolDelete'))}">${icon('delete')}</button>
        </div>
      </div></article>`;
  }).join('')}</div>` : `<p class="muted">${esc(t('spoolsEmpty'))}</p>`}`;

  const form = $('#spForm', el);
  $('#spAddBtn', el).onclick = () => { form.hidden = !form.hidden; if (!form.hidden) $('#s_brand', el).focus(); };
  form.onsubmit = (e) => {
    e.preventDefault();
    const w = parseNum($('#s_weight', el).value) || 1000;
    const kbId = $('#s_type', el).value;
    addSpool({ source: 'manual', brand: $('#s_brand', el).value.trim(), name: $('#s_name', el).value.trim(), type: getMaterial(kbId).name, kbId, color: $('#s_color', el).value, weight: w, remaining: w, location: $('#s_loc', el).value.trim() });
    snackbar(t('spoolAdded'));
    toolSpools(el);
  };
  const nfcBtn = $('#nfcBtn', el);
  if (nfcBtn) nfcBtn.onclick = async () => {
    if (nfcStop) { nfcStop(); nfcStop = null; toolSpools(el); return; }
    try {
      nfcStop = await scanNfc((sp) => { addSpool({ ...sp, kbId: kbIdForSpool(sp) }); snackbar(t('nfcRead', { name: `${sp.brand} ${sp.name}` })); toolSpools(el); }, (err) => snackbar(t('nfcErr_' + err)));
      toolSpools(el);
    } catch { nfcStop = null; snackbar(t('nfcErr_denied')); }
  };
  const update = (id, fn) => { const all = spools(); const s = all.find((x) => x.id === id); if (s) fn(s, all); saveSpools(all); toolSpools(el); };
  $$('[data-dried]', el).forEach((b) => b.onclick = () => update(b.dataset.dried, (s) => { s.dried = today(); }));
  $$('[data-empty]', el).forEach((b) => b.onclick = () => {
    update(b.dataset.empty, (s, all) => { all.splice(all.indexOf(s), 1); });
    const c = store.json('maintCounters', {}); c.spools = (c.spools || 0) + 1; store.setJson('maintCounters', c);
  });
  $$('[data-del]', el).forEach((b) => b.onclick = () => update(b.dataset.del, (s, all) => { all.splice(all.indexOf(s), 1); }));
  $$('[data-use]', el).forEach((inp) => inp.onchange = () => {
    const g = parseNum(inp.value);
    if (!Number.isNaN(g)) update(inp.dataset.use, (s) => { s.remaining = Math.max(0, (s.remaining ?? s.weight ?? 0) - g); });
  });
}

function toolSync(el) {
  if (session) {
    el.innerHTML = `<div class="cols"><section class="card"><h2 class="title-medium">${icon('cloud_done')} ${esc(t('syncTitle'))}</h2>
      <p>${esc(t('syncAccountInfo', { space: spaceLabel() }))}</p>
      <div class="actions">${ACCOUNTS_UI ? `<a class="btn filled" href="#account">${icon('manage_accounts')}${esc(t('accountTitle'))}</a>` : ''}<button class="btn tonal" id="bkExport2">${icon('download')}${esc(t('backupExport'))}</button>
      <label class="btn outlined">${icon('upload')}${esc(t('backupImport'))}<input type="file" id="bkImport2" accept="application/json,.json" hidden></label></div></section></div>`;
    $('#bkExport2', el).onclick = exportBackup;
    $('#bkImport2', el).onchange = (e) => importBackup(e.target.files[0], () => { pushNow(); toolSync(el); });
    return;
  }
  const code = store.get('syncCode', '');
  const last = store.get('syncLast', '');
  el.innerHTML = `<div class="cols">
    <section class="card">
      <h2 class="title-medium">${icon('save')} ${esc(t('backupExport'))}</h2>
      <p>${esc(t('backupHelp'))}</p>
      <div class="actions"><button class="btn filled" id="bkExport2">${icon('download')}${esc(t('backupExport'))}</button>
        <label class="btn outlined">${icon('upload')}${esc(t('backupImport'))}<input type="file" id="bkImport2" accept="application/json,.json" hidden></label></div>
    </section>
    <section class="card">
      <h2 class="title-medium">${icon('cloud_sync')} ${esc(t('syncTitle'))}</h2>
      <p>${esc(t('syncHelp'))}</p>
      ${code ? `<div class="sync-code" aria-label="${esc(t('syncCode'))}">${esc(code)}</div><p class="note">${esc(t('syncKeep'))}</p>
        ${last ? `<p class="note">${esc(t('syncLast', { date: new Date(last).toLocaleString(getLang() === 'sk' ? 'sk-SK' : 'en-GB') }))}</p>` : ''}
        <div class="actions"><button class="btn filled" id="syPush">${icon('cloud_upload')}${esc(t('syncPush'))}</button><button class="btn tonal" id="syPull">${icon('cloud_download')}${esc(t('syncPull'))}</button><button class="btn text" id="syForget">${icon('link_off')}${esc(t('syncForget'))}</button></div>`
      : `<div class="actions"><button class="btn filled" id="syNew">${icon('key')}${esc(t('syncNew'))}</button></div>
        <form id="syForm" class="triple two" autocomplete="off">${textField('syCode', t('syncCode'), '', 'inputmode="text" autocapitalize="characters"')}<button class="btn tonal" type="submit">${icon('login')}${esc(t('syncUse'))}</button></form>`}
    </section></div>`;
  $('#bkExport2', el).onclick = exportBackup;
  $('#bkImport2', el).onchange = (e) => importBackup(e.target.files[0], () => toolSync(el));
  const setCode = (c) => { store.set('syncCode', c); toolSync(el); };
  $('#syNew', el)?.addEventListener('click', () => setCode(newSyncCode()));
  $('#syForm', el)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = $('#syCode', el).value;
    if (!validCode(c)) return snackbar(t('syncBadCode'));
    setCode(normalizeCode(c).match(/.{4}/g).join('-'));
  });
  $('#syForget', el)?.addEventListener('click', () => { store.set('syncCode', ''); store.set('syncLast', ''); toolSync(el); });
  $('#syPush', el)?.addEventListener('click', async () => {
    try {
      const updated = new Date().toISOString();
      const box = await encryptJson(code, backupData());
      const res = await fetch(`api/sync/${await syncId(code)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ box, updated, device: navigator.userAgent.match(/\(([^;)]+)/)?.[1] || '' }) });
      if (!res.ok) throw new Error(res.status);
      store.set('syncLast', updated); snackbar(t('syncPushed', { date: new Date(updated).toLocaleString(getLang() === 'sk' ? 'sk-SK' : 'en-GB') })); toolSync(el);
    } catch { snackbar(t('syncError')); }
  });
  $('#syPull', el)?.addEventListener('click', async () => {
    try {
      const res = await fetch(`api/sync/${await syncId(code)}`, { cache: 'no-store' });
      if (res.status === 404) return snackbar(t('syncNothing'));
      if (!res.ok) throw new Error(res.status);
      const rec = await res.json();
      restoreBackup(await decryptJson(code, rec.box));
      store.set('syncCode', code); store.set('syncLast', rec.updated);
      snackbar(t('syncPulled', { device: rec.device || '?', date: new Date(rec.updated).toLocaleString(getLang() === 'sk' ? 'sk-SK' : 'en-GB') }));
      renderShell();
    } catch { snackbar(t('syncError')); }
  });
}

// ---------- Účet: relácia, synchronizácia, prihlásenie ----------
let session = null; // { user, mode, space, teams }
let localMode = false;
let pushTimer = null;
let pullTimer = null;
let applyingRemote = false;
let syncState = 'idle'; // idle | syncing | ok | offline | error

// Profily (prihlásenie, účty, tímy) sú dočasne skryté: aplikácia sa otvorí rovno bez prihlasovacej obrazovky
// a bez stránky Účet. Kód ostáva – zapnutie späť = true. Už prihlásený používateľ ostáva prihlásený na pozadí
// (jeho dáta sa ďalej synchronizujú), nové prihlásenie sa však neponúka.
const ACCOUNTS_UI = false;
function setNamespace() { NS = session ? `u:${session.user.id}:${session.space.id}|` : ''; }
function setSession(me) {
  session = { ...me, via: me.via || session?.via };
  globalStore.set('auth', JSON.stringify(session));
  globalStore.set('localMode', '');
  localMode = false;
  setNamespace();
}
function clearSession() {
  session = null;
  globalStore.set('auth', '');
  setNamespace();
}
// Politika prevádzky: zdieľané dáta sa odosielajú v dávke 5 s po poslednej zmene, osobné nastavenia po 30 s;
// pri skrytí aplikácie sa všetko odošle naraz. Sťahovanie: pri otvorení, pri návrate do aplikácie (najskôr po MIN_PULL_*)
// a v pracovnom režime každých 5 min, kým je aplikácia viditeľná. Server pri nezmenených dátach odpovedá jediným dotazom.
const SHARED_DEBOUNCE = 5000;
const PERSONAL_DEBOUNCE = 30000;
const MIN_PULL_PRIVATE = 10 * 60 * 1000;
const MIN_PULL_WORK = 2 * 60 * 1000;
const WORK_POLL = 5 * 60 * 1000;
let pushDue = 0;
function onStoreWrite(k) {
  if (!session || applyingRemote) return;
  const delay = SHARED_KEYS.includes(k) ? SHARED_DEBOUNCE : isPersonalKey(k) ? PERSONAL_DEBOUNCE : 0;
  if (!delay) return;
  const due = Date.now() + delay;
  if (pushTimer && pushDue && pushDue <= due) return; // skorší naplánovaný push už beží
  clearTimeout(pushTimer);
  pushDue = due;
  pushTimer = setTimeout(() => pushNow(), delay);
}
function collectPersonal() {
  const out = {};
  for (const k of PERSONAL_KEYS) { const v = store.get(k, null); if (v != null && v !== '') out[k] = v; }
  for (let i = 0; i < localStorage.length; i++) {
    const full = localStorage.key(i);
    if (full && full.startsWith(NS)) { const k = full.slice(NS.length); if (isPersonalKey(k)) out[k] = localStorage.getItem(full); }
  }
  return out;
}
function setSyncState(s) { syncState = s; const el = $('#syncDot'); if (el) { el.dataset.state = s; el.title = t('sync_' + s); } }
function refreshSessionFrom(me) {
  if (!me || !session) return;
  const teams = session.teams;
  session = { ...me, teams: me.teams || teams, via: session.via };
  globalStore.set('auth', JSON.stringify(session));
}

async function pushNow({ keepalive = false } = {}) {
  if (!session) return;
  clearTimeout(pushTimer); pushTimer = null; pushDue = 0;
  const cur = readCollections((k) => store.get(k, null));
  const snap = store.json('sync:snap', {});
  const items = diffCollections(snap, cur);
  const mine = personalOverrides(collectPersonal(), store.json('sync:defaults', {}));
  const body = {};
  if (items.length) body.items = items;
  if (JSON.stringify(mine) !== store.get('sync:mine', '{}')) body.settings = mine;
  if (!Object.keys(body).length) return; // nič nové → žiadna požiadavka
  body.since = Number(store.get('sync:since', '0')) || 0;
  setSyncState('syncing');
  try {
    const r = await api('/api/data', { method: 'POST', body, keepalive });
    if (r.status === 401) return sessionExpired();
    if (!r.ok) return setSyncState('error');
    for (const it of items) {
      snap[it.coll] ||= {};
      if (it.data == null) delete snap[it.coll][it.key]; else snap[it.coll][it.key] = it.data;
    }
    store.setJson('sync:snap', snap);
    store.set('sync:mine', JSON.stringify(mine));
    // Nikto iný medzitým nič nezmenil → posuň značku, ďalšie stiahnutie bude „unchanged“.
    if (r.data.fresh) store.set('sync:since', String(r.data.now));
    setSyncState('ok');
  } catch { setSyncState('offline'); }
}

async function pullNow({ full = false, rerender = true } = {}) {
  if (!session) return;
  setSyncState('syncing');
  try {
    const since = full ? 0 : Number(store.get('sync:since', '0')) || 0;
    const r = await api(`/api/data?since=${since}`);
    store.set('sync:lastPull', String(Date.now()));
    if (r.status === 401) return sessionExpired();
    if (!r.ok) return setSyncState('error');
    refreshSessionFrom(r.data.me);
    if (r.data.unchanged) {
      store.set('sync:since', String(r.data.now));
      setSyncState('ok');
      if (pushTimer == null && JSON.stringify(personalOverrides(collectPersonal(), store.json('sync:defaults', {}))) !== store.get('sync:mine', '{}')) onStoreWrite('printer');
      return;
    }
    const before = JSON.stringify([readCollections((k) => store.get(k, null)), collectPersonal()]);
    const { cur, snap } = applyRemote(readCollections((k) => store.get(k, null)), store.json('sync:snap', {}), r.data.items);
    const { defaults, mine } = r.data.settings;
    const prevMine = store.json('sync:mine', {});
    const localPersonal = collectPersonal();
    applyingRemote = true;
    try {
      writeCollections((k, v) => store.set(k, v), cur);
      store.setJson('sync:snap', snap);
      // Osobné nastavenia: neodoslané lokálne zmeny ostávajú, inak platí server (predvolené + odchýlky).
      const localDirty = personalOverrides(localPersonal, store.json('sync:defaults', {}));
      const pendingKeys = Object.keys(localDirty).filter((k) => JSON.stringify(localDirty[k]) !== JSON.stringify(prevMine[k]));
      const eff = effectiveSettings(defaults, mine);
      for (const k of new Set([...Object.keys(eff), ...Object.keys(prevMine)])) {
        if (pendingKeys.includes(k) || !isPersonalKey(k)) continue;
        if (k in eff) store.set(k, eff[k]);
        else if (k in prevMine) { try { localStorage.removeItem(NS + k); } catch { /* */ } }
      }
      store.setJson('sync:defaults', defaults);
      store.set('sync:mine', JSON.stringify(mine));
      store.set('sync:since', String(r.data.now - 1));
    } finally { applyingRemote = false; }
    setSyncState('ok');
    const changed = before !== JSON.stringify([readCollections((k) => store.get(k, null)), collectPersonal()]);
    if (changed) {
      loadState();
      setLang(store.get('lang', getLang()));
      applyTheme(store.get('theme', ''));
      const typing = document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
      if (rerender && !typing && $('#auth').hidden) renderShell();
    }
    // Neodoslané lokálne zmeny (ak sú) sa odošlú podľa bežnej politiky – bez okamžitej požiadavky.
    if (diffCollections(store.json('sync:snap', {}), readCollections((k) => store.get(k, null))).length) onStoreWrite('spools');
  } catch { setSyncState('offline'); }
}
function maybePull() {
  if (!session || !navigator.onLine) return;
  const min = session.mode === 'work' ? MIN_PULL_WORK : MIN_PULL_PRIVATE;
  if (Date.now() - (Number(store.get('sync:lastPull', '0')) || 0) >= min) pullNow();
}
function startSyncLoop() {
  clearInterval(pullTimer);
  if (session?.mode === 'work') pullTimer = setInterval(() => { if (document.visibilityState === 'visible') pullNow(); }, WORK_POLL);
}
function sessionExpired() {
  clearSession();
  setSyncState('idle');
  snackbar(t('sessionExpired'));
  showAuth();
}

// Pri štarte sa relácia neoveruje samostatnou požiadavkou – overí ju prvé stiahnutie dát (401 → odhlásenie).
async function bootAuth() {
  localMode = globalStore.get('localMode', '') === '1';
  session = globalStore.json('auth', null);
  if (!ACCOUNTS_UI && !session) localMode = true;
  setNamespace();
}

async function enterApp({ full = false } = {}) {
  hideAuth();
  loadState();
  setLang(store.get('lang', getLang()));
  applyTheme(store.get('theme', ''));
  renderShell();
  // Po prihlásení plné stiahnutie; pri bežnom otvorení len ak od posledného stiahnutia uplynul interval (inak 0 požiadaviek).
  if (session) { if (full) await pullNow({ full }); else maybePull(); startSyncLoop(); }
}

// ---------- Prihlasovacia obrazovka ----------
const authErr = (code) => t('authErr_' + code) !== 'authErr_' + code ? t('authErr_' + code) : t('authErr_generic');

// Cloudflare Access: zisťuje sa len pri zobrazení prihlasovacej obrazovky (žiadna požiadavka navyše pri bežnom štarte).
let accessInfo;
async function loadAccessInfo() {
  if (accessInfo !== undefined) return accessInfo;
  try { const r = await api('/api/auth/access'); accessInfo = r.ok && r.data.enabled ? r.data : null; } catch { accessInfo = null; }
  return accessInfo;
}
function showAuth(opts = {}) {
  if (!ACCOUNTS_UI) { // profily sú skryté → rovno aplikácia (dáta v tomto zariadení)
    localMode = true;
    globalStore.set('localMode', '1');
    setNamespace();
    return enterApp();
  }
  const el = $('#auth');
  document.body.classList.add('auth-open');
  el.hidden = false;
  const st = { mode: opts.mode || 'private', action: opts.action || 'login', teamChoice: null, need: null, teams: [], ...opts };
  if (accessInfo === undefined) { el.innerHTML = `<div class="auth-card card"><p class="muted">${esc(t('dbLoading'))}</p></div>`; loadAccessInfo().then(() => showAuth(opts)); return; }
  if (accessInfo) return showAccessAuth(el, st);
  const draw = () => {
    const work = st.mode === 'work';
    const reg = st.action === 'register';
    el.innerHTML = `
    <div class="auth-card card" role="dialog" aria-labelledby="authTitle">
      <div class="auth-top"><img src="assets/logo.svg" alt="" width="48" height="48"><div><h1 id="authTitle" class="headline">${esc(t('appTitle'))}</h1><p class="muted">${esc(t('authSubtitle'))}</p></div>
        <button class="icon-btn text-btn" id="authLang" type="button">${getLang() === 'sk' ? 'EN' : 'SK'}</button></div>
      <div class="mode-pick" role="radiogroup" aria-label="${esc(t('authMode'))}">
        <label class="mode-card ${!work ? 'selected' : ''}"><input type="radio" name="amode" value="private" ${!work ? 'checked' : ''}>${icon('person')}<strong>${esc(t('modePrivate'))}</strong><small>${esc(t('modePrivateDesc'))}</small></label>
        <label class="mode-card ${work ? 'selected' : ''}"><input type="radio" name="amode" value="work" ${work ? 'checked' : ''}>${icon('groups')}<strong>${esc(t('modeWork'))}</strong><small>${esc(t('modeWorkDesc'))}</small></label>
      </div>
      <div class="segmented small auth-tabs" role="radiogroup"><label><input type="radio" name="aact" value="login" ${!reg ? 'checked' : ''}><span>${esc(t('authLogin'))}</span></label><label><input type="radio" name="aact" value="register" ${reg ? 'checked' : ''}><span>${esc(t('authRegister'))}</span></label></div>
      <form id="authForm" autocomplete="on" novalidate>
        ${reg ? `<label class="text-field"><input id="aName" name="name" type="text" autocomplete="name" placeholder=" " value="${esc(st.name || '')}"><span>${esc(t('authName'))}</span></label>` : ''}
        <label class="text-field"><input id="aEmail" name="email" type="email" autocomplete="username" required placeholder=" " value="${esc(st.email || '')}"><span>${esc(t('authEmail'))}</span></label>
        ${reg ? `<p class="banner">${icon('key')}<span>${esc(t('authGeneratedInfo'))}</span></p>`
          : `<label class="text-field"><input id="aPass" name="password" type="password" autocomplete="current-password" required placeholder=" "><span>${esc(t('authPassword'))}</span></label>`}
        ${st.info ? `<p class="banner ok-banner" role="status">${icon('mark_email_read')}<span>${esc(st.info)}</span></p>` : ''}
        ${work && (reg || st.need === 'no_team') ? `
          <div class="team-pick" role="radiogroup">
            <label class="check-row"><input type="radio" name="tchoice" value="create" ${st.teamChoice !== 'join' ? 'checked' : ''}> ${esc(t('teamCreate'))}</label>
            <label class="check-row"><input type="radio" name="tchoice" value="join" ${st.teamChoice === 'join' ? 'checked' : ''}> ${esc(t('teamJoin'))}</label>
          </div>
          ${st.teamChoice === 'join'
            ? `<label class="text-field"><input id="aInvite" type="text" autocapitalize="characters" placeholder=" " value="${esc(st.invite || '')}"><span>${esc(t('teamInvite'))}</span></label>`
            : `<label class="text-field"><input id="aTeam" type="text" placeholder=" " value="${esc(st.teamName || '')}"><span>${esc(t('teamName'))}</span></label>`}` : ''}
        ${work && !reg && st.need !== 'no_team' ? `<details class="auth-more"><summary>${esc(t('teamJoinAtLogin'))}</summary><label class="text-field"><input id="aInvite" type="text" autocapitalize="characters" placeholder=" " value="${esc(st.invite || '')}"><span>${esc(t('teamInvite'))}</span></label></details>` : ''}
        ${st.need === 'choose_team' ? `<p class="label-large">${esc(t('teamChoose'))}</p><div class="team-list">${st.teams.map((tm) => `<button type="button" class="btn tonal" data-team="${tm.id}">${icon('groups')}${esc(tm.name)}</button>`).join('')}</div>` : ''}
        <p class="auth-error" id="authError" role="alert">${esc(st.error || '')}</p>
        <button class="btn filled auth-submit" type="submit" ${st.busy ? 'disabled' : ''}>${icon(reg ? 'person_add' : 'login')}${esc(t(reg ? 'authRegisterSend' : 'authLogin'))}${st.busy ? ' …' : ''}</button>
        ${!reg ? `<button class="btn text small" id="authForgot" type="button">${icon('lock_reset')}${esc(t('authForgot'))}</button>` : ''}
      </form>
      <p class="note">${icon('lock')} ${esc(t('authPrivacy'))}</p>
      <button class="btn text" id="authLocal" type="button">${icon('phonelink_lock')}${esc(t('authLocal'))}</button>
    </div>`;
    $$('[name=amode]', el).forEach((r) => r.onchange = () => { keep(); st.mode = r.value; st.need = null; st.error = ''; draw(); });
    $$('[name=aact]', el).forEach((r) => r.onchange = () => { keep(); st.action = r.value; st.need = null; st.error = ''; draw(); });
    $$('[name=tchoice]', el).forEach((r) => r.onchange = () => { keep(); st.teamChoice = r.value; draw(); });
    $('#authLang', el).onclick = () => { keep(); setLang(getLang() === 'sk' ? 'en' : 'sk'); globalStore.set('lang', getLang()); draw(); };
    $('#authLocal', el).onclick = () => { globalStore.set('localMode', '1'); localMode = true; clearSession(); enterApp(); };
    $$('[data-team]', el).forEach((b) => b.onclick = () => submit({ spaceId: b.dataset.team }));
    const forgot = $('#authForgot', el);
    if (forgot) forgot.onclick = async () => {
      keep();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((st.email || '').trim())) { st.error = t('authErr_invalid_email'); st.info = ''; return draw(); }
      let r;
      try { r = await api('/api/auth/reset', { method: 'POST', body: { email: st.email } }); } catch { st.error = t('authErr_offline'); return draw(); }
      st.error = r.ok ? '' : authErr(r.data.error);
      st.info = r.ok ? t('authResetSent', { email: st.email.trim() }) : '';
      draw();
    };
    $('#authForm', el).onsubmit = (e) => { e.preventDefault(); submit(); };
    $('#aEmail', el)?.focus();
  };
  const keep = () => {
    st.email = $('#aEmail', el)?.value ?? st.email;
    st.name = $('#aName', el)?.value ?? st.name;
    st.invite = $('#aInvite', el)?.value ?? st.invite;
    st.teamName = $('#aTeam', el)?.value ?? st.teamName;
  };
  const submit = async (extra = {}) => {
    keep();
    const pass = $('#aPass', el)?.value || st.pass || '';
    const reg = st.action === 'register';
    const fail = (msg) => { st.error = msg; st.busy = false; st.pass = ''; st.info = ''; draw(); };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((st.email || '').trim())) return fail(t('authErr_invalid_email'));
    if (!reg && !pass.trim()) return fail(t('authErr_invalid_credentials'));
    st.busy = true; st.error = ''; st.info = ''; st.pass = pass; draw();
    const body = { email: st.email, mode: st.mode, name: st.name, ...(reg ? {} : await credentials(st.email, pass)), ...extra };
    if (st.mode === 'work' && (reg || st.need === 'no_team')) {
      if (st.teamChoice === 'join') body.invite = st.invite; else body.createTeam = st.teamName;
      if (st.teamChoice === 'join' ? !st.invite : !(st.teamName || '').trim()) return fail(t(st.teamChoice === 'join' ? 'authErr_invalid_invite' : 'authErr_team_name_required'));
    } else if (st.mode === 'work' && st.invite) body.invite = st.invite;
    let r;
    try { r = await api(reg ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body }); } catch { return fail(t('authErr_offline')); }
    if (r.ok && reg) {
      // Heslo prišlo e-mailom – prepnúť na prihlásenie s vyplneným e-mailom.
      Object.assign(st, { action: 'login', busy: false, pass: '', error: '', need: null, info: t('authRegistered', { email: st.email.trim() }) });
      if (r.data.devPassword) st.devPassword = r.data.devPassword; // iba lokálny vývoj (MAIL_DEV)
      return draw();
    }
    if (r.ok) { st.pass = ''; setSession(r.data); snackbar(t('authWelcome', { name: r.data.user.name || r.data.user.email, space: spaceLabel() })); return enterApp({ full: true }); }
    if (r.data.error === 'no_team') { st.need = 'no_team'; st.busy = false; st.error = t('authErr_no_team'); return draw(); }
    if (r.data.error === 'choose_team') { st.need = 'choose_team'; st.teams = r.data.teams; st.busy = false; st.error = ''; return draw(); }
    fail(authErr(r.data.error));
  };
  draw();
}
/** Odkaz z e-mailu „Zabudnuté heslo“: potvrdenie vygeneruje nové heslo a pošle ho e-mailom. */
async function handleResetLink() {
  if (!ACCOUNTS_UI) return false;
  const m = location.hash.match(/^#reset=([0-9a-f]{64})$/);
  if (!m) return false;
  history.replaceState(null, '', location.pathname + location.search); // token neostane v histórii ani v adrese
  let r;
  try { r = await api('/api/auth/reset/confirm', { method: 'POST', body: { token: m[1] } }); } catch { r = { ok: false, data: { error: 'offline' } }; }
  clearSession();
  showAuth(r.ok ? { email: r.data.email, info: t('authResetDone', { email: r.data.email }) } : { error: authErr(r.data.error) });
  return true;
}
/**
 * Prihlásenie cez Cloudflare Access: e-mail overil Cloudflare (prístup povoľuje správca), registrácia neexistuje.
 * Úvodná obrazovka má tri voľby: bez prihlásenia, firemné (tím) a súkromné prihlásenie.
 */
function showAccessAuth(el, st) {
  const choice = (id, ic, title, desc) => `<button type="button" class="choice-card" data-choice="${id}" ${st.busy ? 'disabled' : ''}>
      <span class="choice-icon">${icon(ic)}</span><span class="choice-text"><strong>${esc(title)}</strong><small>${esc(desc)}</small></span>${icon('chevron_right')}</button>`;
  const draw = () => {
    const teamStep = st.step === 'team';
    el.innerHTML = `
    <div class="auth-card card" role="dialog" aria-labelledby="authTitle">
      <div class="auth-top"><img src="assets/logo.svg" alt="" width="48" height="48"><div><h1 id="authTitle" class="headline">${esc(t('appTitle'))}</h1><p class="muted">${esc(t('accessSignedIn', { email: accessInfo.email }))}</p></div>
        <button class="icon-btn text-btn" id="authLang" type="button">${getLang() === 'sk' ? 'EN' : 'SK'}</button></div>
      ${!teamStep ? `<div class="choice-list" role="group" aria-label="${esc(t('authMode'))}">
        ${choice('work', 'business_center', t('loginWork'), t('loginWorkDesc'))}
        ${choice('private', 'person', t('loginPrivate'), t('loginPrivateDesc'))}
        ${choice('local', 'phonelink_lock', t('loginLocal'), t('loginLocalDesc'))}
      </div>` : `
      <button class="btn text small" id="authBack" type="button">${icon('arrow_back')}${esc(t('back'))}</button>
      <h2 class="title-medium">${icon('business_center')} ${esc(t('loginWork'))}</h2>
      ${st.teams?.length ? `<p class="label-large">${esc(t('teamChoose'))}</p><div class="team-list">${st.teams.map((tm) => `<button type="button" class="btn tonal" data-team="${esc(tm.id)}">${icon('groups')}${esc(tm.name)}</button>`).join('')}</div>`
        : `<p class="note">${esc(t('loginNoTeam'))}</p>
      <form id="joinForm" class="inline-form" autocomplete="off" novalidate>
        <label class="text-field"><input id="aInvite" type="text" autocapitalize="characters" placeholder=" " value="${esc(st.invite || '')}"><span>${esc(t('teamInvite'))}</span></label>
        <button class="btn filled" type="submit">${icon('login')}${esc(t('teamJoin'))}</button>
      </form>
      <details class="auth-more" ${st.teamName ? 'open' : ''}><summary>${esc(t('teamCreate'))}</summary>
        <form id="createForm" class="inline-form" autocomplete="off" novalidate>
          <label class="text-field"><input id="aTeam" type="text" placeholder=" " value="${esc(st.teamName || '')}"><span>${esc(t('teamName'))}</span></label>
          <button class="btn tonal" type="submit">${icon('group_add')}${esc(t('teamCreate'))}</button>
        </form></details>`}`}
      <p class="auth-error" id="authError" role="alert">${esc(st.error || '')}</p>
      <p class="note">${icon('lock')} ${esc(t('accessPrivacy'))}</p>
    </div>`;
    const keep = () => { st.invite = $('#aInvite', el)?.value ?? st.invite; st.teamName = $('#aTeam', el)?.value ?? st.teamName; };
    $('#authLang', el).onclick = () => { keep(); setLang(getLang() === 'sk' ? 'en' : 'sk'); globalStore.set('lang', getLang()); draw(); };
    $$('[data-choice]', el).forEach((b) => b.onclick = () => {
      if (b.dataset.choice === 'local') { globalStore.set('localMode', '1'); localMode = true; clearSession(); return enterApp(); }
      submit({ mode: b.dataset.choice });
    });
    $('#authBack', el)?.addEventListener('click', () => { Object.assign(st, { step: null, teams: [], error: '' }); draw(); });
    $$('[data-team]', el).forEach((b) => b.onclick = () => submit({ mode: 'work', spaceId: b.dataset.team }));
    $('#joinForm', el)?.addEventListener('submit', (e) => { e.preventDefault(); keep(); if (!(st.invite || '').trim()) { st.error = t('authErr_invalid_invite'); return draw(); } submit({ mode: 'work', invite: st.invite }); });
    $('#createForm', el)?.addEventListener('submit', (e) => { e.preventDefault(); keep(); if (!(st.teamName || '').trim()) { st.error = t('authErr_team_name_required'); return draw(); } submit({ mode: 'work', createTeam: st.teamName }); });
  };
  const submit = async (body) => {
    st.busy = true; st.error = ''; draw();
    let r;
    try { r = await api('/api/auth/access', { method: 'POST', body: { name: accessInfo.name || '', ...body } }); } catch { st.busy = false; st.error = t('authErr_offline'); return draw(); }
    st.busy = false;
    if (r.ok) { setSession({ ...r.data, via: 'access' }); snackbar(t('authWelcome', { name: r.data.user.name || r.data.user.email, space: spaceLabel() })); return enterApp({ full: true }); }
    if (r.data.error === 'no_team') { Object.assign(st, { step: 'team', teams: [] }); return draw(); }
    if (r.data.error === 'choose_team') { Object.assign(st, { step: 'team', teams: r.data.teams }); return draw(); }
    st.error = authErr(r.data.error); draw();
  };
  draw();
}
function hideAuth() { const el = $('#auth'); el.hidden = true; el.innerHTML = ''; document.body.classList.remove('auth-open'); }
const spaceLabel = () => (!session ? t('modeLocal') : session.mode === 'work' ? `${t('modeWork')} · ${session.space.name}` : t('modePrivate'));
const initials = () => { const n = (session?.user.name || session?.user.email || '?').trim(); return n.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join(''); };

// ---------- Stránka Účet a tím ----------
async function viewAccount(root) {
  if (session && !viewAccount.loadedTeams) {
    viewAccount.loadedTeams = true;
    api('/api/auth/me').then((r) => { if (r.ok) { setSession(r.data); if (route() === 'account') viewAccount(root); } }).catch(() => {});
  }
  if (!session) {
    root.innerHTML = `${pageHead(esc(t('accountTitle')), esc(t('accountLocalIntro')))}
      <section class="card"><div class="actions"><button class="btn filled" id="goLogin">${icon('login')}${esc(t('authLogin'))}</button><button class="btn tonal" id="goRegister">${icon('person_add')}${esc(t('authRegister'))}</button></div></section>`;
    $('#goLogin', root).onclick = () => showAuth({ action: 'login' });
    $('#goRegister', root).onclick = () => showAuth({ action: 'register' });
    return;
  }
  const s = session;
  const work = s.mode === 'work';
  const admin = ['owner', 'admin'].includes(s.space.role);
  const defaults = store.json('sync:defaults', {});
  const mine = personalOverrides(collectPersonal(), defaults);
  const overrideKeys = Object.keys(mine).filter((k) => PERSONAL_KEYS.includes(k));
  root.innerHTML = `
  <div class="page-head"><span class="account-avatar large">${esc(initials())}</span><div><h1 class="headline">${esc(s.user.name || s.user.email)}</h1><p class="muted">${esc(s.user.email)} · <span class="chip small mode-chip ${s.mode}">${icon(work ? 'groups' : 'person')}${esc(spaceLabel())}</span></p></div></div>
  <div class="cols">
    <section class="card">
      <h2 class="title-medium">${icon('swap_horiz')} ${esc(t('accountMode'))}</h2>
      <p>${esc(t(work ? 'accountWorkIntro' : 'accountPrivateIntro'))}</p>
      <div class="actions">
        ${work ? `<button class="btn tonal" data-switch="private">${icon('person')}${esc(t('switchToPrivate'))}</button>` : ''}
        ${(s.teams || []).filter((tm) => !work || tm.id !== s.space.id).map((tm) => `<button class="btn tonal" data-switch="work" data-space="${tm.id}">${icon('groups')}${esc(tm.name)}</button>`).join('')}
      </div>
      <form id="newTeam" class="inline-form" autocomplete="off">${textField('ntName', t('teamName'), '', 'inputmode="text"')}<button class="btn outlined" type="submit">${icon('group_add')}${esc(t('teamCreate'))}</button></form>
      <form id="joinTeam" class="inline-form" autocomplete="off">${textField('jtCode', t('teamInvite'), '', 'inputmode="text" autocapitalize="characters"')}<button class="btn outlined" type="submit">${icon('login')}${esc(t('teamJoin'))}</button></form>
      <p class="sync-line"><span id="syncDot" class="sync-dot" data-state="${syncState}"></span>${esc(t('syncAuto'))} <button class="btn text small" id="syncNow">${icon('sync')}${esc(t('syncNow'))}</button></p>
    </section>
    ${work ? `<section class="card">
      <h2 class="title-medium">${icon('groups')} ${esc(t('teamTitle'))} · ${esc(s.space.name)}</h2>
      <p class="note">${esc(t('teamShared'))}</p>
      ${admin && s.space.inviteCode ? `<p class="label-medium muted">${esc(t('teamInvite'))}</p><div class="sync-code">${esc(s.space.inviteCode)}</div>
        <div class="actions"><button class="btn text small" id="copyInvite">${icon('content_copy')}${esc(t('copy'))}</button><button class="btn text small" id="newInvite">${icon('autorenew')}${esc(t('teamNewInvite'))}</button></div>` : ''}
      <ul class="member-list" id="members"><li class="muted">${esc(t('loading'))}</li></ul>
      ${s.space.role !== 'owner' ? `<button class="btn text" id="leaveTeam">${icon('logout')}${esc(t('teamLeave'))}</button>` : ''}
    </section>
    <section class="card">
      <h2 class="title-medium">${icon('tune')} ${esc(t('teamSettings'))}</h2>
      <p>${esc(t('teamSettingsIntro'))}</p>
      <p class="label-medium">${esc(t('myOverrides', { n: overrideKeys.length }))}</p>
      ${overrideKeys.length ? `<ul class="bullets">${overrideKeys.map((k) => `<li><code>${esc(k)}</code>: ${esc(String(mine[k]).slice(0, 40))} <span class="muted">(${esc(t('teamDefault'))}: ${esc(defaults[k] == null ? '—' : String(defaults[k]).slice(0, 40))})</span></li>`).join('')}</ul>` : ''}
      <div class="actions">
        ${overrideKeys.length ? `<button class="btn tonal" id="resetMine">${icon('restart_alt')}${esc(t('resetToTeam'))}</button>` : ''}
        ${admin ? `<button class="btn outlined" id="setDefaults">${icon('group_work')}${esc(t('setTeamDefaults'))}</button>` : ''}
      </div>
    </section>` : ''}
    <section class="card">
      <h2 class="title-medium">${icon('badge')} ${esc(t('accountProfile'))}</h2>
      <form id="profileForm" class="inline-form" autocomplete="off">${textField('pName', t('authName'), s.user.name || '', 'inputmode="text"')}<button class="btn tonal" type="submit">${icon('save')}${esc(t('save'))}</button></form>
      ${s.via === 'access' ? `<p class="banner ok-banner">${icon('verified_user')}<span>${esc(t('accessAccountNote', { email: s.user.email }))}</span></p>` : `<h3 class="title-small">${esc(t('newPasswordTitle'))}</h3>
      <p class="note">${esc(t('newPasswordHelp', { email: s.user.email }))}</p>
      <form id="pwForm" class="inline-form" autocomplete="off">
        <label class="text-field"><input id="pwOld" type="password" autocomplete="current-password" placeholder=" "><span>${esc(t('passwordOld'))}</span></label>
        <button class="btn tonal" type="submit">${icon('key')}${esc(t('newPasswordSend'))}</button>
      </form>`}
      ${hasLocalData() ? `<h3 class="title-small">${esc(t('importLocalTitle'))}</h3><p class="note">${esc(t('importLocalHelp'))}</p><button class="btn outlined" id="importLocal">${icon('drive_file_move')}${esc(t('importLocal'))}</button>` : ''}
      <div class="actions account-danger">
        <button class="btn filled" id="logout">${icon('logout')}${esc(t('logout'))}</button>
        <button class="btn text danger" id="deleteAcc">${icon('delete_forever')}${esc(t('deleteAccount'))}</button>
      </div>
    </section>
  </div>`;

  const doSwitch = async (body) => {
    const r = await api('/api/auth/switch', { method: 'POST', body });
    if (!r.ok) return snackbar(authErr(r.data.error));
    await pushNow();
    setSession(r.data);
    snackbar(t('switched', { space: spaceLabel() }));
    location.hash = '#account';
    enterApp({ full: true });
  };
  $$('[data-switch]', root).forEach((b) => b.onclick = () => doSwitch({ mode: b.dataset.switch, spaceId: b.dataset.space }));
  $('#newTeam', root).onsubmit = (e) => { e.preventDefault(); const n = $('#ntName', root).value.trim(); if (n) doSwitch({ mode: 'work', createTeam: n }); };
  $('#joinTeam', root).onsubmit = (e) => { e.preventDefault(); const c = $('#jtCode', root).value.trim(); if (c) doSwitch({ mode: 'work', invite: c }); };
  $('#syncNow', root).onclick = async () => { await pushNow(); await pullNow(); snackbar(t('sync_' + syncState)); };
  $('#profileForm', root).onsubmit = async (e) => {
    e.preventDefault();
    const name = $('#pName', root).value.trim();
    const r = await api('/api/auth/profile', { method: 'POST', body: { name } });
    if (r.ok) { session.user.name = name; setSession(session); snackbar(t('saved')); renderShell(); }
  };
  if ($('#pwForm', root)) $('#pwForm', root).onsubmit = async (e) => {
    e.preventDefault();
    const o = $('#pwOld', root).value;
    if (!o.trim()) return snackbar(t('authErr_invalid_credentials'));
    const r = await api('/api/auth/password', { method: 'POST', body: await credentials(s.user.email, o) });
    snackbar(r.ok ? t('newPasswordSent', { email: s.user.email }) : authErr(r.data.error));
    if (r.ok) e.target.reset();
  };
  $('#importLocal', root)?.addEventListener('click', () => { importLocalData(); snackbar(t('importLocalDone')); pushNow(); renderShell(); });
  // Odhlásenie ukončí len reláciu aplikácie. Prihlásenie v Cloudflare Access ostáva (jeho dĺžku a prístup riadi správca),
  // takže používateľ sa vráti tlačidlom „Pokračovať“ bez nového kódu.
  $('#logout', root).onclick = async () => {
    await pushNow(); try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* */ } clearInterval(pullTimer); clearSession();
    location.hash = '#home'; showAuth();
  };
  $('#deleteAcc', root).onclick = async () => {
    const viaAccess = s.via === 'access';
    const pw = prompt(t(viaAccess ? 'deleteAccountConfirmEmail' : 'deleteAccountConfirm'));
    if (!pw) return;
    const r = await api('/api/auth/account', { method: 'DELETE', body: viaAccess ? { confirmEmail: pw } : await credentials(s.user.email, pw) });
    if (!r.ok) return snackbar(authErr(r.data.error));
    clearSession(); snackbar(t('accountDeleted')); showAuth();
  };
  if (work) {
    $('#copyInvite', root)?.addEventListener('click', () => navigator.clipboard?.writeText(s.space.inviteCode).then(() => snackbar(t('copied'))));
    $('#newInvite', root)?.addEventListener('click', async () => { const r = await api('/api/team/invite', { method: 'POST' }); if (r.ok) { session.space.inviteCode = r.data.inviteCode; setSession(session); viewAccount(root); } });
    $('#leaveTeam', root)?.addEventListener('click', async () => {
      if (!confirm(t('teamLeaveConfirm', { team: s.space.name }))) return;
      const r = await api('/api/team/leave', { method: 'POST' });
      if (r.ok) { clearSession(); snackbar(t('teamLeft')); showAuth({ mode: 'work' }); }
    });
    $('#resetMine', root)?.addEventListener('click', () => {
      applyingRemote = true;
      try { for (const [k, v] of Object.entries(defaults)) store.set(k, v); for (const k of overrideKeys) if (!(k in defaults)) localStorage.removeItem(NS + k); } finally { applyingRemote = false; }
      loadState(); pushNow().then(() => { snackbar(t('resetDone')); renderShell(); });
    });
    $('#setDefaults', root)?.addEventListener('click', async () => {
      const cur = collectPersonal();
      const defs = Object.fromEntries(Object.entries(cur).filter(([k]) => PERSONAL_KEYS.includes(k)));
      const r = await api('/api/data', { method: 'POST', body: { defaults: defs } });
      if (!r.ok) return snackbar(authErr(r.data.error));
      store.setJson('sync:defaults', defs);
      await pushNow();
      snackbar(t('teamDefaultsSaved'));
      viewAccount(root);
    });
    api('/api/team/members').then((r) => {
      const ul = $('#members', root);
      if (!ul || !r.ok) return;
      ul.innerHTML = r.data.members.map((m) => `<li><span class="account-avatar">${esc((m.name || m.email)[0].toUpperCase())}</span><div><strong>${esc(m.name || m.email)}</strong><small class="muted">${esc(m.email)} · ${esc(t('role_' + m.role))}</small></div>
        ${admin && m.role !== 'owner' && m.id !== s.user.id ? `<select data-role="${m.id}" aria-label="${esc(t('role'))}"><option value="member" ${m.role === 'member' ? 'selected' : ''}>${esc(t('role_member'))}</option><option value="admin" ${m.role === 'admin' ? 'selected' : ''}>${esc(t('role_admin'))}</option></select><button class="icon-btn" data-remove="${m.id}" aria-label="${esc(t('teamRemove'))}">${icon('person_remove')}</button>` : ''}</li>`).join('');
      $$('[data-role]', ul).forEach((sel) => sel.onchange = async () => { const x = await api(`/api/team/members/${sel.dataset.role}`, { method: 'POST', body: { role: sel.value } }); snackbar(x.ok ? t('saved') : authErr(x.data.error)); });
      $$('[data-remove]', ul).forEach((b) => b.onclick = async () => { if (!confirm(t('teamRemoveConfirm'))) return; const x = await api(`/api/team/members/${b.dataset.remove}`, { method: 'DELETE' }); if (x.ok) viewAccount(root); });
    });
  }
}

// Dáta používané bez účtu (lokálne kľúče bez prefixu) – dajú sa preniesť do účtu.
const LOCAL_DATA_KEYS = ['calProfiles', 'spools', 'maintLog', 'maintCounters'];
function hasLocalData() {
  if (!session) return false;
  return LOCAL_DATA_KEYS.some((k) => { const v = localStorage.getItem(k); return v && v !== '{}' && v !== '[]'; });
}
function importLocalData() {
  const local = readCollections((k) => localStorage.getItem(k));
  const cur = readCollections((k) => store.get(k, null));
  for (const coll of SHARED_KEYS) cur[coll] = { ...(local[coll] || {}), ...(cur[coll] || {}) };
  writeCollections((k, v) => store.set(k, v), cur);
  loadState();
}

// ---------- Bambu Studio ----------
function viewStudio(root) {
  const lk = (title, url) => `<li><a href="${url}" target="_blank" rel="noopener">${esc(L(title))}</a></li>`;
  const cal = [['temperature', 'stepTemp', 'temp'], ['flowRate', 'stepFlow', 'flow'], ['pa', 'stepPa', 'pa'], ['mvs', 'stepMvs', 'mvs'], ['retraction', 'stepRetraction', 'retraction']];
  root.innerHTML = `
  <section class="studio-hero">
    <div class="studio-logo">${icon('desktop_windows')}</div>
    <div><h1 class="headline">Bambu Studio</h1><p class="muted">${esc(t('studioIntro'))}</p>
      <div class="actions"><a class="btn filled" href="${STUDIO.download}" target="_blank" rel="noopener">${icon('download')}${esc(t('studioDownload'))}</a>
      <a class="btn tonal" href="${getLang() === 'sk' ? STUDIO.hub.cs : STUDIO.hub.en}" target="_blank" rel="noopener">${icon('menu_book')}${esc(t('studioWiki'))}</a></div></div>
  </section>
  <div class="cols">
    <section class="card primary-container">
      <h2 class="title-medium">${icon('route')} ${esc(t('studioWorkflow'))}</h2>
      <ol class="steps">
        <li><a href="#home">${esc(t('wf1'))}</a></li>
        <li><a href="#calibration">${esc(t('wf2'))}</a></li>
        <li>${esc(t('wf3'))}</li>
        <li>${esc(t('wf4', { menu: L(STUDIO.menu.import) }))}</li>
        <li><a href="#wizard">${esc(t('wf5'))}</a></li>
      </ol>
    </section>
    <section class="card">
      <h2 class="title-medium">${icon('tune')} ${esc(t('studioCalMenu'))}</h2>
      <ul class="menu-list">${cal.map(([menu, title, step]) => `<li><div><strong>${esc(t(title))}</strong><small class="muted">${esc(L(STUDIO.menu[menu]))}</small></div><button class="btn text small" data-step="${step}">${esc(t('goToStep'))}${icon('arrow_forward')}</button></li>`).join('')}</ul>
    </section>
    ${STUDIO.sections.map((sec) => `<section class="card"><h2 class="title-medium">${icon(sec.icon)} ${esc(L(sec.title))}</h2><ul class="link-list">${sec.links.map(([ti, u]) => lk(ti, u)).join('')}</ul></section>`).join('')}
    <section class="card"><h2 class="title-medium">${icon('smartphone')} ${esc(t('handyTitle'))}</h2><ul class="link-list">${STUDIO.handy.map(([ti, u]) => lk(ti, u)).join('')}</ul></section>
  </div>
  ${communityHtml()}`;
  bindCommunity(root);
  $$('[data-step]', root).forEach((b) => b.onclick = () => {
    const key = `calDraft:${state.printerId}:${nozzleKey(state.nozzle)}:${state.materialId}`;
    store.setJson(key, { ...store.json(key, {}), open: b.dataset.step });
    location.hash = '#calibration';
  });
}

// ---------- Komunitné nastavenia a tlačové profily ----------
function communityHtml() {
  const pid = state.printerId;
  const srcLinks = (ids) => ids.map((id) => COMMUNITY_SOURCES[id]).map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.label)}</a>`).join(' · ');
  const tips = PRINTER_TIPS.filter((x) => x.printers.includes(pid));
  const profs = PROCESS_PROFILES.filter((x) => x.printers.includes(pid));
  const links = COMMUNITY_LINKS[pid] || [];
  return `<section class="card" id="community">
    <div class="card-head"><h2 class="title-large">${icon('groups')} ${esc(t('commTitle', { printer: `Bambu Lab ${pid}` }))}</h2>${srcBadge({ kind: 'community', from: t('commTitle', { printer: pid }) })}</div>
    <p class="banner warn">${icon('info')}<span>${esc(t('commDisclaimer'))}</span></p>
    <h3 class="title-medium">${icon('settings_suggest')} ${esc(t('commSettings'))}</h3>
    <div class="comm-grid">${tips.map((x) => `<article class="comm-card">
      <h4 class="title-small">${icon(x.icon)} ${esc(L(x.title))}</h4>
      <p class="body-small">${esc(L(x.why))}</p>
      ${x.settings.length ? `<table class="param-table compact"><tbody>${x.settings.map(([path, param, val]) => `<tr><th scope="row">${esc(L(path))}<br><code>${esc(param)}</code></th><td>${esc(L(val))}</td></tr>`).join('')}</tbody></table>` : ''}
      <p class="note">${icon('link')} ${srcLinks(x.sources)}</p></article>`).join('')}</div>
    <h3 class="title-medium">${icon('upload_file')} ${esc(t('commProfiles'))}</h3>
    <div class="comm-grid">${profs.map((x) => `<article class="comm-card">
      <h4 class="title-small">${esc(L(x.name))}</h4>
      <p class="body-small">${esc(L(x.desc))}</p>
      <p class="note">${esc(t('commBase', { base: `${x.base} @BBL ${pid}` }))}</p>
      <table class="param-table compact"><tbody>${Object.entries({ ...x.set, ...x.vec }).map(([k, v]) => `<tr><th scope="row"><code>${esc(k)}</code></th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
      <div class="actions"><button class="btn filled small" data-proc="${esc(x.id)}">${icon('download')}${esc(t('commDownload'))}</button></div>
      <p class="note">${icon('link')} ${srcLinks(x.sources)}</p></article>`).join('')}</div>
    <p class="note">${icon('verified')} ${esc(t('commVerified'))}</p>
    ${links.length ? `<h3 class="title-medium">${icon('travel_explore')} ${esc(t('commMore'))}</h3><ul class="link-list">${links.map((id) => `<li><a href="${esc(COMMUNITY_SOURCES[id].url)}" target="_blank" rel="noopener noreferrer">${esc(COMMUNITY_SOURCES[id].label)}</a> ${srcBadge({ kind: 'community', from: 'MakerWorld' })}</li>`).join('')}</ul><p class="note">${esc(t('commMoreNote'))}</p>` : ''}
  </section>`;
}
function bindCommunity(root) {
  $$('[data-proc]', root).forEach((b) => b.onclick = () => {
    const p = PROCESS_PROFILES.find((x) => x.id === b.dataset.proc);
    const preset = buildProcessPreset(p, state.printerId, getLang(), VERSION);
    const file = preset.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.@()-]+/g, '_');
    download(`${file}.json`, JSON.stringify(preset, null, 4), 'application/json');
    snackbar(t('presetDownloaded', { menu: L(STUDIO.menu.import) }));
  });
}

// ---------- Údržba ----------
function viewMaintenance(root) {
  const s = setup();
  const mine = [s.printerId, ...(s.useAms ? [s.accessory.id] : []), ...(s.useHt ? ['AMS_HT'] : [])];
  const devices = [...mine, ...['H2S', 'AMS_2_PRO', 'AMS_HT', 'A1', 'AMS_LITE'].filter((k) => !mine.includes(k))];
  const inSetup = (k) => mine.includes(k);
  let cur = store.get('maintDev', devices[0]);
  if (!MAINTENANCE_DEVICES[cur]) cur = devices[0];
  const log = store.json('maintLog', {});
  const counters = store.json('maintCounters', { spools: 0, hours: 0 });
  const dev = MAINTENANCE_DEVICES[cur];
  const rank = { due: 0, soon: 1, ok: 2, unknown: 3 };
  const tasks = dev.tasks.map((x, i) => ({ ...x, i, st: maintenanceStatus(x, log[`${cur}:${i}`], counters) }))
    .sort((a, b) => rank[a.st.state] - rank[b.st.state] || MAINT_INTERVALS[a.interval].order - MAINT_INTERVALS[b.interval].order);
  const stLabel = (st) => (st.state === 'unknown' ? '' : `<span class="chip small status ${st.state}">${esc(t(st.state === 'ok' ? 'okState' : st.state))}${st.daysLeft != null && st.daysLeft > 0 ? ` · ${esc(t('daysLeft', { n: st.daysLeft }))}` : ''}${st.spoolsLeft != null && st.spoolsLeft > 0 ? ` · ${esc(t('spoolsLeft', { n: st.spoolsLeft }))}` : ''}</span>`);
  root.innerHTML = `
  <h1 class="headline">${esc(t('navMaintenance'))}</h1>
  <p class="muted">${esc(t('maintIntro'))}</p>
  <div class="dev-tabs" role="tablist">${devices.map((k) => `
    <button role="tab" aria-selected="${k === cur}" class="dev-tab ${k === cur ? 'active' : ''}" data-dev="${k}">
      <img src="${MAINTENANCE_DEVICES[k].img}" alt=""><span>${esc(MAINTENANCE_DEVICES[k].name)}</span>${inSetup(k) ? '' : `<small>${esc(t('notInSetup'))}</small>`}</button>`).join('')}</div>
  <section class="card counters">
    <h2 class="title-medium">${icon('speed')} ${esc(t('counters'))}</h2>
    <div class="counter-row">
      <div><span class="label-medium muted">${esc(t('countSpools'))}</span><strong class="headline">${counters.spools || 0}</strong><button class="btn tonal small" id="cSpool">${icon('add')}${esc(t('addSpool'))}</button></div>
      <div>${textField('cHours', t('countHours'), counters.hours || '')}</div>
    </div>
  </section>
  <section class="card">
    <div class="card-head"><div class="dev-head"><img src="${dev.img}" alt="" class="avatar-printer"><div><h2 class="title-large">${esc(dev.name)}</h2><p class="muted">${esc(L(dev.intro))}</p></div></div></div>
    <p class="banner">${icon('handyman')}<span><strong>${esc(t('tools'))}:</strong> ${esc(L(dev.tools))}</span></p>
    <ul class="maint">${tasks.map((x) => {
      const iv = MAINT_INTERVALS[x.interval];
      const lastRaw = log[`${cur}:${x.i}`];
      const last = typeof lastRaw === 'string' ? { date: lastRaw } : lastRaw;
      return `<li class="${x.st.state}">${icon(iv.icon)}<div class="maint-body"><div class="maint-top"><strong>${esc(L(x.what))}</strong><span class="chip small">${esc(x.every?.spools ? t('everySpools', { n: x.every.spools }) : L(iv))}</span></div><p>${esc(L(x.how))}</p>
        <div class="maint-foot">${stLabel(x.st)}<span class="label-medium ${last ? 'accent' : 'muted'}">${last ? `${icon('check_circle', 'fill')} ${esc(t('lastDone', { date: fmtDate(last.date) }))}` : esc(t('neverDone'))}</span><button class="btn text small" data-done="${x.i}">${icon('task_alt')}${esc(t('markMaintDone'))}</button></div></div></li>`;
    }).join('')}</ul>
    <a class="btn tonal" href="${dev.wiki}" target="_blank" rel="noopener">${icon('open_in_new')}${esc(t('officialGuide'))}</a>
  </section>`;
  const saveCounters = (c) => store.setJson('maintCounters', c);
  $$('[data-dev]', root).forEach((b) => b.onclick = () => { store.set('maintDev', b.dataset.dev); viewMaintenance(root); });
  $$('[data-done]', root).forEach((b) => b.onclick = () => {
    const l = store.json('maintLog', {});
    l[`${cur}:${b.dataset.done}`] = { date: today(), spools: counters.spools || 0, hours: counters.hours || 0 };
    store.setJson('maintLog', l);
    viewMaintenance(root);
  });
  $('#cSpool', root).onclick = () => { counters.spools = (counters.spools || 0) + 1; saveCounters(counters); viewMaintenance(root); };
  $('#cHours', root).onchange = (e) => { const h = parseNum(e.target.value); counters.hours = Number.isNaN(h) ? 0 : h; saveCounters(counters); };
}

// ---------- Slovník ----------
function viewGlossary(root) {
  let cat = '';
  root.innerHTML = `
  <h1 class="headline">${esc(t('navGlossary'))}</h1>
  <div class="card filters">
    <label class="text-field search">${icon('search')}<input id="gq" type="search" placeholder=" " value="${esc(state.glossaryQuery || '')}"><span>${esc(t('searchGlossary'))}</span></label>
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
  state.glossaryQuery = '';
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

// ---------- Príkazová paleta (Ctrl/⌘ + K, „/“) ----------
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
function commandList() {
  const en = getLang() === 'en';
  const go = (hash) => { if (location.hash === hash) renderShell(); else location.hash = hash; };
  const cmds = ROUTES.map((r) => ({ top: true, group: t('cmdPages'), icon: r.icon, label: t(r.label), run: () => go('#' + r.id) }));
  const acc = getAccessory(state.printerId);
  cmds.push(
    { top: true, group: t('cmdActions'), icon: 'dark_mode', label: t('cmdTheme'), run: () => $('#theme').click() },
    { top: true, group: t('cmdActions'), icon: 'translate', label: t('cmdLang'), run: () => $('#lang').click() },
    ...Object.values(PRINTERS).filter((p) => p.id !== state.printerId).map((p) => ({ top: true, group: t('cmdActions'), icon: 'print', label: t('cmdSwitch', { name: p.name }), run: () => { setPrinter(p.id); renderShell(); snackbar(`${t('selected')}: Bambu Lab ${setupLabel()}`); } })),
    { group: t('cmdActions'), icon: 'inventory', label: t('cmdToggle', { acc: acc.name }), run: () => { setAms(!state.useAms); renderShell(); snackbar(`Bambu Lab ${setupLabel()}`); } },
    ...(htCompatible(state.printerId) ? [{ group: t('cmdActions'), icon: 'local_fire_department', label: t('cmdToggle', { acc: 'AMS HT' }), run: () => { setHt(!state.useHt); renderShell(); snackbar(`Bambu Lab ${setupLabel()}`); } }] : []),
    { group: t('cmdActions'), icon: 'system_update', label: t('updateCheck'), run: () => checkForUpdate() },
    { top: true, group: t('cmdPages'), icon: 'groups', label: t('commTitle', { printer: state.printerId }), run: () => { go('#studio'); setTimeout(() => $('#community')?.scrollIntoView({ behavior: 'smooth' }), 80); } },
  );
  for (const m of MATERIALS) cmds.push({ group: t('cmdMaterials'), icon: 'texture', label: m.name, hint: t('navWizard'), run: () => { setMaterial(m.id); state.wizard = null; go('#wizard'); } });
  for (const p of PROBLEMS) cmds.push({ group: t('navTroubleshoot'), icon: 'healing', label: L(p.title), hint: L(p.symptom), run: () => { store.set('tsOpen', p.id); go('#troubleshoot'); } });
  for (const g of GLOSSARY) cmds.push({ group: t('navGlossary'), icon: 'local_library', label: en ? g.en : g.sk, hint: en ? g.sk : g.en, run: () => { state.glossaryQuery = en ? g.en : g.sk; go('#glossary'); } });
  return cmds;
}
let cmdItems = [];
let cmdSel = 0;
function openCommand() {
  const dlg = $('#cmd');
  if (dlg.open || !$('#auth').hidden) return;
  toggleMenu(false);
  dlg.setAttribute('aria-label', t('cmdSearch'));
  dlg.innerHTML = `<div class="cmd-search">${icon('search')}<input id="cmdQ" type="text" role="combobox" aria-expanded="true" aria-controls="cmdList" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${esc(t('cmdPlaceholder'))}" aria-label="${esc(t('cmdPlaceholder'))}"></div>
    <ul id="cmdList" class="cmd-list" role="listbox" aria-label="${esc(t('cmdSearch'))}"></ul>
    <div class="cmd-hint"><span><kbd>↑</kbd><kbd>↓</kbd>${esc(t('cmdNavigate'))}</span><span><kbd>Enter</kbd>${esc(t('cmdOpen'))}</span><span><kbd>Esc</kbd>${esc(t('cmdClose'))}</span></div>`;
  const all = commandList();
  const q = $('#cmdQ', dlg);
  const list = $('#cmdList', dlg);
  const norm = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const draw = () => {
    const words = norm(q.value).split(/\s+/).filter(Boolean);
    cmdItems = words.length ? all.filter((c) => { const h = norm(`${c.label} ${c.hint || ''} ${c.group}`); return words.every((w) => h.includes(w)); }).slice(0, 50) : all.filter((c) => c.top);
    cmdSel = Math.min(cmdSel, Math.max(0, cmdItems.length - 1));
    let last = '';
    list.innerHTML = cmdItems.length ? cmdItems.map((c, i) => {
      const head = c.group !== last ? `<li class="cmd-group" role="presentation">${esc(c.group)}</li>` : '';
      last = c.group;
      return `${head}<li id="cmd-${i}" class="cmd-item" role="option" data-i="${i}" aria-selected="${i === cmdSel}">${icon(c.icon)}<span>${esc(c.label)}</span>${c.hint ? `<small>${esc(c.hint)}</small>` : ''}</li>`;
    }).join('') : `<li class="cmd-empty" role="presentation">${esc(t('cmdEmpty'))}</li>`;
    if (cmdItems.length) q.setAttribute('aria-activedescendant', `cmd-${cmdSel}`); else q.removeAttribute('aria-activedescendant');
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  };
  const run = (i) => { const c = cmdItems[i]; if (!c) return; dlg.close(); c.run(); };
  q.addEventListener('input', () => { cmdSel = 0; draw(); });
  q.addEventListener('keydown', (e) => {
    const n = Math.max(1, cmdItems.length);
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdSel = (cmdSel + 1) % n; draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdSel = (cmdSel - 1 + n) % n; draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(cmdSel); }
  });
  list.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) run(Number(li.dataset.i)); });
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  cmdSel = 0;
  draw();
  dlg.showModal();
  q.focus();
}

// ---------- Výber zostavy v hlavičke ----------
function renderDeviceMenu() {
  const menu = $('#deviceMenu');
  const acc = getAccessory(state.printerId);
  menu.innerHTML = `
    <p class="label-medium muted">${esc(t('printerSection'))}</p>
    ${Object.values(PRINTERS).map((x) => `<button role="menuitemradio" aria-checked="${x.id === state.printerId}" class="menu-item ${x.id === state.printerId ? 'selected' : ''}" data-mprinter="${x.id}">
      <span class="avatar"><img src="${getSetup(x.id).printerImg}" alt=""></span><span><strong>${esc(x.name)}</strong><small>${esc(t('printerDesc_' + x.id))}</small></span>${x.id === state.printerId ? icon('check') : ''}</button>`).join('')}
    <div class="menu-divider"></div>
    <p class="label-medium muted">${esc(t('accessorySection'))}</p>
    <label class="menu-item"><span class="avatar"><img src="${acc.img}" alt=""></span><span><strong>${esc(acc.name)}</strong><small>${esc(t('useAccessory', { acc: acc.name }))}</small></span>
      <span class="switch compact"><input type="checkbox" id="mAms" ${setup().useAms ? 'checked' : ''}><span class="track"><span class="thumb"></span></span></span></label>
    ${htCompatible(state.printerId) ? `<label class="menu-item"><span class="avatar"><img src="${AMS_HT.img}" alt=""></span><span><strong>AMS HT</strong><small>${esc(t('useAccessory', { acc: 'AMS HT' }))}</small></span>
      <span class="switch compact"><input type="checkbox" id="mHt" ${setup().useHt ? 'checked' : ''}><span class="track"><span class="thumb"></span></span></span></label>` : ''}
    <div class="menu-divider"></div>
    <a class="menu-item link" href="#home">${icon('info')}<span>${esc(t('deviceDetails'))}</span></a>`;
  $$('[data-mprinter]', menu).forEach((b) => b.onclick = () => { setPrinter(b.dataset.mprinter); renderShell(); renderDeviceMenu(); });
  $('#mAms', menu).onchange = (e) => { setAms(e.target.checked); renderShell(); renderDeviceMenu(); };
  const mHt = $('#mHt', menu);
  if (mHt) mHt.onchange = (e) => { setHt(e.target.checked); renderShell(); renderDeviceMenu(); };
}
function toggleMenu(open) {
  const menu = $('#deviceMenu');
  const btn = $('#printerBtn');
  const show = open ?? menu.hidden;
  if (show) renderDeviceMenu();
  menu.hidden = !show;
  btn.setAttribute('aria-expanded', String(show));
}

// ---------- Shell ----------
const VIEWS = { account: viewAccount, home: viewHome, wizard: viewWizard, calibration: viewCalibration, troubleshoot: viewTroubleshoot, tools: viewTools, guides: viewGuides, materials: viewMaterials, studio: viewStudio, maintenance: viewMaintenance, glossary: viewGlossary };
const route = () => { const r = location.hash.slice(1); return VIEWS[r] && (ACCOUNTS_UI || r !== 'account') ? r : 'home'; };

function renderShell() {
  const r = route();
  const s = setup();
  document.documentElement.lang = getLang();
  document.title = `${t('appTitle')} · ${r === 'account' ? t('accountTitle') : t(ROUTES.find((x) => x.id === r).label)}`;
  const ab = $('#accountBtn');
  ab.hidden = !ACCOUNTS_UI;
  ab.innerHTML = session ? `<span class="account-avatar">${esc(initials())}</span><span id="syncDot" class="sync-dot" data-state="${syncState}"></span>` : icon('account_circle');
  ab.title = `${spaceLabel()}${session ? ' – ' + session.user.email : ''}`;
  ab.setAttribute('aria-label', `${t('accountTitle')}: ${spaceLabel()}`);
  ab.classList.toggle('work', session?.mode === 'work');
  $('#appTitle').textContent = t('appTitle');
  $('#printerBtn').innerHTML = `<span class="avatar"><img src="${s.printerImg}" alt=""></span><span class="pill-text"><strong>${esc(state.printerId)}</strong>${s.extrasLabel ? `<small>+ ${esc(s.extrasLabel)}</small>` : ''}</span>${icon('expand_more')}`;
  $('#printerBtn').setAttribute('aria-label', t('deviceMenu'));
  $('#lang').textContent = getLang() === 'sk' ? 'EN' : 'SK';
  $('#cmdLabel').textContent = t('cmdSearch');
  $('#cmdKbd').textContent = isMac ? '⌘ K' : 'Ctrl K';
  $('#cmdBtn').setAttribute('aria-label', `${t('cmdSearch')} (${isMac ? '⌘' : 'Ctrl'}+K)`);
  $('#cmdIcon').setAttribute('aria-label', t('cmdSearch'));
  $('#footer').innerHTML = `<p>${esc(t('footer'))}</p><p class="version"><a href="${REPO_URL}/blob/main/CHANGELOG.md" target="_blank" rel="noopener">${icon('new_releases')} v${VERSION} · Changelog</a> · <a href="${REPO_URL}" target="_blank" rel="noopener">${esc(t('sourceCode'))}</a> · <a href="${REPO_URL}/blob/main/THIRD_PARTY_NOTICES.md" target="_blank" rel="noopener">${esc(t('licenses'))}</a> · <button class="btn text small" id="updBtn" type="button">${icon('system_update')}${esc(t('updateCheck'))}</button></p>`;
  $('#updBtn').onclick = checkForUpdate;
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

document.addEventListener('error', (e) => { if (e.target?.matches?.('img[data-hide-on-error]')) e.target.remove(); }, true);
document.addEventListener('DOMContentLoaded', async () => {
  setLang(globalStore.get('lang', 'sk'));
  applyTheme(globalStore.get('theme', ''));
  await bootAuth();
  loadState();
  setLang(store.get('lang', globalStore.get('lang', 'sk')));
  applyTheme(store.get('theme', ''));
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#reset=')) { handleResetLink(); return; } toggleMenu(false); if (route() !== 'wizard') state.prefillNote = ''; renderShell(); window.scrollTo(0, 0); });
  $('#lang').addEventListener('click', () => { setLang(getLang() === 'sk' ? 'en' : 'sk'); store.set('lang', getLang()); globalStore.set('lang', getLang()); renderShell(); });
  $('#accountBtn').addEventListener('click', () => { location.hash = '#account'; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') maybePull(); else pushNow({ keepalive: true }); });
  window.addEventListener('pagehide', () => pushNow({ keepalive: true }));
  window.addEventListener('online', () => { pushNow(); maybePull(); });
  $('#theme').addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    const th = dark ? 'light' : 'dark';
    store.set('theme', th);
    globalStore.set('theme', th);
    applyTheme(th);
  });
  $('#printerBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
  document.addEventListener('click', (e) => { if (!$('#deviceMenu').hidden && !e.target.closest('#deviceMenu')) toggleMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleMenu(false);
    const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '');
    if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) { e.preventDefault(); openCommand(); }
  });
  $('#cmdBtn').onclick = openCommand;
  $('#cmdIcon').onclick = openCommand;
  if (await handleResetLink()) { /* prihlasovacia obrazovka s výsledkom obnovy */ } else if (session || localMode) enterApp(); else showAuth();
  registerServiceWorker();
});

// ---------- Service worker: celá aplikácia v cache, nová verzia najviac raz denne alebo na požiadanie ----------
let swReg = null;
function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return;
  const firstInstall = !navigator.serviceWorker.controller;
  // updateViaCache 'all' + Cache-Control max-age=86400 na sw.js → prehliadač kontroluje novú verziu najviac raz za 24 h.
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'all' }).then((reg) => {
    swReg = reg;
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', (e) => {
      if (e.target.state === 'activated') snackbar(t(firstInstall ? 'offlineReady' : 'updateReady'));
    }));
  }).catch(() => {});
}
async function checkForUpdate() {
  if (!swReg) return snackbar(t('updateNone'));
  try {
    await fetch('sw.js', { cache: 'reload' }); // obnoví HTTP cache sw.js (1 malá požiadavka)
    await swReg.update();
    snackbar(t(swReg.installing || swReg.waiting ? 'updateDownloading' : 'updateNone'));
  } catch { snackbar(t('sync_offline')); }
}
