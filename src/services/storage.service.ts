/**
 * storage.service.ts
 * Capa de servicio: toda la lógica de negocio relacionada con MinIO.
 * Los controllers solo llaman métodos de este servicio.
 */

import { Readable } from 'stream';
import * as Minio from 'minio';
import { getMinioClient } from '../storage/minio.client';
import { minioConfig } from '../config/minio.config';
import { generateUniqueFileName } from '../utils/file.utils';
import { logger } from '../utils/logger';
import { HttpError } from '../middlewares/error.middleware';

// ── Tipos ──────────────────────────────────────────────────────────────────

export interface UploadResult {
  objectName: string;
  bucket: string;
  size: number;
  mimetype: string;
  originalName: string;
  etag: string;
  url: string;
}

export interface FileInfo {
  name: string;
  size: number;
  lastModified: Date;
  etag: string;
}

// ── Servicio ───────────────────────────────────────────────────────────────

export class StorageService {
  private client: Minio.Client;
  private bucket: string;

  constructor(bucket?: string) {
    this.client = getMinioClient();
    this.bucket = bucket || minioConfig.defaultBucket;
  }

  // ── Subir archivo ──────────────────────────────────────────────────────

  /**
   * Sube un archivo al bucket de MinIO.
   * El nombre se genera automáticamente con UUID para evitar colisiones.
   */
  async uploadFile(file: Express.Multer.File): Promise<UploadResult> {
    const objectName = generateUniqueFileName(file.originalname);

    const metadata = {
      'Content-Type': file.mimetype,
      'X-Original-Name': encodeURIComponent(file.originalname),
    };

    logger.info(`Subiendo archivo: ${objectName} (${file.size} bytes)`);

    const uploadInfo = await this.client.putObject(
      this.bucket,
      objectName,
      file.buffer,
      file.size,
      metadata,
    );

    const url = await this.getPresignedUrl(objectName);

    return {
      objectName,
      bucket: this.bucket,
      size: file.size,
      mimetype: file.mimetype,
      originalName: file.originalname,
      etag: uploadInfo.etag,
      url,
    };
  }

  // ── Listar archivos ────────────────────────────────────────────────────

  /**
   * Lista todos los objetos del bucket con sus metadatos básicos.
   * Soporta un prefijo opcional para filtrar por "carpetas" virtuales.
   */
  listFiles(prefix: string = ''): Promise<FileInfo[]> {
    return new Promise((resolve, reject) => {
      const files: FileInfo[] = [];
      const stream = this.client.listObjectsV2(this.bucket, prefix, true);

      stream.on('data', (obj: Minio.BucketItem) => {
        if (obj.name) {
          files.push({
            name: obj.name,
            size: obj.size ?? 0,
            lastModified: obj.lastModified ?? new Date(),
            etag: obj.etag ?? '',
          });
        }
      });

      stream.on('error', (err: Error) => {
        logger.error(`Error listando archivos: ${err.message}`);
        reject(err);
      });

      stream.on('end', () => {
        logger.info(`${files.length} archivo(s) listado(s) en "${this.bucket}"`);
        resolve(files);
      });
    });
  }

  // ── Descargar archivo ──────────────────────────────────────────────────

  /**
   * Descarga un archivo como stream y retorna también sus metadatos.
   * El controller es responsable de pipar el stream a la respuesta HTTP.
   */
  async downloadFile(
    objectName: string,
  ): Promise<{ stream: Readable; stat: Minio.BucketItemStat }> {
    // Verificar que existe antes de intentar descargar
    let stat: Minio.BucketItemStat;
    try {
      stat = await this.client.statObject(this.bucket, objectName);
    } catch (err: unknown) {
      const error = err as { code?: string };
      if (error.code === 'NotFound') {
        throw new HttpError(404, `Archivo no encontrado: ${objectName}`);
      }
      throw err;
    }

    const stream = await this.client.getObject(this.bucket, objectName);
    logger.info(`Descargando: ${objectName}`);

    return { stream, stat };
  }

  // ── Eliminar archivo ───────────────────────────────────────────────────

  /**
   * Elimina un objeto del bucket.
   * Lanza HttpError 404 si el archivo no existe.
   */
  async deleteFile(objectName: string): Promise<void> {
    // Verificar existencia antes de eliminar
    try {
      await this.client.statObject(this.bucket, objectName);
    } catch (err: unknown) {
      const error = err as { code?: string };
      if (error.code === 'NotFound') {
        throw new HttpError(404, `Archivo no encontrado: ${objectName}`);
      }
      throw err;
    }

    await this.client.removeObject(this.bucket, objectName);
    logger.info(`Archivo eliminado: ${objectName}`);
  }

  // ── Presigned URL ──────────────────────────────────────────────────────

  /**
   * Genera una URL firmada (presigned) para acceso temporal directo al archivo.
   * Útil para descargas desde el frontend sin pasar por el backend.
   */
  async getPresignedUrl(
    objectName: string,
    expirySeconds: number = minioConfig.presignedUrlExpiry,
  ): Promise<string> {
    return this.client.presignedGetObject(
      this.bucket,
      objectName,
      expirySeconds,
    );
  }

  // ── Info de archivo ────────────────────────────────────────────────────

  /**
   * Devuelve metadatos de un objeto (tamaño, content-type, etag, etc.)
   */
  async getFileInfo(objectName: string): Promise<Minio.BucketItemStat> {
    try {
      return await this.client.statObject(this.bucket, objectName);
    } catch (err: unknown) {
      const error = err as { code?: string };
      if (error.code === 'NotFound') {
        throw new HttpError(404, `Archivo no encontrado: ${objectName}`);
      }
      throw err;
    }
  }
}
