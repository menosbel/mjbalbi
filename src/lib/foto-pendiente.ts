// Foto genérica para las Obras cuya foto todavía no se cargó: si el archivo de
// una foto no existe, está vacío o no es una imagen, el build usa
// src/assets/foto-pendiente.jpg en su lugar (con un aviso) en vez de fallar.
import { closeSync, existsSync, openSync, readSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader } from 'astro/loaders';

const FOTO_PENDIENTE = 'src/assets/foto-pendiente.jpg';

/** Envuelve el loader de Obras: antes de validar cada una, reemplaza sus fotos que no cargan. */
export function conFotoPendiente(loader: Loader): Loader {
  return {
    ...loader,
    load: (context) => {
      const pendiente = fileURLToPath(new URL(FOTO_PENDIENTE, context.config.root));
      return loader.load({
        ...context,
        parseData: (props) => {
          const { id, data, filePath } = props;
          if (filePath && Array.isArray(data.fotos)) {
            const carpeta = dirname(resolve(filePath));
            for (const foto of data.fotos) {
              if (typeof foto?.src !== 'string' || /^[a-z]+:\/\//i.test(foto.src)) continue;
              if (esImagen(resolve(carpeta, foto.src))) continue;
              context.logger.warn(`"${id}": la foto ${foto.src} no existe o no carga; se muestra la foto genérica.`);
              const ruta = relative(carpeta, pendiente);
              foto.src = ruta.startsWith('.') ? ruta : `./${ruta}`;
            }
          }
          return context.parseData(props);
        },
      });
    },
  };
}

/** Si el archivo existe y empieza como un JPG, PNG, WebP, GIF o AVIF. */
function esImagen(archivo: string) {
  if (!existsSync(archivo) || !statSync(archivo).isFile()) return false;
  const cabecera = Buffer.alloc(12);
  const fd = openSync(archivo, 'r');
  try {
    readSync(fd, cabecera, 0, 12, 0);
  } finally {
    closeSync(fd);
  }
  const ascii = (desde: number, hasta: number) => cabecera.toString('latin1', desde, hasta);
  return (
    (cabecera[0] === 0xff && cabecera[1] === 0xd8 && cabecera[2] === 0xff) ||
    ascii(1, 4) === 'PNG' ||
    (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') ||
    ascii(0, 3) === 'GIF' ||
    ascii(4, 8) === 'ftyp'
  );
}
