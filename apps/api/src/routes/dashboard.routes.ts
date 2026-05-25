import { Router } from 'express';
import { getDashboardSummary, getSalesReport } from '../controllers/dashboard.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/summary', getDashboardSummary);
router.get('/sales', getSalesReport);

export default router;
