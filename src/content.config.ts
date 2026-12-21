import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { siteConfig } from '../site.config.mjs';
import { conFotoPendiente } from './lib/foto-pendiente';
import { globPorSlug } from './lib/slugs';

const contentDir = (collection: string) => `${siteConfig.contentDir.replace(/\/+$/, '')}/${collection}`;

// Cada Obra es `obras/<slug>.md` o `obras/<slug>/index.md`, con sus fotos al lado.
// Una foto que falta o no carga se reemplaza por la foto genérica (lib/foto-pendiente).
const obras = defineCollection({
  loader: conFotoPendiente(globPorSlug({ base: contentDir('obras'), coleccion: 'obras' })),
  schema: ({ image }) =>
    z.object({
      titulo: z.string().min(1),
      fotos: z
        .array(
          z.object({
            src: image(),
            alt: z.string().trim().min(1, 'Cada foto necesita texto alternativo (alt)'),
          }),
        )
        .min(1, 'La Obra necesita al menos una foto'),
      medidas: z
        .object({
          alto: z.number().positive(),
          ancho: z.number().positive(),
          profundidad: z.number().positive().optional(),
        })
        .optional(),
      tecnica: z.array(z.string().trim().toLowerCase().min(1)).min(1, 'La Obra necesita al menos una Técnica'),
      soporte: z.string().min(1).optional(),
      año: z.number().int(),
      enmarcada: z.boolean().optional(),
      destacada: z.boolean().default(false),
      serie: reference('series').optional(),
    }),
});

// Cada Serie es `series/<slug>.md` o `series/<slug>/index.md`; el cuerpo es el texto de la artista.
const series = defineCollection({
  loader: globPorSlug({ base: contentDir('series'), coleccion: 'series' }),
  schema: z.object({
    nombre: z.string().min(1),
  }),
});

// Una línea de la Trayectoria: año (2019 o "2008–2012") y texto.
const antecedente = z.object({
  año: z.union([z.number().int(), z.string().min(1)]).transform(String),
  texto: z.string().min(1),
});

// Textos de la página Sobre mí: `sobre-mi/biografia.md`, `sobre-mi/statement.md`
// y `sobre-mi/trayectoria.md`. Cada uno se identifica por el nombre del archivo.
// La Trayectoria va en el frontmatter de trayectoria.md; el de biografia.md puede
// traer la foto de la artista y una bajada que va a su lado. `sobre-mi/presentacion.md`
// es el texto del inicio; su `portada` (el slug de una Obra) elige la obra de fondo.
const sobreMi = defineCollection({
  loader: glob({ pattern: '*.md', base: contentDir('sobre-mi') }),
  schema: ({ image }) =>
    z.object({
      portada: reference('obras').optional(),
      foto: z
        .object({
          src: image(),
          alt: z.string().trim().min(1, 'La foto necesita texto alternativo (alt)'),
        })
        .optional(),
      bajada: z.string().trim().min(1).optional(),
      formacion: z.array(antecedente).default([]),
      exposiciones: z.array(antecedente).default([]),
      premios: z.array(antecedente).default([]),
    }),
});

export const collections = { obras, series, sobreMi };
