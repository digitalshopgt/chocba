# ── Stage 1: Dependencias y build ──────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Copiar manifiestos (cache de capas Docker)
COPY package.json tsconfig.json ./
COPY prisma ./prisma/

# Instalar todas las dependencias (incluyendo devDeps para compilar)
RUN npm install

# Generar cliente Prisma
RUN npx prisma generate

# Copiar fuente y compilar TypeScript → JavaScript
COPY src ./src/
RUN npm run build

# ── Stage 2: Imagen de producción (más liviana) ─────────────────
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copiar package.json e instalar solo producción + ts-node para seed/migrate
COPY package.json ./
RUN npm install --omit=dev && \
    npm install ts-node typescript @types/node && \
    npm cache clean --force

# Copiar artifacts del builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY prisma ./prisma/
COPY tsconfig.json ./

EXPOSE 3001

CMD ["node", "dist/index.js"]
