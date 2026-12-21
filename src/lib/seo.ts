// Metadatos para buscadores y redes (meta description, imagen para compartir,
// JSON-LD) a partir del contenido.
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { siteConfig } from '../../site.config.mjs';
import { formatMedidas, formatSoporte, formatTecnica, type DatosObra, type Foto } from './obras';
import { urlObra } from './urls';

/** URL absoluta de una ruta que ya incluye el base path (url(), Astro.url.pathname, getImage().src). */
export const absoluta = (path: string) => `${siteConfig.url}${path}`;

/**
 * Imagen para compartir en redes: JPG de hasta 1200 px de ancho, el formato y
 * tamaño que aceptan todas. Siempre da la misma URL para la misma foto.
 */
export async function imagenParaCompartir(src: ImageMetadata) {
  const imagen = await getImage({ src, format: 'jpg', width: Math.min(1200, src.width) });
  return { url: absoluta(imagen.src), width: Number(imagen.attributes.width), height: Number(imagen.attributes.height) };
}

/** JSON para un <script type="application/ld+json">, sin '<' que pueda cerrar el script. */
export const serializarJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Markdown → texto plano de una línea (para descriptions y JSON-LD). */
export function textoPlano(markdown = '') {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Los datos de una Obra que van en su description y su JSON-LD. */
type FichaObra = Pick<DatosObra, 'titulo' | 'tecnica' | 'soporte' | 'medidas' | 'año'>;

/** "Atardecer en el río, de María Julia Balbi. Óleo sobre lienzo, 60 × 80 × 3 cm, 2024. <descripción>" */
export function descripcionObra({ titulo, tecnica, soporte, medidas, año }: FichaObra, cuerpo?: string) {
  const tecnicaYSoporte = formatTecnica(tecnica) + (soporte ? ` sobre ${soporte}` : '');
  const datos = [tecnicaYSoporte, formatMedidas(medidas), año].filter(Boolean).join(', ');
  const ficha = `${titulo}, de ${siteConfig.artista}. ${datos}.`;
  const texto = textoPlano(cuerpo);
  return texto ? `${ficha} ${texto}` : ficha;
}

/**
 * Props de SEO para el <Base> de la página de una Obra:
 * <Base title={titulo} {...await seoObra(obra.id, obra.data, obra.body)}>
 */
export async function seoObra(slug: string, data: FichaObra & { fotos: Foto[] }, cuerpo?: string) {
  const principal = data.fotos[0];
  const imagen = await imagenParaCompartir(principal.src);
  return {
    description: descripcionObra(data, cuerpo),
    image: principal,
    type: 'article',
    jsonLd: jsonLdObra(data, { url: absoluta(urlObra(slug)), imagen: imagen.url, cuerpo }),
  };
}

const cm = (value: number) => ({ '@type': 'QuantitativeValue', value, unitCode: 'CMT', unitText: 'cm' });

/** JSON-LD schema.org VisualArtwork de una Obra. Omite los campos que la Obra no tiene. */
export function jsonLdObra(
  { titulo, tecnica, soporte, medidas, año }: FichaObra,
  { url, imagen, cuerpo }: { url: string; imagen: string; cuerpo?: string },
) {
  const descripcion = textoPlano(cuerpo);
  return {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: titulo,
    url,
    image: imagen,
    creator: { '@type': 'Person', name: siteConfig.artista },
    artform: 'Pintura',
    artMedium: formatTecnica(tecnica),
    ...(soporte && { artworkSurface: formatSoporte(soporte) }),
    ...(medidas && { height: cm(medidas.alto), width: cm(medidas.ancho) }),
    ...(medidas?.profundidad !== undefined && { depth: cm(medidas.profundidad) }),
    dateCreated: String(año),
    ...(descripcion && { description: descripcion }),
  };
}
