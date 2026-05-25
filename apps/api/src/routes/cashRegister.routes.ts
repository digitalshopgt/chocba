import { Router } from 'express';
import { getCurrentRegister, openRegister, closeRegister, getRegisterSummary } from '../controllers/cashRegister.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/current', getCurrentRegister);
router.post('/open', openRegister);
router.post('/:id/close', closeRegister);
router.get('/:id/summary', getRegisterSummary);

export default router;
