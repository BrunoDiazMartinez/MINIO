/**
 * minio.config.ts
 * Configuración del cliente MinIO leída desde variables de entorno.
 *
 * En local:   MINIO_ENDPOINT=localhost
 * En Docker:  MINIO_ENDPOINT=minio  (nombre del servicio en docker-compose)
 * En prod:    MINIO_ENDPOINT=storage.tudominio.com  (con MINIO_USE_SSL=true)
 */

import 'dotenv/config';

export const minioConfig = {
  /** Host donde corre MinIO */
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',

  /** Puerto de la API S3 de MinIO */
  port: parseInt(process.env.MINIO_PORT || '9000', 10),

  /** Usar conexión SSL/TLS */
  useSSL: process.env.MINIO_USE_SSL === 'true',

  /** Access Key (usuario root o IAM key) */
  accessKey: process.env.MINIO_ACCESS_KEY || process.env.MINIO_ROOT_USER || '',

  /** Secret Key (contraseña root o IAM secret) */
  secretKey:
    process.env.MINIO_SECRET_KEY || process.env.MINIO_ROOT_PASSWORD || '',

  /** Bucket por defecto donde se almacenan los archivos */
  defaultBucket: process.env.MINIO_BUCKET_NAME || 'uploads',

  /** Región — en MinIO no es obligatorio, pero requerido por algunos SDKs S3 */
  region: process.env.MINIO_REGION || 'us-east-1',

  /**
   * Tiempo de expiración de Presigned URLs (en segundos).
   * Por defecto 1 hora.
   */
  presignedUrlExpiry: parseInt(
    process.env.MINIO_PRESIGNED_EXPIRY || '3600',
    10,
  ),
} as const;
