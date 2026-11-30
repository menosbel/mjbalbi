import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { buildSite } from './harness.mjs';

describe('Contacto /contacto/', () => {
  let main;
  before(async () => {
    const site = await buildSite('obras-validas', { base: '/mjbalbi' });
    assert.ok(site.ok, site.output);
    main = site.page('/contacto/').querySelector('main');
  });

  test('invita a escribir; el h1 "Contacto" queda oculto a la vista', () => {
    const h1 = main.querySelector('h1');
    assert.equal(h1?.text.trim(), 'Contacto');
    assert.ok(h1.classList.contains('visualmente-oculto'));
    assert.match(
      main.text.replace(/\s+/g, ' '),
      /Si querés saber más sobre mi obra, consultar precios o encargar un trabajo, escribime\./,
    );
  });

  test('muestra el email y el Instagram de la artista, con sus links', () => {
    const links = main.querySelectorAll('a').map((a) => [a.text.trim(), a.getAttribute('href')]);
    assert.deepEqual(links, [
      ['contacto@example.com', 'mailto:contacto@example.com'],
      ['@mjbalbi.arte', 'https://www.instagram.com/mjbalbi.arte/'],
    ]);
  });
});
