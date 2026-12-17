'use strict';

const fs = require('node:fs');
const path = require('node:path');
const manifest = require('../../drivers/floorheater/driver.compose.json');

describe('Floorheater pairing view resolution', () => {
  test.each(['start', 'probe_id'])('%s loads the driver HTML instead of a system template', id => {
    const view = manifest.pair.find(item => item.id === id);
    expect(view).toBeDefined();
    expect(view).not.toHaveProperty('template');
    const html = path.resolve(__dirname, '../../drivers/floorheater/pair', `${id}.html`);
    expect(fs.existsSync(html)).toBe(true);
  });

  test.each(['list_devices', 'add_devices'])('%s retains its built-in template', id => {
    expect(manifest.pair.find(item => item.id === id).template).toBe(id);
  });
});
