import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { buildSite } from './harness.mjs';

describe('pie de página', () => {
  let site;
  before(async () => {
    site = await buildSite('obras-validas', { base: '/mjbalbi' });
    assert.ok(site.ok, site.output);
  });

  test('todas las páginas muestran íconos con link al email y a Instagram de la configuración', () => {
    const paginas = site.pages();
    assert.ok(paginas.length >= 3);
    for (const path of paginas) {
      const footer = site.page(path).querySelector('footer');
      assert.ok(footer, `${path} no tiene pie`);
      const hrefs = footer.querySelectorAll('a').map((a) => a.getAttribute('href'));
      assert.ok(hrefs.includes('mailto:contacto@example.com'), `${path}: falta el email en ${hrefs}`);
      const etiquetas = footer.querySelectorAll('a').map((a) => a.getAttribute('aria-label'));
      assert.ok(etiquetas.some((e) => /contacto@example\.com/.test(e)), `${path}: el link de email no nombra la dirección`);
      assert.ok(etiquetas.some((e) => /Instagram/.test(e)), `${path}: el link de Instagram no tiene nombre accesible`);
      assert.equal(footer.querySelectorAll('svg').length, 2, `${path}: faltan los íconos`);
      assert.ok(hrefs.includes('https://www.instagram.com/mjbalbi.arte/'), `${path}: falta Instagram en ${hrefs}`);
    }
  });

  test('enlaza a las páginas del sitio', () => {
    for (const path of site.pages()) {
      const links = site
        .page(path)
        .querySelectorAll('footer nav a')
        .map((a) => [a.text.trim(), a.getAttribute('href')]);
      assert.deepEqual(
        links,
        [
          ['Inicio', '/mjbalbi/'],
          ['Obras', '/mjbalbi/obras/'],
          ['Sobre mí', '/mjbalbi/sobre-mi/'],
          ['Contacto', '/mjbalbi/contacto/'],
        ],
        path,
      );
    }
  });

  test('muestra el copyright con el año actual', () => {
    const anio = new Date().getFullYear();
    for (const path of site.pages()) {
      const texto = site.page(path).querySelector('footer').text.replace(/\s+/g, ' ');
      assert.ok(texto.includes(`© ${anio} María Julia Balbi`), `${path}: falta el copyright en "${texto}"`);
    }
  });
});
