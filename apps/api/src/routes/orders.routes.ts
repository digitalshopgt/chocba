import { Router } from 'express';
import {
  createOrder,
  listOrders,
  getOrder,
  updateOrderStatus,
  payOrder,
} from '../controllers/orders.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// POST   /api/orders           — Recepción de vehículo
router.post('/', createOrder);

// GET    /api/orders           — Listar órdenes (con filtros: status, date)
router.get('/', listOrders);

// GET    /api/orders/:id       — Detalle de orden
router.get('/:id', getOrder);

// PATCH  /api/orders/:id/status — Cambiar estado (Empleado/Admin)
router.patch('/:id/status', updateOrderStatus);

// POST   /api/orders/:id/pay   — Registrar pago (Admin/Cajero)
router.post('/:id/pay', payOrder);

export default router;
