/**
 * minio.client.ts
 * Singleton del cliente oficial de MinIO.
 *
 * Al importar este módulo obtienes siempre la misma instancia
 * conectada y ya inicializada con la configuración de minio.config.ts
 */

import * as Minio from 'minio';
import { minioConfig } from '../config/minio.config';
import { logger } from '../utils/logger';

// ── Instancia Singleton ────────────────────────────────────────────────────
let minioClientInstance: Minio.Client | null = null;

/**
 * Devuelve (o crea si no existe) el cliente MinIO.
 * El patrón singleton garantiza una sola conexión reutilizada en toda la app.
 */
export function getMinioClient(): Minio.Client {
  if (!minioClientInstance) {
    minioClientInstance = new Minio.Client({
      endPoint: minioConfig.endPoint,
      port: minioConfig.port,
      useSSL: minioConfig.useSSL,
      accessKey: minioConfig.accessKey,
      secretKey: minioConfig.secretKey,
    });

    logger.info(
      `MinIO client initialized → ${minioConfig.useSSL ? 'https' : 'http'}://${minioConfig.endPoint}:${minioConfig.port}`,
    );
  }

  return minioClientInstance;
}

// ── Helpers de bucket ──────────────────────────────────────────────────────

/**
 * Verifica si un bucket existe; si no, lo crea con la región configurada.
 * Se llama automáticamente al arrancar la aplicación.
 */
export async function ensureBucketExists(
  bucketName: string = minioConfig.defaultBucket,
): Promise<void> {
  const client = getMinioClient();

  const exists = await client.bucketExists(bucketName);

  if (!exists) {
    await client.makeBucket(bucketName, minioConfig.region);
    logger.info(`Bucket creado: "${bucketName}" (región: ${minioConfig.region})`);
  } else {
    logger.info(`Bucket verificado: "${bucketName}" ya existe.`);
  }
}
