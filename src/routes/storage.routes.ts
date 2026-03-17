/**
 * storage.routes.ts
 * Definición de todas las rutas del módulo de almacenamiento.
 *
 * Prefijo base (registrado en app.ts): /api/storage
 *
 * Rutas disponibles:
 *   POST   /upload                          → Subir archivo
 *   GET    /files                           → Listar archivos
 *   GET    /files/:objectName               → Descargar archivo
 *   DELETE /files/:objectName               → Eliminar archivo
 *   GET    /files/:objectName/presigned     → Obtener URL firmada
 *   GET    /files/:objectName/info          → Metadatos del archivo
 */

import { Router } from 'express';
import { upload } from '../middlewares/upload.middleware';
import {
  uploadFile,
  listFiles,
  downloadFile,
  deleteFile,
  getPresignedUrl,
  getFileInfo,
} from '../controllers/storage.controller';

const router = Router();

// ── Subir ──────────────────────────────────────────────────────────────────
router.post('/upload', upload.single('file'), uploadFile);

// ── Listar ─────────────────────────────────────────────────────────────────
router.get('/files', listFiles);

// ── Info y descargas por nombre de objeto ──────────────────────────────────
// IMPORTANTE: las rutas más específicas (/presigned, /info) deben ir ANTES
// que la ruta genérica de descarga para evitar conflictos.
router.get('/files/:objectName/presigned', getPresignedUrl);
router.get('/files/:objectName/info', getFileInfo);
router.get('/files/:objectName', downloadFile);

// ── Eliminar ───────────────────────────────────────────────────────────────
router.delete('/files/:objectName', deleteFile);

export default router;
