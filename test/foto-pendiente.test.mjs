import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { buildSite } from './harness.mjs';

describe('foto genérica', () => {
  let site;
  before(async () => {
    site = await buildSite('fotos-pendientes');
  });

  test('una Obra cuya foto no existe o no es una imagen no rompe el build', () => {
    assert.ok(site.ok, site.output);
    assert.match(site.output, /"sin-foto": la foto \.\/sin-foto\.jpg no existe o no carga/);
    assert.match(site.output, /"foto-rota": la foto \.\/foto-rota\.jpg no existe o no carga/);
  });

  test('en su lugar se muestra la foto genérica, en la galería y en su página', () => {
    for (const path of ['/obras/', '/obras/sin-foto/', '/obras/foto-rota/']) {
      const imgs = site.page(path).querySelectorAll('main img');
      assert.ok(imgs.length > 0, `${path} no tiene fotos`);
      for (const img of imgs) {
        assert.match(img.getAttribute('src'), /foto-pendiente/, `${path}: ${img.getAttribute('src')}`);
        assert.ok(site.resolveUrl(img.getAttribute('src')), `no existe ${img.getAttribute('src')}`);
      }
    }
  });
});
