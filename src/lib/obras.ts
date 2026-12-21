// Vocabulario de las Obras (ver GLOSSARY.md): valores válidos, sus textos
// visibles, los tipos de los datos de una Obra y consultas sobre listas de Obras.
import type { CollectionEntry } from 'astro:content';

/** La Técnica de una Obra (uno o más medios) en una línea: ['acrílico', 'óleo'] → 'Acrílico, óleo'. */
export const formatTecnica = (tecnica: readonly string[]) => mayusculaInicial(tecnica.join(', '));

/** Slug de una Técnica para la URL: 'serigrafía textil' → 'serigrafia-textil'. */
export const slugTecnica = (tecnica: string) =>
  tecnica
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Tipos de los datos de una Obra, inferidos del esquema de contenido (content.config.ts).
export type DatosObra = CollectionEntry<'obras'>['data'];
/** { alto, ancho, profundidad? } en cm. */
export type Medidas = NonNullable<DatosObra['medidas']>;
/** { src: ImageMetadata, alt } */
export type Foto = DatosObra['fotos'][number];

/** "60 × 80 cm" o "60 × 80 × 3 cm" (alto × ancho × profundidad); "" si la Obra no tiene medidas. */
export function formatMedidas(medidas?: Medidas) {
  if (!medidas) return '';
  const { alto, ancho, profundidad } = medidas;
  const partes = [alto, ancho, profundidad].filter((n) => n !== undefined);
  return `${partes.map(formatNumero).join(' × ')} cm`;
}

const formatNumero = (n: number) => n.toLocaleString('es-AR');

/** El Soporte como se muestra: con mayúscula inicial ('lienzo' → 'Lienzo'). */
export const formatSoporte = (soporte: string) => mayusculaInicial(soporte);

const mayusculaInicial = (texto: string) => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);

interface ObraConDatos {
  data: { serie?: { id: string } };
}

/** Las Obras de una Serie, en el mismo orden en que vienen. */
export const obrasDeSerie = <T extends ObraConDatos>(obras: readonly T[], serie: string) =>
  obras.filter((o) => o.data.serie?.id === serie);

