/**
 * error.middleware.ts
 * Middleware global de manejo de errores para Express.
 * Debe registrarse DESPUÉS de todas las rutas en app.ts.
 */

import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { logger } from '../utils/logger';

// ── Clase de error con status HTTP ─────────────────────────────────────────
export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

// ── Handler global de errores ──────────────────────────────────────────────
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // Errores de Multer (tamaño o tipo de archivo)
  if (err instanceof multer.MulterError) {
    logger.warn(`Multer error: ${err.message}`);
    res.status(400).json({
      success: false,
      error:
        err.code === 'LIMIT_FILE_SIZE'
          ? 'El archivo supera el tamaño máximo permitido.'
          : err.message,
    });
    return;
  }

  // Errores HTTP controlados
  if (err instanceof HttpError) {
    logger.warn(`HTTP ${err.statusCode}: ${err.message}`);
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
    });
    return;
  }

  // Errores de validación de tipo de archivo (del fileFilter de Multer)
  if (err.message?.includes('Tipo de archivo no permitido')) {
    logger.warn(`File type error: ${err.message}`);
    res.status(415).json({
      success: false,
      error: err.message,
    });
    return;
  }

  // Error genérico no controlado
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({
    success: false,
    error: 'Error interno del servidor.',
  });
}
