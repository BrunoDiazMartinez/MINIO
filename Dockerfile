# ─────────────────────────────────────────────
# Etapa 1: Build
# ─────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar manifiestos e instalar dependencias
COPY package*.json ./
RUN npm ci

# Copiar el código fuente y compilar TypeScript
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ─────────────────────────────────────────────
# Etapa 2: Producción
# ─────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Solo instalar dependencias de producción
COPY package*.json ./
RUN npm ci --omit=dev

# Copiar los archivos compilados desde la etapa anterior
COPY --from=builder /app/dist ./dist

# Usuario sin privilegios de root (seguridad)
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3000

CMD ["node", "dist/server.js"]
