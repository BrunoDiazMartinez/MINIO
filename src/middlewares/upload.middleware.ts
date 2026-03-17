/**
 * upload.middleware.ts
 * Middleware de Multer para recibir archivos en memoria.
 *
 * Usamos memoryStorage porque los archivos se pasan directamente a MinIO
 * sin tocar el disco local, lo que es más eficiente y seguro.
 */

import multer from 'multer';
import { appConfig } from '../config/app.config';
import { validateFile } from '../utils/file.utils';
import { Request } from 'express';

// ── Configuración de almacenamiento en memoria ─────────────────────────────
const storage = multer.memoryStorage();

// ── Filtro de tipos de archivo ─────────────────────────────────────────────
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  const result = validateFile(file.mimetype, 0); // El tamaño se valida luego con limits

  if (!result.valid && result.error) {
    // Pasar error tipado correctamente para Multer
    cb(new Error(result.error));
  } else {
    cb(null, true);
  }
};

// ── Instancia de Multer ────────────────────────────────────────────────────
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: appConfig.maxFileSizeBytes,
    files: 1, // Un archivo por request (cambiar si se necesita bulk upload)
  },
});
