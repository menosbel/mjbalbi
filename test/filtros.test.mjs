import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import { buildSite, reglasCss } from './harness.mjs';

// Fixture "series":
//   faro    pastel                       2022  Marinas
//   muelle  óleo                         2018  Marinas
//   ola     óleo                         2020  Marinas
//   puerto  acrílico                     2024  Marinas
//   rostro  óleo                         2021  Retratos
//   suelta  acrílico, serigrafía textil  2023  (sin Serie)

/** Filter links of the gallery: [{ texto, href }]. */
const filtros = (page) =>
  page.querySelectorAll('main .filtros a').map((a) => ({ texto: a.text.trim(), href: a.getAttribute('href') }));

/** Each filter of a group as { texto, href, activo }, by group label. href is null when it is not a link. */
const grupos = (page) =>
  Object.fromEntries(
    page.querySelectorAll('main nav.filtros ul').map((ul) => [
      page.querySelector(`#${ul.getAttribute('aria-labelledby')}`)?.text.trim(),
      ul.querySelectorAll('li').map((li) => {
        const a = li.querySelector('a');
        return {
          texto: (a ?? li.querySelector('span')).childNodes[0].text.trim(),
          href: a?.getAttribute('href') ?? null,
          activo: a?.getAttribute('aria-current') === 'true',
        };
      }),
    ]),
  );

/** Obras shown in the gallery grid, as hrefs in page order. */
const obras = (page) => page.querySelectorAll('main .galeria > li a').map((a) => a.getAttribute('href'));

describe('filtros de la galería por Técnica y Serie, combinables', () => {
  let site;
  before(async () => {
    site = await buildSite('series', { base: '/mjbalbi' });
    assert.ok(site.ok, site.output);
  });

  test('la galería ofrece un filtro por cada Técnica y Serie del contenido, y uno para ver todas', () => {
    assert.deepEqual(filtros(site.page('/obras/')), [
      { texto: 'Todas', href: '/mjbalbi/obras/' },
      { texto: 'Óleo', href: '/mjbalbi/obras/tecnica/oleo/' },
      { texto: 'Acrílico', href: '/mjbalbi/obras/tecnica/acrilico/' },
      { texto: 'Pastel', href: '/mjbalbi/obras/tecnica/pastel/' },
      { texto: 'Serigrafía textil', href: '/mjbalbi/obras/tecnica/serigrafia-textil/' },
      { texto: 'Marinas', href: '/mjbalbi/obras/serie/marinas/' },
      { texto: 'Retratos', href: '/mjbalbi/obras/serie/retratos/' },
    ]);
  });

  test('los filtros están agrupados en Técnica y Serie, cada grupo rotulado', () => {
    const g = grupos(site.page('/obras/'));
    assert.deepEqual(Object.keys(g), ['Técnica', 'Serie']);
    // Las Técnicas salen del contenido: primero las más usadas, si empatan por orden alfabético.
    assert.deepEqual(g['Técnica'].map((f) => f.texto), ['Óleo', 'Acrílico', 'Pastel', 'Serigrafía textil']);
    assert.deepEqual(g['Serie'].map((f) => f.texto), ['Marinas', 'Retratos']);
  });

  test('sin JS, la galería completa trae todas las Obras', () => {
    assert.deepEqual(obras(site.page('/obras/')).sort(), [
      '/mjbalbi/obras/faro/',
      '/mjbalbi/obras/muelle/',
      '/mjbalbi/obras/ola/',
      '/mjbalbi/obras/puerto/',
      '/mjbalbi/obras/rostro/',
      '/mjbalbi/obras/suelta/',
    ]);
  });

  test('un solo filtro deja solo sus Obras, en el orden de la galería', () => {
    assert.deepEqual(obras(site.page('/obras/tecnica/oleo/')), [
      '/mjbalbi/obras/rostro/', // 2021
      '/mjbalbi/obras/ola/', // 2020
      '/mjbalbi/obras/muelle/', // 2018
    ]);
    assert.deepEqual(obras(site.page('/obras/serie/marinas/')), [
      '/mjbalbi/obras/puerto/', // 2024
      '/mjbalbi/obras/faro/', // 2022
      '/mjbalbi/obras/ola/', // 2020
      '/mjbalbi/obras/muelle/', // 2018
    ]);
  });

  test('una Obra con varias Técnicas aparece en el filtro de cada una', () => {
    assert.deepEqual(obras(site.page('/obras/tecnica/serigrafia-textil/')), ['/mjbalbi/obras/suelta/']);
    assert.deepEqual(obras(site.page('/obras/tecnica/acrilico/')), ['/mjbalbi/obras/puerto/', '/mjbalbi/obras/suelta/']);
  });

  test('los filtros se combinan: quedan las Obras que cumplen todos', () => {
    assert.deepEqual(obras(site.page('/obras/tecnica/acrilico/serie/marinas/')), ['/mjbalbi/obras/puerto/']);
    assert.deepEqual(obras(site.page('/obras/tecnica/oleo/serie/marinas/')), [
      '/mjbalbi/obras/ola/',
      '/mjbalbi/obras/muelle/',
    ]);
    assert.deepEqual(obras(site.page('/obras/tecnica/oleo/serie/retratos/')), ['/mjbalbi/obras/rostro/']);
  });

  test('desde una vista filtrada, cada filtro suma o reemplaza el de su categoría y conserva los demás', () => {
    const g = grupos(site.page('/obras/tecnica/oleo/'));
    assert.deepEqual(g['Serie'][0], {
      texto: 'Marinas',
      href: '/mjbalbi/obras/tecnica/oleo/serie/marinas/',
      activo: false,
    });
    assert.deepEqual(g['Técnica'][1], {
      texto: 'Acrílico',
      href: '/mjbalbi/obras/tecnica/acrilico/',
      activo: false,
    });
  });

  test('un filtro elegido se marca y su link lo quita, conservando los demás', () => {
    const page = site.page('/obras/tecnica/oleo/serie/marinas/');
    const g = grupos(page);
    assert.deepEqual(g['Técnica'][0], { texto: 'Óleo', href: '/mjbalbi/obras/serie/marinas/', activo: true });
    assert.deepEqual(g['Serie'][0], { texto: 'Marinas', href: '/mjbalbi/obras/tecnica/oleo/', activo: true });
    const oleo = page.querySelector('main nav.filtros a[aria-current="true"]');
    assert.match(oleo.querySelector('.visualmente-oculto').text, /quitar filtro/);
    // Quitar el único filtro vuelve a la galería completa.
    assert.equal(grupos(site.page('/obras/tecnica/oleo/'))['Técnica'][0].href, '/mjbalbi/obras/');
  });

  test('un filtro que dejaría la galería vacía se muestra, pero no es un link', () => {
    const g = grupos(site.page('/obras/tecnica/pastel/'));
    assert.deepEqual(
      g['Serie'].map((f) => [f.texto, f.href]),
      [
        ['Marinas', '/mjbalbi/obras/tecnica/pastel/serie/marinas/'],
        ['Retratos', null],
      ],
    );
    assert.equal(site.page('/obras/tecnica/pastel/').querySelectorAll('main nav.filtros .sin-obras').length, 1);
  });

  test('solo se generan las combinaciones con alguna Obra', () => {
    const vistas = site.pages().filter((p) => /^\/obras\/(tecnica|serie)\//.test(p));
    assert.ok(vistas.includes('/obras/tecnica/acrilico/serie/marinas/'));
    assert.ok(!vistas.includes('/obras/tecnica/pastel/serie/retratos/'));
    for (const vista of vistas) assert.ok(obras(site.page(vista)).length > 0, `${vista} está vacía`);
  });

  test('el título describe la combinación; la Serie va en el título de la pestaña y en su link', () => {
    const page = site.page('/obras/tecnica/oleo/serie/marinas/');
    assert.equal(page.querySelector('main h1').text.trim(), 'Obras en óleo');
    assert.match(page.querySelector('title').text, /Obras en óleo de la Serie Marinas/);
    assert.equal(page.querySelector('main .sobre-serie a').getAttribute('href'), '/mjbalbi/series/marinas/');
    assert.equal(site.page('/obras/serie/marinas/').querySelector('main h1').text.trim(), 'Obras');
  });

  test('los filtros se usan con el teclado: son links enfocables y los elegidos se anuncian', () => {
    const casos = {
      '/obras/': ['/mjbalbi/obras/'],
      '/obras/tecnica/oleo/': ['/mjbalbi/obras/'],
      '/obras/tecnica/pastel/serie/marinas/': ['/mjbalbi/obras/serie/marinas/', '/mjbalbi/obras/tecnica/pastel/'],
    };
    for (const [path, esperados] of Object.entries(casos)) {
      const links = site.page(path).querySelectorAll('main nav.filtros a');
      assert.ok(links.length > 0, `${path} no tiene filtros`);
      for (const a of links) {
        assert.ok(a.getAttribute('href'), `${path}: filtro sin href`);
        assert.ok(!(Number(a.getAttribute('tabindex')) < 0), `${path}: filtro fuera del orden de tabulación`);
      }
      const actuales = links.filter((a) => a.getAttribute('aria-current')).map((a) => a.getAttribute('href'));
      assert.deepEqual(actuales, esperados, path);
    }
  });

  test('los filtros usan el color secundario', () => {
    const cuerpos = reglasCss(site, site.page('/obras/'))
      .filter((r) => r.selector.split(',').some((s) => /\.filtros\b.*\ba\b/.test(s)))
      .map((r) => r.cuerpo)
      .join(';');
    assert.match(cuerpos, /var\(--color-secundario\)/);
  });
});
