import { PRINTERS, MATERIALS, MAINTENANCE, RESOURCES, getCalibrationRanges, WIKI_BASE } from './kb.js';
import { validateSetup, preflightChecklist, flowRateExact, flowRateVisual, maxVolumetricSpeed, volumetricFlow, checkCalibrationResult } from './engine.js';
import { t, setLang, getLang, num, issueText } from './i18n.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const parseNum = (v) => (v === '' || v == null ? NaN : Number(String(v).replace(',', '.')));

const store = {
  get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

const state = { tab: store.get('tab', 'wizard') };

function wikiSearch(title) {
  return `${WIKI_BASE}/search?q=${encodeURIComponent(title)}`;
}

function field(id, label, input, hint = '') {
  return `<label class="field" for="${id}"><span>${esc(label)}${hint ? ` <em>(${esc(hint)})</em>` : ''}</span>${input}</label>`;
}
function numInput(id, attrs = '') {
  return `<input id="${id}" name="${id}" type="text" inputmode="decimal" ${attrs}>`;
}

// ---------- Sprievodca ----------
function renderWizard(root) {
  const printerOpts = Object.values(PRINTERS).map((p) => `<option value="${p.id}">${esc(p.name)} (${p.models.join(' / ')})</option>`).join('');
  const matOpts = MATERIALS.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('');
  root.innerHTML = `
  <form id="wizard" class="card" autocomplete="off">
    <div class="grid">
      ${field('printerId', t('printer'), `<select id="printerId" name="printerId">${printerOpts}</select>`)}
      ${field('variant', t('variant'), `<select id="variant" name="variant"></select>`)}
      ${field('materialId', t('material'), `<select id="materialId" name="materialId">${matOpts}</select>`)}
      ${field('nozzleDiameterMm', t('nozzleDiameter'), `<select id="nozzleDiameterMm" name="nozzleDiameterMm"></select>`)}
      ${field('nozzleTempC', t('nozzleTemp'), numInput('nozzleTempC'), t('optional'))}
      ${field('bedTempC', t('bedTemp'), numInput('bedTempC'), t('optional'))}
      ${field('layerHeightMm', t('layerHeight'), numInput('layerHeightMm', 'value="0.2"'))}
      ${field('lineWidthMm', t('lineWidth'), numInput('lineWidthMm', 'value="0.42"'))}
      ${field('speedMmS', t('speed'), numInput('speedMmS'), t('optional'))}
      <div class="field"><span>${esc(t('modelSize'))} <em>(${esc(t('optional'))})</em></span>
        <div class="triple">${numInput('sx', 'aria-label="X"')}${numInput('sy', 'aria-label="Y"')}${numInput('sz', 'aria-label="Z"')}</div></div>
    </div>
    <label class="check"><input type="checkbox" id="useAms" name="useAms"> ${esc(t('useAms'))}</label>
    <div class="grid" id="amsFields" hidden>
      ${field('spoolWidthMm', t('spoolWidth'), numInput('spoolWidthMm'), t('optional'))}
      ${field('spoolDiameterMm', t('spoolDiameter'), numInput('spoolDiameterMm'), t('optional'))}
    </div>
    <button type="submit" class="primary">${esc(t('validate'))}</button>
  </form>
  <div id="wizardOut"></div>`;

  const form = $('#wizard', root);
  const syncPrinter = () => {
    const p = PRINTERS[form.printerId.value];
    form.variant.innerHTML = p.variants.map((v) => `<option value="${v}">${esc(t('variant_' + v))}</option>`).join('');
    form.nozzleDiameterMm.innerHTML = p.nozzles.map((n) => `<option value="${n}" ${n === 0.4 ? 'selected' : ''}>${num(n, 1)}</option>`).join('');
  };
  form.printerId.addEventListener('change', () => { syncPrinter(); run(); });
  form.useAms.addEventListener('change', () => { $('#amsFields', root).hidden = !form.useAms.checked; });
  form.variant.addEventListener('change', () => { if (form.variant.value === 'amsCombo') { form.useAms.checked = true; $('#amsFields', root).hidden = false; } });
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  syncPrinter();

  function run() {
    const input = {
      printerId: form.printerId.value,
      variant: form.variant.value,
      materialId: form.materialId.value,
      useAms: form.useAms.checked,
      nozzleDiameterMm: parseNum(form.nozzleDiameterMm.value),
      nozzleTempC: parseNum(form.nozzleTempC.value),
      bedTempC: parseNum(form.bedTempC.value),
      layerHeightMm: parseNum(form.layerHeightMm.value),
      lineWidthMm: parseNum(form.lineWidthMm.value),
      speedMmS: parseNum(form.speedMmS.value),
      modelSizeMm: [form.sx.value, form.sy.value, form.sz.value].map(parseNum),
      spoolWidthMm: parseNum(form.spoolWidthMm.value),
      spoolDiameterMm: parseNum(form.spoolDiameterMm.value),
    };
    for (const k of Object.keys(input)) if (Number.isNaN(input[k])) input[k] = undefined;
    $('#wizardOut', root).innerHTML = renderResults(input);
  }
  run();
}

function renderResults(input) {
  const p = PRINTERS[input.printerId];
  const issues = validateSetup(input);
  const order = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.level] - order[b.level]);
  const list = issues.length
    ? `<ul class="issues">${issues.map((i) => `<li class="issue ${i.level}"><strong>${esc(t('level_' + i.level))}:</strong> ${esc(issueText(i))}</li>`).join('')}</ul>`
    : `<p class="issue ok">${esc(t('allGood'))}</p>`;

  const pf = preflightChecklist(input);
  const checklist = `<ul class="checklist">${pf.map((id) => `<li><label><input type="checkbox"> ${esc(t('pf_' + id))}</label></li>`).join('')}</ul>`;

  const r = getCalibrationRanges(input.materialId);
  const rng = (a, d) => `${num(a[0], d)} – ${num(a[1], d)}`;
  const cal = r
    ? `<table><thead><tr><th></th><th>${esc(t('testRange'))}</th><th>${esc(t('typical'))}</th></tr></thead><tbody>
        <tr><th>${esc(t('paLabel'))}</th><td>${rng(r.pa.test, 3)}</td><td>${rng(r.pa.typical, 3)}</td></tr>
        <tr><th>${esc(t('mvsLabel'))}</th><td>${rng(r.mvs.test, 0)} mm³/s</td><td>${rng(r.mvs.typical, 0)} mm³/s</td></tr>
      </tbody></table><p class="note">${esc(t('calRangesNote'))}</p>`
    : `<p class="note">${esc(t('noCalData'))}</p>`;

  const specs = `<dl class="specs">
    <dt>${esc(t('buildVolume'))}</dt><dd>${p.buildVolumeMm.join(' × ')} mm</dd>
    <dt>${esc(t('maxTemps'))}</dt><dd>${p.maxNozzleTempC} °C / ${p.maxBedTempC} °C</dd>
    <dt>${esc(t('maxSpeed'))}</dt><dd>${p.maxSpeedMmS} mm/s / ${num(p.maxAccelMmS2, 0)} mm/s²</dd>
    <dt>${esc(t('maxFlow'))}</dt><dd>${p.maxFlowMm3S} mm³/s</dd>
    <dt>${esc(t('nozzles'))}</dt><dd>${p.nozzles.map((n) => num(n, 1)).join(' / ')} mm (${esc(t('nozzle_' + p.nozzleMaterial))})</dd>
    <dt>${esc(t('chamber'))}</dt><dd>${p.activeChamberHeatingC ? `${esc(t('yes'))}, ${p.activeChamberHeatingC} °C` : esc(t('no'))}</dd>
    <dt>${esc(t('wifi'))}</dt><dd>${p.wifiBands.join(' + ')}</dd>
    <dt>${esc(t('power'))}</dt><dd>${p.maxPowerW220V} W</dd>
  </dl>`;

  return `
    <section class="card"><h2>${esc(t('results'))}</h2>${list}</section>
    <div class="cols">
      <section class="card"><h2>${esc(t('preflight'))}</h2>${checklist}</section>
      <section class="card"><h2>${esc(t('calRanges'))}</h2>${cal}</section>
    </div>
    <section class="card"><h2>${esc(t('specs'))} – ${esc(p.name)}</h2>${specs}</section>`;
}

// ---------- Kalibrácia ----------
function renderCalibration(root) {
  const matOpts = MATERIALS.filter((m) => getCalibrationRanges(m.id)).map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('');
  root.innerHTML = `
  <div class="cols">
    <form class="card calc" id="cExact">
      <h2>${esc(t('calFlowExact'))}</h2>
      <p class="note">${esc(t('calFlowExactHelp'))}</p>
      <p class="note">${esc(t('copy3mf'))}</p>
      ${field('meas', t('measurements'), '<input id="meas" type="text" inputmode="decimal" placeholder="0.41; 0.43; 0.42; 0.42">')}
      ${field('origFlow', t('originalFlow'), numInput('origFlow', 'value="0.98"'))}
      ${field('lw', t('lineWidth'), numInput('lw', 'value="0.4"'))}
      <output></output>
    </form>
    <form class="card calc" id="cVisual">
      <h2>${esc(t('calFlowVisual'))}</h2>
      <p class="note">${esc(t('calFlowVisualHelp'))}</p>
      ${field('ff', t('filamentFlow'), numInput('ff', 'value="0.98"'))}
      ${field('of', t('objectFlow'), numInput('of', 'value="1.0"'))}
      <output></output>
    </form>
    <form class="card calc" id="cMvs">
      <h2>${esc(t('calMvs'))}</h2>
      <p class="note">${esc(t('calMvsHelp'))}</p>
      ${field('mvsMat', t('material'), `<select id="mvsMat">${matOpts}</select>`)}
      ${field('mh', t('measuredHeight'), numInput('mh'))}
      ${field('sf', t('startFlow'), numInput('sf', 'value="5"'))}
      ${field('st', t('stepFlow'), numInput('st', 'value="0.5"'))}
      <output></output>
    </form>
    <form class="card calc" id="cPa">
      <h2>${esc(t('calPa'))}</h2>
      ${field('paMat', t('material'), `<select id="paMat">${matOpts}</select>`)}
      ${field('k', t('paResult'), numInput('k'))}
      <output></output>
    </form>
    <form class="card calc" id="cFlow">
      <h2>${esc(t('flowCalc'))}</h2>
      ${field('fh', t('layerHeight'), numInput('fh', 'value="0.2"'))}
      ${field('fw', t('lineWidth'), numInput('fw', 'value="0.42"'))}
      ${field('fs', t('speed'), numInput('fs', 'value="200"'))}
      <output></output>
    </form>
  </div>`;

  const out = (form, html) => { $('output', form).innerHTML = html; };
  const row = (label, value) => `<div class="res"><span>${esc(label)}</span><strong>${value}</strong></div>`;
  const rangeCheck = (mat, kind, v) => {
    const c = checkCalibrationResult(mat, kind, v);
    return c === 'unknown' ? '' : `<p class="issue ${c === 'ok' ? 'ok' : 'warning'}">${esc(t('check_' + c))}</p>`;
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
      const lims = Object.values(PRINTERS).map((p) => `<li class="${v > p.maxFlowMm3S ? 'bad' : 'good'}">${esc(p.name)}: max ${p.maxFlowMm3S} mm³/s</li>`).join('');
      out(f, row(t('flowCalcResult'), `${num(v, 2)} mm³/s`) + `<ul class="limits">${lims}</ul>`);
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
function renderMaintenance(root) {
  root.innerHTML = `<div class="cols">${Object.entries(MAINTENANCE).map(([pid, tasks]) => {
    const p = PRINTERS[pid];
    return `<section class="card"><h2>${esc(p.name)}</h2>
      <ul class="maint">${tasks.map((x) => `<li><span class="tag">${esc(t('interval_' + x.interval))}</span> ${esc(t('maint_' + x.id))}</li>`).join('')}</ul>
      <p><a href="${p.maintenanceUrl}" target="_blank" rel="noopener">${esc(t('officialGuide'))} ↗</a></p></section>`;
  }).join('')}</div>`;
}

// ---------- Zdroje ----------
function renderResources(root) {
  const links = (arr) => `<ul class="links">${arr.map((x) => `<li><a href="${wikiSearch(x)}" target="_blank" rel="noopener">${esc(x)}</a></li>`).join('')}</ul>`;
  const group = (titleKey, arr) => `<h3>${esc(t(titleKey))}</h3>${links(arr)}`;
  const h2s = PRINTERS.H2S.laserUrls;
  root.innerHTML = `
  <p class="note">${esc(t('res_searchHint'))} <a href="${RESOURCES.hub}" target="_blank" rel="noopener">wiki.bambulab.com/en/studio-handy ↗</a></p>
  <div class="cols">
    <section class="card"><h2>${esc(t('res_studio'))}</h2>
      ${group('res_calibrations', RESOURCES.studio.calibrations)}
      ${group('res_slicing', RESOURCES.studio.slicing)}
      ${group('res_troubleshooting', RESOURCES.studio.troubleshooting)}</section>
    <section class="card"><h2>${esc(t('res_handy'))}</h2>
      ${group('res_guides', RESOURCES.handy.guides)}
      ${group('res_troubleshooting', RESOURCES.handy.troubleshooting)}
      <h3>${esc(t('res_support'))}</h3><ul>${RESOURCES.handy.support.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>
    <section class="card"><h2>${esc(t('res_suite'))}</h2>
      ${group('res_guides', RESOURCES.suite.guides)}
      <h3>${esc(t('res_laserHw'))}</h3>
      <ul class="links"><li><a href="${h2s.installation}" target="_blank" rel="noopener">${esc(t('res_laserInstall'))}</a></li>
      <li><a href="${h2s.upgrade}" target="_blank" rel="noopener">${esc(t('res_laserUpgrade'))}</a></li></ul></section>
  </div>`;
}

// ---------- Shell ----------
const TABS = { wizard: renderWizard, calibration: renderCalibration, maintenance: renderMaintenance, resources: renderResources };

function render() {
  document.documentElement.lang = getLang();
  document.title = t('appTitle');
  $('#title').textContent = t('appTitle');
  $('#subtitle').textContent = t('appSubtitle');
  $('#footer').textContent = t('footer');
  $('#lang').textContent = getLang() === 'sk' ? 'EN' : 'SK';
  $('#tabs').innerHTML = Object.keys(TABS).map((k) => `<button role="tab" aria-selected="${k === state.tab}" data-tab="${k}">${esc(t('tab' + k[0].toUpperCase() + k.slice(1)))}</button>`).join('');
  TABS[state.tab]($('#main'));
}

document.addEventListener('DOMContentLoaded', () => {
  setLang(store.get('lang', 'sk'));
  if (!TABS[state.tab]) state.tab = 'wizard';
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    state.tab = b.dataset.tab;
    store.set('tab', state.tab);
    render();
  });
  $('#lang').addEventListener('click', () => {
    setLang(getLang() === 'sk' ? 'en' : 'sk');
    store.set('lang', getLang());
    render();
  });
  render();
});
