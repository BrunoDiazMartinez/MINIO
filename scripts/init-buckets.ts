/**
 * scripts/init-buckets.ts
 * Script de inicialización de buckets en MinIO.
 *
 * Uso:
 *   npm run init-buckets
 *   ts-node scripts/init-buckets.ts
 *
 * Útil para:
 *   - Crear múltiples buckets al arrancar en un entorno nuevo
 *   - Configurar políticas de acceso público/privado
 *   - Inicializar datos de prueba
 */

import 'dotenv/config';
import * as Minio from 'minio';
import { minioConfig } from '../src/config/minio.config';

// ── Cliente MinIO ──────────────────────────────────────────────────────────
const client = new Minio.Client({
  endPoint: minioConfig.endPoint,
  port: minioConfig.port,
  useSSL: minioConfig.useSSL,
  accessKey: minioConfig.accessKey,
  secretKey: minioConfig.secretKey,
});

// ── Buckets a crear ────────────────────────────────────────────────────────
// Añade aquí todos los buckets que necesite tu aplicación
const bucketsToCreate: Array<{
  name: string;
  region: string;
  policy?: 'public-read' | 'private';
}> = [
  {
    name: minioConfig.defaultBucket,
    region: minioConfig.region,
    policy: 'private', // Los downloads requieren presigned URL
  },
  // Ejemplo de bucket público (para assets, imágenes de perfil, etc.)
  // { name: 'public-assets', region: minioConfig.region, policy: 'public-read' },
];

// ── Política de lectura pública ────────────────────────────────────────────
function buildPublicReadPolicy(bucketName: string): string {
  return JSON.stringify({
    Version: '2012-10-17',
    Statement: [
      {
        Effect: 'Allow',
        Principal: { AWS: ['*'] },
        Action: ['s3:GetObject'],
        Resource: [`arn:aws:s3:::${bucketName}/*`],
      },
    ],
  });
}

// ── Función principal ──────────────────────────────────────────────────────
async function initBuckets(): Promise<void> {
  console.log('\n🚀 Iniciando configuración de buckets en MinIO...\n');
  console.log(
    `Conectando a: ${minioConfig.useSSL ? 'https' : 'http'}://${minioConfig.endPoint}:${minioConfig.port}\n`,
  );

  for (const bucketDef of bucketsToCreate) {
    try {
      const exists = await client.bucketExists(bucketDef.name);

      if (!exists) {
        await client.makeBucket(bucketDef.name, bucketDef.region);
        console.log(`✅ Bucket creado: "${bucketDef.name}"`);
      } else {
        console.log(`⏩ Bucket ya existe: "${bucketDef.name}"`);
      }

      // Aplicar política si se especificó
      if (bucketDef.policy === 'public-read') {
        const policy = buildPublicReadPolicy(bucketDef.name);
        await client.setBucketPolicy(bucketDef.name, policy);
        console.log(`   📢 Política pública aplicada a "${bucketDef.name}"`);
      }
    } catch (err) {
      console.error(`❌ Error con bucket "${bucketDef.name}":`, err);
    }
  }

  console.log('\n✨ Inicialización completada.\n');
}

initBuckets().catch((err) => {
  console.error('Error fatal:', err);
  process.exit(1);
});
