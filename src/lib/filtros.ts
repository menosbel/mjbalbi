// Filtros de la galería: una Técnica, un Estado y una Serie, combinables. Cada
// combinación con alguna Obra es una vista estática de /obras/ con su propia URL
// (/obras/tecnica/oleo/estado/disponible/); sin JS, los filtros son links comunes.
import { getCollection, type CollectionEntry } from 'astro:content';
import { ETIQUETA_ESTADO, ETIQUETA_TECNICA, TECNICAS, type Estado, type Tecnica } from './obras';
import { url } from './urls';

type Obra = CollectionEntry<'obras'>;
type Serie = CollectionEntry<'series'>;

/** Los filtros elegidos: a lo sumo uno por categoría. */
export interface Seleccion {
  tecnica?: Tecnica;
  estado?: Estado;
  serie?: string;
}

/** Slug de una Técnica para la URL: 'acrílico' → 'acrilico'. */
export const slugTecnica = (tecnica: Tecnica) => tecnica.normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Orden de los filtros por Estado. */
const ESTADOS_FILTRO = ['disponible', 'vendida', 'reservada'] as const satisfies readonly Estado[];

/** El Estado en plural, para el título de la vista ('Obras disponibles'). */
const PLURAL_ESTADO: Record<Estado, string> = {
  disponible: 'disponibles',
  reservada: 'reservadas',
  vendida: 'vendidas',
};

/** Los segmentos de la URL de una Selección, sin /obras/: 'tecnica/oleo/estado/disponible'. */
export function rutaSeleccion({ tecnica, estado, serie }: Seleccion) {
  const partes: string[] = [];
  if (tecnica) partes.push('tecnica', slugTecnica(tecnica));
  if (estado) partes.push('estado', estado);
  if (serie) partes.push('serie', serie);
  return partes.join('/');
}

/** URL de la vista de una Selección; sin filtros, la galería completa. */
export function urlSeleccion(seleccion: Seleccion) {
  const ruta = rutaSeleccion(seleccion);
  return url(ruta ? `/obras/${ruta}/` : '/obras/');
}

/** Las Obras que cumplen todos los filtros de la Selección, en el mismo orden. */
export const filtrarObras = <T extends Obra>(obras: readonly T[], { tecnica, estado, serie }: Seleccion) =>
  obras.filter(
    (o) =>
      (!tecnica || o.data.tecnica === tecnica) &&
      (!estado || o.data.estado === estado) &&
      (!serie || o.data.serie?.id === serie),
  );

/** Las Series con al menos una Obra, por nombre. */
export async function seriesConObras(obras: readonly Obra[]) {
  return (await getCollection('series'))
    .filter((s) => obras.some((o) => o.data.serie?.id === s.id))
    .sort((a, b) => a.data.nombre.localeCompare(b.data.nombre, 'es'));
}

/** Las opciones de cada categoría que tienen alguna Obra, en el orden en que se muestran. */
function opciones(obras: readonly Obra[], series: Serie[]) {
  return {
    tecnicas: TECNICAS.filter((t) => obras.some((o) => o.data.tecnica === t)),
    estados: ESTADOS_FILTRO.filter((e) => obras.some((o) => o.data.estado === e)),
    series,
  };
}

/** Todas las Selecciones con al menos un filtro y al menos una Obra: las vistas a generar. */
export async function seleccionesConObras(obras: readonly Obra[]): Promise<Seleccion[]> {
  const { tecnicas, estados, series } = opciones(obras, await seriesConObras(obras));
  const selecciones: Seleccion[] = [];
  for (const tecnica of [undefined, ...tecnicas])
    for (const estado of [undefined, ...estados])
      for (const serie of [undefined, ...series.map((s) => s.id)]) {
        const seleccion = { tecnica, estado, serie };
        if ((tecnica || estado || serie) && filtrarObras(obras, seleccion).length > 0) selecciones.push(seleccion);
      }
  return selecciones;
}

export interface Filtro {
  texto: string;
  /** Si está elegido: su link lo quita. */
  activo: boolean;
  /** A dónde lleva: la Selección actual con este filtro puesto o quitado. Sin href si no quedaría ninguna Obra. */
  href?: string;
}

/** Una categoría de filtros (Técnica, Estado, Serie) con su rótulo. */
export interface GrupoFiltros {
  id: string;
  titulo: string;
  filtros: Filtro[];
}

export interface FiltrosGaleria {
  /** Quita todos los filtros. */
  todas: { texto: string; href: string; activo: boolean };
  grupos: GrupoFiltros[];
}

/**
 * Los filtros de la galería vistos desde la Selección actual. Cada filtro
 * reemplaza el de su categoría y conserva los de las otras; uno ya elegido se
 * quita. Las categorías sin opciones no aparecen.
 */
export async function filtrosGaleria(obras: readonly Obra[], actual: Seleccion = {}): Promise<FiltrosGaleria> {
  const { tecnicas, estados, series } = opciones(obras, await seriesConObras(obras));

  const filtro = <K extends keyof Seleccion>(clave: K, valor: NonNullable<Seleccion[K]>, texto: string): Filtro => {
    const activo = actual[clave] === valor;
    const destino = { ...actual, [clave]: activo ? undefined : valor };
    return { texto, activo, href: filtrarObras(obras, destino).length > 0 ? urlSeleccion(destino) : undefined };
  };

  const grupos: GrupoFiltros[] = [
    { id: 'tecnica', titulo: 'Técnica', filtros: tecnicas.map((t) => filtro('tecnica', t, ETIQUETA_TECNICA[t])) },
    { id: 'estado', titulo: 'Estado', filtros: estados.map((e) => filtro('estado', e, ETIQUETA_ESTADO[e])) },
    { id: 'serie', titulo: 'Serie', filtros: series.map((s) => filtro('serie', s.id, s.data.nombre)) },
  ];
  const activo = !actual.tecnica && !actual.estado && !actual.serie;
  return {
    todas: { texto: 'Todas', href: url('/obras/'), activo },
    grupos: grupos.filter((g) => g.filtros.length > 0),
  };
}

/** El h1 de una vista: Técnica y Estado ('Obras en óleo disponibles'). La Serie no: va en su link. */
export function encabezadoSeleccion({ tecnica, estado }: Seleccion) {
  return ['Obras', tecnica && `en ${tecnica}`, estado && PLURAL_ESTADO[estado]]
    .filter(Boolean)
    .join(' ');
}

/** El título completo de una vista, con la Serie: 'Obras en óleo disponibles de la Serie Marinas'. */
export const tituloSeleccion = (seleccion: Seleccion, serie?: Serie) =>
  [encabezadoSeleccion(seleccion), serie && `de la Serie ${serie.data.nombre}`].filter(Boolean).join(' ');
