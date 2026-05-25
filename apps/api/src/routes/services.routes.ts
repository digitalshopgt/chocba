import { Router } from 'express';
import { listServices, createService, updateService, upsertServicePrice, deleteService } from '../controllers/services.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', listServices);
router.post('/', requireAdmin, createService);
router.put('/:id', requireAdmin, updateService);
router.delete('/:id', requireAdmin, deleteService);
router.put('/:serviceId/prices', requireAdmin, upsertServicePrice);

export default router;
