# MinIO Storage Backend

Backend de almacenamiento de archivos con **Node.js + TypeScript + Express** y **MinIO** como almacenamiento de objetos compatible con S3.

---

## Tabla de contenido

- [Arquitectura](#arquitectura)
- [Requisitos](#requisitos)
- [Inicio rápido (Docker)](#inicio-rápido-docker)
- [Desarrollo local sin Docker](#desarrollo-local-sin-docker)
- [Variables de entorno](#variables-de-entorno)
- [API Reference](#api-reference)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Flujo de datos](#flujo-de-datos)
- [Consumo desde frontend](#consumo-desde-frontend)
- [Migración a producción](#migración-a-producción)

---

## Arquitectura

```
┌─────────────┐     HTTP      ┌─────────────────────┐     S3 API    ┌──────────────┐
│   Cliente   │ ────────────► │  Node.js Backend     │ ────────────► │    MinIO     │
│ (curl/fetch)│               │  Express + TypeScript │               │  (S3-compat) │
└─────────────┘               └─────────────────────┘               └──────────────┘
                                        │
                               ┌────────┴────────┐
                               │  Capas internas  │
                               │  ─────────────  │
                               │  routes/         │
                               │  controllers/    │
                               │  services/       │
                               │  storage/        │
                               │  middlewares/    │
                               │  config/         │
                               │  utils/          │
                               └─────────────────┘
```

---

## Requisitos

| Herramienta              | Versión mínima |
| ------------------------ | -------------- |
| Docker                   | 24.x           |
| Docker Compose           | 2.x            |
| Node.js (solo dev local) | 18.x           |

---

## Inicio rápido (Docker)

### 1. Clonar y configurar entorno

```bash
git clone <repo-url>
cd MINIO

# Copiar variables de entorno
cp .env.example .env
```

> Edita `.env` si quieres cambiar credenciales o puertos.

### 2. Levantar todos los servicios con un solo comando

```bash
docker-compose up --build
```

Esto levanta:

- **MinIO** en `http://localhost:9000` (API S3)
- **Panel web MinIO** en `http://localhost:9001`
- **Backend** en `http://localhost:3000`

### 3. Verificar que funciona

```bash
# Health check del backend
curl http://localhost:3000/health

# Subir un archivo de prueba
curl -X POST http://localhost:3000/api/storage/upload \
  -F "file=@/ruta/a/tu/archivo.pdf"

# Listar archivos
curl http://localhost:3000/api/storage/files
```

### 4. Acceder al panel web de MinIO

- URL: http://localhost:9001
- Usuario: `minioadmin`
- Contraseña: `minioadmin123`

---

## Desarrollo local sin Docker

### 1. Levantar solo MinIO con Docker

```bash
docker-compose up minio
```

### 2. Instalar dependencias del backend

```bash
npm install
```

### 3. Configurar `.env` para modo local

```env
MINIO_ENDPOINT=localhost   # ← localhost cuando no usas Docker para el backend
```

### 4. Inicializar buckets (opcional, el servidor lo hace automáticamente)

```bash
npm run init-buckets
```

### 5. Arrancar en modo desarrollo

```bash
npm run dev
```

El servidor recargará automáticamente al detectar cambios en `src/`.

---

## Variables de entorno

| Variable                 | Descripción                                | Default       |
| ------------------------ | ------------------------------------------ | ------------- |
| `NODE_ENV`               | Entorno (`development`/`production`)       | `development` |
| `PORT`                   | Puerto del backend                         | `3000`        |
| `MINIO_ROOT_USER`        | Usuario administrador de MinIO             | —             |
| `MINIO_ROOT_PASSWORD`    | Contraseña (mínimo 8 chars)                | —             |
| `MINIO_ENDPOINT`         | Host de MinIO                              | `localhost`   |
| `MINIO_PORT`             | Puerto S3 de MinIO                         | `9000`        |
| `MINIO_USE_SSL`          | Habilitar SSL                              | `false`       |
| `MINIO_BUCKET_NAME`      | Bucket por defecto                         | `uploads`     |
| `MAX_FILE_SIZE_MB`       | Tamaño máximo de archivo                   | `50`          |
| `ALLOWED_FILE_TYPES`     | MIME types permitidos (separados por coma) | todos         |
| `MINIO_PRESIGNED_EXPIRY` | Expiración de presigned URLs (segundos)    | `3600`        |

---

## API Reference

### Base URL: `http://localhost:3000/api/storage`

---

#### `POST /upload`

Sube un archivo al bucket por defecto.

**Request:** `multipart/form-data`
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `file` | File | Archivo a subir (requerido) |

**Response 201:**

```json
{
  "success": true,
  "message": "Archivo subido correctamente.",
  "data": {
    "objectName": "550e8400-e29b-41d4-a716-446655440000-1710000000000.pdf",
    "bucket": "uploads",
    "size": 204800,
    "mimetype": "application/pdf",
    "originalName": "documento.pdf",
    "etag": "abc123...",
    "url": "http://localhost:9000/uploads/550e8400...?X-Amz-Signature=..."
  }
}
```

---

#### `GET /files`

Lista todos los archivos del bucket.

**Query params:**
| Param | Tipo | Descripción |
|-------|------|-------------|
| `prefix` | string | Filtrar por prefijo (opcional) |

**Response 200:**

```json
{
  "success": true,
  "bucket": "uploads",
  "total": 2,
  "data": [
    {
      "name": "550e8400-...-1710000000000.pdf",
      "size": 204800,
      "lastModified": "2026-03-16T10:00:00.000Z",
      "etag": "abc123..."
    }
  ]
}
```

---

#### `GET /files/:objectName`

Descarga un archivo como flujo binario.

**Response:** Stream binario con headers:

- `Content-Type`: tipo MIME del archivo
- `Content-Disposition: attachment; filename="nombre-original.pdf"`

---

#### `DELETE /files/:objectName`

Elimina un archivo del bucket.

**Response 200:**

```json
{
  "success": true,
  "message": "Archivo \"550e8400-...\" eliminado correctamente."
}
```

---

#### `GET /files/:objectName/presigned`

Genera una URL firmada de acceso temporal.

**Query params:**
| Param | Tipo | Descripción |
|-------|------|-------------|
| `expiry` | number | Segundos de validez (opcional) |

**Response 200:**

```json
{
  "success": true,
  "data": {
    "objectName": "550e8400-...",
    "url": "http://localhost:9000/uploads/550e8400...?X-Amz-Signature=...",
    "expiresInSeconds": 3600
  }
}
```

---

#### `GET /files/:objectName/info`

Devuelve metadatos de un archivo.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "objectName": "550e8400-...",
    "size": 204800,
    "lastModified": "2026-03-16T10:00:00.000Z",
    "etag": "abc123...",
    "contentType": "application/pdf",
    "metadata": { "content-type": "application/pdf" }
  }
}
```

---

## Estructura del proyecto

```
MINIO/
├── src/
│   ├── config/
│   │   ├── app.config.ts         # Config general (puerto, tamaños, MIME types)
│   │   └── minio.config.ts       # Config de conexión a MinIO
│   ├── controllers/
│   │   └── storage.controller.ts # Manejo HTTP, delega al servicio
│   ├── middlewares/
│   │   ├── error.middleware.ts   # Handler global de errores
│   │   └── upload.middleware.ts  # Multer (recepción de archivos)
│   ├── routes/
│   │   └── storage.routes.ts    # Definición de rutas Express
│   ├── services/
│   │   └── storage.service.ts   # Lógica de negocio con MinIO
│   ├── storage/
│   │   └── minio.client.ts      # Singleton del cliente MinIO
│   ├── utils/
│   │   ├── file.utils.ts        # Validación y generación de nombres
│   │   └── logger.ts            # Winston logger
│   ├── app.ts                   # Factory de Express app
│   └── server.ts                # Bootstrap y arranque del servidor
├── scripts/
│   └── init-buckets.ts          # Script para crear buckets iniciales
├── .env                         # Variables de entorno (no subir a git)
├── .env.example                 # Plantilla de variables de entorno
├── .gitignore
├── docker-compose.yml
├── Dockerfile
├── package.json
├── tsconfig.json
└── README.md
```

---

## Flujo de datos

### Subida de archivo

```
Cliente
  │
  ▼
POST /api/storage/upload (multipart/form-data)
  │
  ▼
upload.middleware.ts (Multer)
  │  Valida tipo MIME y tamaño
  │  Almacena en memoria (buffer)
  ▼
storage.controller.ts
  │  Verifica que existe req.file
  ▼
storage.service.ts
  │  Genera nombre único (UUID + timestamp)
  │  Llama a client.putObject()
  │  Genera presigned URL para la respuesta
  ▼
MinIO (S3)
  │  Almacena el objeto en el bucket
  ▼
Respuesta JSON con metadatos y URL de acceso
```

---

## Consumo desde frontend

### JavaScript/TypeScript con fetch

```javascript
// ── Subir archivo ──────────────────────────────────────
async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("http://localhost:3000/api/storage/upload", {
    method: "POST",
    body: formData,
    // No establecer Content-Type: el browser lo hace con el boundary correcto
  });

  const result = await response.json();
  console.log("Archivo subido:", result.data.objectName);
  console.log("URL de acceso:", result.data.url);
  return result;
}

// ── Listar archivos ───────────────────────────────────
async function listFiles(prefix = "") {
  const url = prefix
    ? `http://localhost:3000/api/storage/files?prefix=${encodeURIComponent(prefix)}`
    : "http://localhost:3000/api/storage/files";

  const response = await fetch(url);
  const result = await response.json();
  return result.data; // Array de archivos
}

// ── Obtener URL firmada (descarga temporal) ────────────
async function getPresignedUrl(objectName, expirySeconds = 3600) {
  const response = await fetch(
    `http://localhost:3000/api/storage/files/${encodeURIComponent(objectName)}/presigned?expiry=${expirySeconds}`,
  );
  const result = await response.json();
  return result.data.url;
}

// ── Eliminar archivo ──────────────────────────────────
async function deleteFile(objectName) {
  const response = await fetch(
    `http://localhost:3000/api/storage/files/${encodeURIComponent(objectName)}`,
    { method: "DELETE" },
  );
  return response.json();
}
```

### Ejemplo con React + input file

```jsx
function FileUploader() {
  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/storage/upload", {
      method: "POST",
      body: formData,
    });

    const { data } = await res.json();
    console.log("URL temporal:", data.url);
  };

  return <input type="file" onChange={handleUpload} />;
}
```

---

## Migración a producción

### 1. Variables de entorno en producción

```env
NODE_ENV=production
MINIO_ROOT_USER=<usuario-seguro-generado>
MINIO_ROOT_PASSWORD=<contraseña-fuerte-32-chars>
MINIO_ENDPOINT=storage.tudominio.com
MINIO_USE_SSL=true
MINIO_PORT=443
```

> **Regla de oro:** Nunca uses las credenciales por defecto (`minioadmin`) en producción.

### 2. Estructura recomendada en servidor (VPS/Cloud)

```
Internet
    │
    ▼
NGINX (puerto 80/443 con SSL via Certbot)
    │
    ├──► backend.tudominio.com  → Node.js (puerto 3000)
    └──► storage.tudominio.com  → MinIO   (puerto 9000)
```

### 3. Configuración NGINX para el backend

```nginx
server {
    listen 443 ssl;
    server_name backend.tudominio.com;

    ssl_certificate     /etc/letsencrypt/live/tudominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tudominio.com/privkey.pem;

    # Límite de tamaño de subida (debe coincidir con MAX_FILE_SIZE_MB)
    client_max_body_size 55M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 4. Pasos para desplegar en VPS

```bash
# En el servidor
git clone <repo> && cd MINIO
cp .env.example .env
# Editar .env con credenciales de producción
nano .env

# Levantar con Docker Compose en modo producción
docker-compose -f docker-compose.yml up -d --build

# Ver logs
docker-compose logs -f backend
docker-compose logs -f minio
```

### 5. Checklist de seguridad para producción

- [ ] Cambiar credenciales por defecto de MinIO
- [ ] Usar SSL/TLS en MinIO y el backend
- [ ] Configurar CORS apropiadamente
- [ ] Añadir rate limiting (ej. `express-rate-limit`)
- [ ] Añadir autenticación JWT a los endpoints
- [ ] Configurar firewall para exponer solo los puertos necesarios (80, 443)
- [ ] El puerto 9000 de MinIO NO debe ser accesible públicamente (solo via NGINX)
- [ ] Activar logs de auditoría de MinIO
- [ ] Configurar backups automáticos del volumen `minio_data`

---

## Comandos útiles

```bash
# Levantar todo en background
docker-compose up -d --build

# Ver logs en tiempo real
docker-compose logs -f

# Detener y eliminar contenedores (los datos se conservan en el volumen)
docker-compose down

# Eliminar también los volúmenes (¡BORRA TODOS LOS ARCHIVOS!)
docker-compose down -v

# Reconstruir solo el backend
docker-compose up -d --build backend

# Ejecutar script de inicialización de buckets
npm run init-buckets

# Compilar TypeScript
npm run build

# Arrancar en producción (requiere build previo)
npm start
```

---

## Licencia

MIT
