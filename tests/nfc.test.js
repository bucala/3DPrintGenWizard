import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseOpenPrintTag, spoolFromTag, cborDecode } from '../js/nfc.js';

// Payload vytvorený referenčnými nástrojmi OpenPrintTag (nfc_initialize.py + rec_update.py, sample data zo špecifikácie).
const payload = new Uint8Array(readFileSync(new URL('./fixtures/openprinttag-payload.bin', import.meta.url)));

test('decodes the OpenPrintTag reference payload', () => {
  const { main, aux } = parseOpenPrintTag(payload);
  assert.equal(main.brand_name, 'NOT Prusament');
  assert.equal(main.material_name, 'PLA Galaxy Black');
  assert.equal(main.material_type, 'PLA');
  assert.equal(main.material_class, 'FFF');
  assert.equal(main.primary_color, '#3d3e3d');
  assert.equal(main.instance_uuid, '473bb8cd-e129-45b8-9fcf-da1c3add9c47');
  assert.deepEqual(main.tags, ['glitter']);
  assert.equal(main.actual_netto_full_weight, 1012);
  assert.equal(main.min_print_temperature, 205);
  assert.ok(Math.abs(main.transmission_distance - 0.2) < 1e-3);
  assert.equal(aux.consumed_weight, 100);
});

test('maps a tag to a spool record', () => {
  const s = spoolFromTag(parseOpenPrintTag(payload), '04:aa');
  assert.equal(s.remaining, 912);
  assert.equal(s.weight, 1012);
  assert.equal(s.type, 'PLA');
  assert.equal(s.source, 'nfc');
});

test('CBOR decoder handles floats, negatives and indefinite maps', () => {
  const bytes = Uint8Array.from([0xbf, 0x01, 0xf9, 0x3e, 0x00, 0x02, 0x38, 0x63, 0x03, 0x63, 0x61, 0x62, 0x63, 0xff]);
  const { value, length } = cborDecode(bytes);
  assert.equal(length, bytes.length);
  assert.equal(value.get(1), 1.5);
  assert.equal(value.get(2), -100);
  assert.equal(value.get(3), 'abc');
});
