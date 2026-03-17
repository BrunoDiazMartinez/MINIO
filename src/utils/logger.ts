/**
 * logger.ts
 * Logger centralizado usando Winston.
 *
 * Niveles: error | warn | info | http | debug
 * En producción solo se muestran error/warn/info.
 * En desarrollo se muestran todos los niveles (incluso http y debug).
 */

import winston from 'winston';
import { appConfig } from '../config/app.config';

const { combine, timestamp, colorize, printf, json } = winston.format;

// ── Formato legible para consola ───────────────────────────────────────────
const consoleFormat = printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${level}]: ${message}${metaStr}`;
});

// ── Transports ─────────────────────────────────────────────────────────────
const transports: winston.transport[] = [
  new winston.transports.Console({
    format: combine(
      colorize({ all: true }),
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      consoleFormat,
    ),
  }),
];

// En producción también se escribe a archivo
if (appConfig.nodeEnv === 'production') {
  transports.push(
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      format: combine(timestamp(), json()),
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: combine(timestamp(), json()),
    }),
  );
}

// ── Instancia exportada ────────────────────────────────────────────────────
export const logger = winston.createLogger({
  level: appConfig.nodeEnv === 'production' ? 'info' : 'debug',
  transports,
});
