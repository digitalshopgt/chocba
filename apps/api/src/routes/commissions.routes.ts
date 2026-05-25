import { Router } from 'express';
import { getCommissionsReport, markCommissionsPaid, getCommissionConfig, upsertCommissionConfig } from '../controllers/commissions.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/', getCommissionsReport);
router.patch('/mark-paid', markCommissionsPaid);
router.get('/config', getCommissionConfig);
router.post('/config', upsertCommissionConfig);

export default router;
