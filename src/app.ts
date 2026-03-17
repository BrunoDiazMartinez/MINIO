/**
 * app.ts
 * Configuración y construcción de la aplicación Express.
 * Separado de server.ts para facilitar testing unitario e integración.
 */

import 'dotenv/config';
import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import storageRoutes from './routes/storage.routes';
import { errorHandler } from './middlewares/error.middleware';
import { logger } from './utils/logger';

// ── Factory de aplicación ──────────────────────────────────────────────────
export function createApp(): Application {
  const app = express();

  // ── Seguridad básica ─────────────────────────────────────────────────
  app.use(helmet());

  // ── Parsers ──────────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // ── Logging HTTP ─────────────────────────────────────────────────────
  app.use(
    morgan('combined', {
      stream: {
        write: (message: string) => logger.http(message.trim()),
      },
    }),
  );

  // ── Health check ─────────────────────────────────────────────────────
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // ── Rutas de la API ───────────────────────────────────────────────────
  app.use('/api/storage', storageRoutes);

  // ── 404 ───────────────────────────────────────────────────────────────
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ success: false, error: 'Ruta no encontrada.' });
  });

  // ── Error handler global (debe ser el último middleware) ──────────────
  app.use(errorHandler);

  return app;
}
