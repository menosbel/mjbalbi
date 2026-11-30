import { siteConfig } from '../../site.config.mjs';
import type { Estado } from './obras';

/**
 * mailto: del botón "Consultar precio" de una Obra. El asunto depende del
 * Estado: por una Vendida se consulta por obras similares.
 */
export function consultaObra(titulo: string, estado: Estado) {
  const asunto = estado === 'vendida' ? `Obras similares a «${titulo}»` : `Consulta por la obra «${titulo}»`;
  return mailto(asunto);
}

/** mailto: al email de la artista con el asunto codificado (tildes, espacios, &, #, %, ?). */
export function mailto(asunto?: string) {
  const destino = `mailto:${siteConfig.email}`;
  return asunto ? `${destino}?subject=${encodeURIComponent(asunto)}` : destino;
}
