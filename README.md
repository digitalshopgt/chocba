# Chocba — Sistema de Gestión Car Wash 🚗

Sistema completo de gestión para autolavado ubicado en Guatemala.
Moneda: **Quetzales (Q)** | IVA: **12%** | Stack: **React + Node.js + PostgreSQL**

---

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Backend | Node.js + Express + TypeScript |
| Base de Datos | PostgreSQL + Prisma ORM |
| Auth | JWT + PIN de 4 dígitos para tablets |
| Estado | Zustand + React Query |
| Gráficas | Recharts |

---

## Estructura del Proyecto

```
chocba/
├── apps/
│   ├── api/                    # Backend Express + Prisma
│   │   ├── prisma/
│   │   │   ├── schema.prisma   # Esquema de BD
│   │   │   └── seed.ts         # Datos iniciales
│   │   └── src/
│   │       ├── controllers/    # Lógica de negocio
│   │       ├── middleware/     # Auth, errores
│   │       ├── routes/         # Endpoints REST
│   │       ├── types/          # TypeScript types
│   │       └── utils/          # Prisma client, helpers
│   └── web/                    # Frontend React
│       └── src/
│           ├── pages/
│           │   ├── auth/       # Login, PIN
│           │   ├── admin/      # Dashboard, Órdenes, Servicios...
│           │   └── employee/   # Recepción, Cola
│           ├── store/          # Zustand auth store
│           ├── lib/            # Axios client
│           └── types/          # Shared types
└── packages/
    └── shared/                 # Tipos compartidos (futuro)
```

---

## Configuración Inicial

### 1. Requisitos
- Node.js >= 18
- PostgreSQL >= 14

### 2. Variables de entorno

```bash
cp apps/api/.env.example apps/api/.env
# Editar DATABASE_URL y JWT_SECRET
```

### 3. Instalar dependencias

```bash
npm install
```

### 4. Base de datos

```bash
# Crear y migrar la BD
npm run db:migrate

# Cargar datos iniciales (servicios, usuarios demo)
npm run db:seed
```

### 5. Desarrollo

```bash
npm run dev
# API: http://localhost:3001
# Web: http://localhost:5173
```

---

## Credenciales Demo

| Usuario | Email | Contraseña | PIN |
|---------|-------|-----------|-----|
| Administrador | admin@chocba.gt | admin123 | — |
| Empleado Juan | juan@chocba.gt | empleado123 | 2222 |
| Empleado Carlos | carlos@chocba.gt | empleado123 | 3333 |

---

## API Endpoints

### Autenticación
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/login` | Login con email/contraseña |
| POST | `/api/auth/pin` | Login rápido con PIN (empleados) |
| GET | `/api/auth/me` | Usuario actual |

### Órdenes
| Método | Ruta | Descripción | Rol |
|--------|------|-------------|-----|
| POST | `/api/orders` | Recepción de vehículo | Todos |
| GET | `/api/orders` | Listar (filtros: status, date) | Todos |
| GET | `/api/orders/:id` | Detalle | Todos |
| PATCH | `/api/orders/:id/status` | Cambiar estado | Todos |
| POST | `/api/orders/:id/pay` | Registrar pago | Admin |

### Servicios
| Método | Ruta | Descripción | Rol |
|--------|------|-------------|-----|
| GET | `/api/services` | Catálogo de servicios | Todos |
| POST | `/api/services` | Crear servicio | Admin |
| PUT | `/api/services/:id` | Editar servicio | Admin |
| PUT | `/api/services/:serviceId/prices` | Editar precio | Admin |
| DELETE | `/api/services/:id` | Desactivar | Admin |

### Dashboard (Admin)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/dashboard/summary` | KPIs del día, semana, mes |
| GET | `/api/dashboard/sales?from=&to=` | Ventas por período |

### Caja (Admin)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/cash-register/current` | Caja actualmente abierta |
| POST | `/api/cash-register/open` | Apertura de caja |
| POST | `/api/cash-register/:id/close` | Cierre de caja / arqueo |
| GET | `/api/cash-register/:id/summary` | Resumen con desglose |

### Comisiones (Admin)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/commissions?from=&to=` | Reporte por período |
| PATCH | `/api/commissions/mark-paid` | Marcar como pagadas |
| GET | `/api/commissions/config` | Configuración |
| POST | `/api/commissions/config` | Crear/actualizar config |

### Usuarios (Admin)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/users` | Listar empleados |
| POST | `/api/users` | Crear usuario |
| PUT | `/api/users/:id` | Editar / activar / desactivar |
| PATCH | `/api/users/:id/reset-password` | Cambiar contraseña |

---

## Flujo Operativo

```
[Empleado Tablet]                    [Admin PC/Web]

Recibir vehículo ──► Crear Orden     Ver en Dashboard
       │                                    │
       ▼                                    ▼
  "En Cola"                         Abrir Caja (mañana)
       │
       ▼
  "Lavándose" (empleado lo marca)
       │
       ▼
   "Listo" ────────────────────► Admin cobra (Efectivo/Transf/Tarjeta)
       │                                    │
       ▼                                    ▼
  "Entregado"                      Comisiones auto-calculadas
                                         │
                                         ▼
                                   Cierre de Caja (noche)
                                   (arqueo: faltante/sobrante)
```

---

## Tipos de Vehículos y Precios de Ejemplo

| Servicio | Sedán | Camioneta/SUV | Pick-up | Moto |
|----------|-------|---------------|---------|------|
| Lavado Express | Q40 | Q50 | Q50 | Q20 |
| Lavado Completo | Q60 | Q80 | Q80 | Q30 |
| Detallado Interior | Q120 | Q150 | Q150 | Q50 |
| Pulido y Encerado | Q180 | Q240 | Q240 | Q100 |

*Todos los precios incluyen IVA 12%*

---

## Métodos de Pago Soportados

- **Efectivo** — Con cálculo de vuelto automático
- **Transferencia Bancaria** — BI, Banrural, G&T (con campo de referencia)
- **Tarjeta Visa** — Vía Visanet/NeoLink
- **Tarjeta Mastercard** — Vía Visanet/NeoLink
