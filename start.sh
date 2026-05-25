#!/usr/bin/env bash
# ============================================================
# CHOCBA — Script de arranque
# Uso: ./start.sh [up|down|logs|reset]
# ============================================================
set -e

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${CYAN}[Chocba]${NC} $1"; }
ok()   { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[AVISO]${NC} $1"; }
err()  { echo -e "${RED}[ERROR]${NC} $1"; }

check_deps() {
  for cmd in docker docker-compose; do
    if ! command -v $cmd &>/dev/null; then
      # docker compose v2 (plugin)
      if [ "$cmd" = "docker-compose" ] && docker compose version &>/dev/null; then
        COMPOSE="docker compose"
        return
      fi
      err "$cmd no está instalado. Instala Docker Desktop primero."
      exit 1
    fi
  done
  COMPOSE="docker-compose"
}

setup_env() {
  if [ ! -f .env ]; then
    warn "No se encontró .env — creando desde .env.example"
    cp .env.example .env
    warn "IMPORTANTE: Edita .env con tu JWT_SECRET y DB_PASSWORD antes de continuar."
    echo ""
    read -rp "¿Deseas continuar con los valores de ejemplo? [s/N]: " resp
    [[ "$resp" =~ ^[sS]$ ]] || { log "Edita .env y vuelve a ejecutar ./start.sh"; exit 0; }
  fi
}

CMD=${1:-up}

check_deps
cd "$(dirname "$0")"

case "$CMD" in
  up)
    setup_env
    log "Construyendo imágenes Docker..."
    $COMPOSE build --parallel

    log "Iniciando base de datos..."
    $COMPOSE up -d db
    log "Esperando que PostgreSQL esté listo..."
    $COMPOSE run --rm migrator
    ok "Migraciones y datos iniciales cargados"

    log "Iniciando API y Web..."
    $COMPOSE up -d api web
    echo ""
    ok "🚗 Chocba está corriendo en http://localhost"
    echo ""
    echo -e "  ${CYAN}Panel Admin:${NC}   http://localhost/admin    (admin@chocba.gt / admin123)"
    echo -e "  ${CYAN}App Empleado:${NC} http://localhost/pin       (PIN: 2222)"
    echo ""
    echo -e "  Logs:   ${YELLOW}./start.sh logs${NC}"
    echo -e "  Parar:  ${YELLOW}./start.sh down${NC}"
    ;;

  down)
    log "Deteniendo Chocba..."
    $COMPOSE down
    ok "Contenedores detenidos. Los datos de la BD se conservan."
    ;;

  logs)
    $COMPOSE logs -f --tail=50 "${2:-api}"
    ;;

  reset)
    warn "¡ATENCIÓN! Esto eliminará TODOS los datos de la base de datos."
    read -rp "Escribe 'CONFIRMAR' para continuar: " resp
    if [ "$resp" = "CONFIRMAR" ]; then
      $COMPOSE down -v
      ok "Datos eliminados. Ejecuta ./start.sh up para reiniciar desde cero."
    else
      log "Operación cancelada."
    fi
    ;;

  *)
    echo "Uso: ./start.sh [up|down|logs|reset]"
    echo ""
    echo "  up     — Construye e inicia todos los servicios"
    echo "  down   — Detiene los contenedores (conserva datos)"
    echo "  logs   — Muestra logs en tiempo real (default: api)"
    echo "  reset  — Elimina todo incluyendo la base de datos"
    ;;
esac
