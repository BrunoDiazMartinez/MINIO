/**
 * app.config.ts
 * Configuración general de la aplicación leída desde variables de entorno.
 * Centralizar aquí evita leer process.env en múltiples lugares del código.
 */

import 'dotenv/config';

export const appConfig = {
  /** Entorno: development | production | test */
  nodeEnv: process.env.NODE_ENV || 'development',

  /** Puerto en que escucha el servidor HTTP */
  port: parseInt(process.env.PORT || '3000', 10),

  /** Tamaño máximo de archivo en bytes */
  maxFileSizeBytes:
    parseInt(process.env.MAX_FILE_SIZE_MB || '50', 10) * 1024 * 1024,

  /**
   * Tipos MIME permitidos.
   * Si la variable de entorno está vacía, se permiten todos los tipos.
   */
  allowedFileTypes: process.env.ALLOWED_FILE_TYPES
    ? process.env.ALLOWED_FILE_TYPES.split(',').map((t) => t.trim())
    : [],
} as const;
