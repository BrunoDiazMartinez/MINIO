/**
 * storage.controller.ts
 * Capa de presentación: recibe requests HTTP, delega al servicio y responde.
 * No contiene lógica de negocio — solo orquesta el flujo HTTP.
 */

import { Request, Response, NextFunction } from 'express';
import { StorageService } from '../services/storage.service';
import { HttpError } from '../middlewares/error.middleware';
import { minioConfig } from '../config/minio.config';
import { logger } from '../utils/logger';

// Instancia única del servicio (se puede inyectar via DI si se escala a NestJS)
const storageService = new StorageService();

// ── Subir archivo ──────────────────────────────────────────────────────────

/**
 * POST /api/storage/upload
 * Body: multipart/form-data con campo "file"
 */
export async function uploadFile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.file) {
      throw new HttpError(400, 'No se recibió ningún archivo. Usa el campo "file".');
    }

    const result = await storageService.uploadFile(req.file);

    res.status(201).json({
      success: true,
      message: 'Archivo subido correctamente.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

// ── Listar archivos ────────────────────────────────────────────────────────

/**
 * GET /api/storage/files
 * Query params opcionales:
 *   - prefix: string  → filtrar por prefijo/carpeta virtual
 */
export async function listFiles(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const prefix = (req.query.prefix as string) || '';
    const files = await storageService.listFiles(prefix);

    res.status(200).json({
      success: true,
      bucket: minioConfig.defaultBucket,
      total: files.length,
      data: files,
    });
  } catch (error) {
    next(error);
  }
}

// ── Descargar archivo ──────────────────────────────────────────────────────

/**
 * GET /api/storage/files/:objectName
 * Descarga el archivo como stream binario.
 * El nombre del archivo original se recupera de los metadatos.
 */
export async function downloadFile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { objectName } = req.params;

    if (!objectName) {
      throw new HttpError(400, 'El parámetro objectName es requerido.');
    }

    const { stream, stat } = await storageService.downloadFile(objectName);

    // Recuperar nombre original desde los metadatos si existe
    const originalName =
      stat.metaData?.['x-original-name'] ||
      stat.metaData?.['X-Original-Name'];
    const decodedName = originalName
      ? decodeURIComponent(originalName as string)
      : objectName;

    res.setHeader('Content-Type', stat.metaData?.['content-type'] || 'application/octet-stream');
    res.setHeader('Content-Length', stat.size.toString());
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${decodedName}"`,
    );

    stream.pipe(res);

    stream.on('error', (err: Error) => {
      logger.error(`Error al enviar stream: ${err.message}`);
      if (!res.headersSent) {
        next(err);
      }
    });
  } catch (error) {
    next(error);
  }
}

// ── Eliminar archivo ───────────────────────────────────────────────────────

/**
 * DELETE /api/storage/files/:objectName
 */
export async function deleteFile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { objectName } = req.params;

    if (!objectName) {
      throw new HttpError(400, 'El parámetro objectName es requerido.');
    }

    await storageService.deleteFile(objectName);

    res.status(200).json({
      success: true,
      message: `Archivo "${objectName}" eliminado correctamente.`,
    });
  } catch (error) {
    next(error);
  }
}

// ── Presigned URL ──────────────────────────────────────────────────────────

/**
 * GET /api/storage/files/:objectName/presigned
 * Query params opcionales:
 *   - expiry: number  → segundos de validez (default: config)
 */
export async function getPresignedUrl(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { objectName } = req.params;
    const expiry = req.query.expiry
      ? parseInt(req.query.expiry as string, 10)
      : undefined;

    if (!objectName) {
      throw new HttpError(400, 'El parámetro objectName es requerido.');
    }

    // Verificar que el archivo existe antes de generar la URL
    await storageService.getFileInfo(objectName);

    const url = await storageService.getPresignedUrl(objectName, expiry);

    res.status(200).json({
      success: true,
      data: {
        objectName,
        url,
        expiresInSeconds: expiry || minioConfig.presignedUrlExpiry,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ── Info de archivo ────────────────────────────────────────────────────────

/**
 * GET /api/storage/files/:objectName/info
 * Devuelve metadatos del archivo (size, content-type, etag, etc.)
 */
export async function getFileInfo(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { objectName } = req.params;

    if (!objectName) {
      throw new HttpError(400, 'El parámetro objectName es requerido.');
    }

    const stat = await storageService.getFileInfo(objectName);

    res.status(200).json({
      success: true,
      data: {
        objectName,
        size: stat.size,
        lastModified: stat.lastModified,
        etag: stat.etag,
        contentType: stat.metaData?.['content-type'],
        metadata: stat.metaData,
      },
    });
  } catch (error) {
    next(error);
  }
}
