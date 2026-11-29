// Čítanie NFC tagov OpenPrintTag: CBOR dekodér + rozbor sekcií meta / main / aux.
// Web NFC (NDEFReader) funguje v Chrome na Androide cez HTTPS.
import { OPT_SPEC } from './openprinttag-spec.js';

export const OPT_MIME = 'application/vnd.openprinttag';

/** Minimálny CBOR dekodér (RFC 8949) pre dáta OpenPrintTag. Vráti { value, length }. */
export function cborDecode(bytes, offset = 0) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = offset;
  const BREAK = Symbol('break');
  const readArg = (info) => {
    if (info < 24) return info;
    if (info === 24) return view.getUint8(pos++);
    if (info === 25) { const v = view.getUint16(pos); pos += 2; return v; }
    if (info === 26) { const v = view.getUint32(pos); pos += 4; return v; }
    if (info === 27) { const v = Number(view.getBigUint64(pos)); pos += 8; return v; }
    if (info === 31) return -1; // indefinite
    throw new Error('CBOR: unsupported additional info ' + info);
  };
  const half = (h) => {
    const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 0x1f, f = h & 0x3ff;
    if (e === 0) return s * 2 ** -14 * (f / 1024);
    if (e === 31) return f ? NaN : s * Infinity;
    return s * 2 ** (e - 15) * (1 + f / 1024);
  };
  const item = () => {
    if (pos >= bytes.length) throw new Error('CBOR: unexpected end');
    const ib = view.getUint8(pos++);
    const major = ib >> 5, info = ib & 0x1f;
    if (ib === 0xff) return BREAK;
    switch (major) {
      case 0: return readArg(info);
      case 1: return -1 - readArg(info);
      case 2: case 3: {
        const len = readArg(info);
        let chunk;
        if (len === -1) { const parts = []; for (let p; (p = item()) !== BREAK;) parts.push(p); return major === 3 ? parts.join('') : Uint8Array.from(parts.flatMap((x) => [...x])); }
        chunk = bytes.slice(pos, pos + len); pos += len;
        return major === 3 ? new TextDecoder().decode(chunk) : chunk;
      }
      case 4: {
        const len = readArg(info), arr = [];
        if (len === -1) for (let v; (v = item()) !== BREAK;) arr.push(v);
        else for (let i = 0; i < len; i++) arr.push(item());
        return arr;
      }
      case 5: {
        const len = readArg(info), map = new Map();
        if (len === -1) for (let k; (k = item()) !== BREAK;) map.set(k, item());
        else for (let i = 0; i < len; i++) { const k = item(); map.set(k, item()); }
        return map;
      }
      case 6: readArg(info); return item(); // tag – ignore
      case 7: {
        if (info === 20) return false;
        if (info === 21) return true;
        if (info === 22 || info === 23) return null;
        if (info === 25) { const v = half(view.getUint16(pos)); pos += 2; return v; }
        if (info === 26) { const v = view.getFloat32(pos); pos += 4; return v; }
        if (info === 27) { const v = view.getFloat64(pos); pos += 8; return v; }
        return null;
      }
      default: throw new Error('CBOR: bad major type');
    }
  };
  const value = item();
  return { value, length: pos - offset };
}

const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const uuid = (b) => { const h = hex(b); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };

function decodeSection(map, fields) {
  const out = {};
  if (!(map instanceof Map)) return out;
  for (const [k, v] of map) {
    const f = fields[k];
    if (!f) continue; // neznáme kľúče sa ignorujú (podľa špecifikácie)
    const [name, type] = f;
    if (type === 'uuid' && v instanceof Uint8Array) out[name] = uuid(v);
    else if (type === 'color_rgba' && v instanceof Uint8Array) out[name] = '#' + hex(v.slice(0, 3));
    else if (type === 'enum' && name === 'material_type') out[name] = OPT_SPEC.materialType[v] ?? v;
    else if (type === 'enum' && name === 'material_class') out[name] = OPT_SPEC.materialClass[v] ?? v;
    else if (type === 'enum_array' && name === 'tags') out[name] = (v || []).map((x) => OPT_SPEC.tags[x] ?? x);
    else if (v instanceof Uint8Array) out[name] = hex(v);
    else out[name] = v;
  }
  return out;
}

/** Rozbor payloadu NDEF záznamu OpenPrintTag. */
export function parseOpenPrintTag(payload) {
  const bytes = payload instanceof Uint8Array ? payload : new Uint8Array(payload.buffer ? payload.buffer : payload);
  const metaRes = cborDecode(bytes, 0);
  const meta = decodeSection(metaRes.value, OPT_SPEC.meta);
  const mainOffset = meta.main_region_offset ?? metaRes.length;
  const main = decodeSection(cborDecode(bytes, mainOffset).value, OPT_SPEC.main);
  let aux = {};
  if (meta.aux_region_offset != null && meta.aux_region_offset < bytes.length) {
    try { aux = decodeSection(cborDecode(bytes, meta.aux_region_offset).value, OPT_SPEC.aux); } catch { aux = {}; }
  }
  return { meta, main, aux };
}

/** Prevedie dáta tagu na záznam cievky pre sklad. */
export function spoolFromTag({ main, aux }, tagSerial = '') {
  const full = main.actual_netto_full_weight ?? main.nominal_netto_full_weight ?? null;
  const used = aux.consumed_weight ?? 0;
  return {
    source: 'nfc',
    tag: tagSerial,
    brand: main.brand_name || '',
    name: main.material_name || '',
    type: main.material_type || main.material_abbreviation || '',
    color: main.primary_color || null,
    weight: full,
    remaining: full != null ? Math.max(0, Math.round(full - used)) : null,
    diameter: main.filament_diameter ?? 1.75,
    tMin: main.min_print_temperature ?? null,
    tMax: main.max_print_temperature ?? null,
    bMin: main.min_bed_temperature ?? null,
    bMax: main.max_bed_temperature ?? null,
    dryT: main.drying_temperature ?? null,
    dryMin: main.drying_time ?? null,
    density: main.density ?? null,
    tags: main.tags || [],
    location: aux.storage_location || '',
  };
}

export const nfcSupported = () => typeof window !== 'undefined' && 'NDEFReader' in window;

/** Spustí čítanie NFC; pre každý tag OpenPrintTag zavolá onSpool(spool). Vráti funkciu na zastavenie. */
export async function scanNfc(onSpool, onError) {
  const ctrl = new AbortController();
  const reader = new window.NDEFReader();
  reader.onreadingerror = () => onError?.('read');
  reader.onreading = (ev) => {
    const rec = [...ev.message.records].find((r) => r.mediaType === OPT_MIME);
    if (!rec) { onError?.('notOpt'); return; }
    try { onSpool(spoolFromTag(parseOpenPrintTag(new Uint8Array(rec.data.buffer, rec.data.byteOffset, rec.data.byteLength)), ev.serialNumber)); }
    catch { onError?.('parse'); }
  };
  await reader.scan({ signal: ctrl.signal });
  return () => ctrl.abort();
}
