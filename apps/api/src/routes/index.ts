import { Router } from 'express';
import authRoutes from './auth.routes';
import orderRoutes from './orders.routes';
import serviceRoutes from './services.routes';
import dashboardRoutes from './dashboard.routes';
import cashRegisterRoutes from './cashRegister.routes';
import commissionRoutes from './commissions.routes';
import userRoutes from './users.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/orders', orderRoutes);
router.use('/services', serviceRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/cash-register', cashRegisterRoutes);
router.use('/commissions', commissionRoutes);
router.use('/users', userRoutes);

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
