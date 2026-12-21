import { siteConfig } from '../../site.config.mjs';

/** mailto: del botón "Consultar precio" de una Obra, con su título en el asunto. */
export const consultaObra = (titulo: string) => mailto(`Consulta por la obra «${titulo}»`);

/** mailto: al email de la artista con el asunto codificado (tildes, espacios, &, #, %, ?). */
export function mailto(asunto?: string) {
  const destino = `mailto:${siteConfig.email}`;
  return asunto ? `${destino}?subject=${encodeURIComponent(asunto)}` : destino;
}
