# ── Stage 1: Build React ────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json tsconfig.json tsconfig.node.json vite.config.ts postcss.config.js tailwind.config.js ./
COPY index.html ./

RUN npm install --frozen-lockfile

COPY src ./src/
RUN npm run build

# ── Stage 2: Nginx para servir el build ─────────────────────────
FROM nginx:1.27-alpine AS runner

# Eliminar config default de nginx
RUN rm /etc/nginx/conf.d/default.conf

# Nuestra config personalizada con proxy a la API
COPY nginx.conf /etc/nginx/conf.d/chocba.conf

# Archivos del build de React
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
