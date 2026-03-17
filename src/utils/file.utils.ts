/**
 * file.utils.ts
 * Utilidades para manipulación y validación de archivos.
 */

import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { appConfig } from '../config/app.config';

// ── Tipos ──────────────────────────────────────────────────────────────────

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

// ── Generación de nombre único ─────────────────────────────────────────────

/**
 * Genera un nombre de archivo único preservando la extensión original.
 * Formato: <uuid>-<timestamp>.<ext>
 *
 * Esto evita colisiones y sobreescritura de archivos existentes.
 */
export function generateUniqueFileName(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  const timestamp = Date.now();
  return `${uuidv4()}-${timestamp}${ext}`;
}

// ── Validación de archivo ──────────────────────────────────────────────────

/**
 * Valida el tamaño y tipo MIME de un archivo.
 * Si ALLOWED_FILE_TYPES está vacío, se aceptan todos los tipos.
 */
export function validateFile(
  mimetype: string,
  sizeInBytes: number,
): FileValidationResult {
  // Validar tamaño
  if (sizeInBytes > appConfig.maxFileSizeBytes) {
    const maxMB = appConfig.maxFileSizeBytes / (1024 * 1024);
    return {
      valid: false,
      error: `El archivo supera el tamaño máximo permitido de ${maxMB} MB.`,
    };
  }

  // Validar tipo MIME (si hay restricciones configuradas)
  if (
    appConfig.allowedFileTypes.length > 0 &&
    !appConfig.allowedFileTypes.includes(mimetype)
  ) {
    return {
      valid: false,
      error: `Tipo de archivo no permitido: ${mimetype}. Tipos aceptados: ${appConfig.allowedFileTypes.join(', ')}.`,
    };
  }

  return { valid: true };
}

// ── Helpers ────────────────────────────────────────────────────────────────

/** Convierte bytes a una cadena legible (KB, MB, GB) */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
