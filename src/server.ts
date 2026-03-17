/**
 * server.ts
 * Punto de entrada de la aplicación.
 * Inicializa MinIO, crea el bucket si no existe y arranca el servidor HTTP.
 */

import 'dotenv/config';
import { createApp } from './app';
import { ensureBucketExists } from './storage/minio.client';
import { appConfig } from './config/app.config';
import { minioConfig } from './config/minio.config';
import { logger } from './utils/logger';

async function bootstrap(): Promise<void> {
  try {
    // ── 1. Verificar/crear bucket de MinIO ─────────────────────────────
    logger.info('Verificando conexión con MinIO...');
    await ensureBucketExists(minioConfig.defaultBucket);

    // ── 2. Crear y arrancar servidor HTTP ──────────────────────────────
    const app = createApp();

    const server = app.listen(appConfig.port, () => {
      logger.info('='.repeat(50));
      logger.info(`Servidor corriendo en http://localhost:${appConfig.port}`);
      logger.info(`Entorno: ${appConfig.nodeEnv}`);
      logger.info(`MinIO: ${minioConfig.endPoint}:${minioConfig.port}`);
      logger.info(`Bucket: ${minioConfig.defaultBucket}`);
      logger.info('='.repeat(50));
    });

    // ── 3. Graceful shutdown ───────────────────────────────────────────
    const shutdown = (signal: string) => {
      logger.info(`${signal} recibido. Cerrando servidor...`);
      server.close(() => {
        logger.info('Servidor cerrado correctamente.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Error fatal al iniciar la aplicación:', { error });
    process.exit(1);
  }
}

bootstrap();
