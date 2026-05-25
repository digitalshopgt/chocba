import { Router } from 'express';
import { listUsers, createUser, updateUser, resetPassword } from '../controllers/users.controller';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/', listUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.patch('/:id/reset-password', resetPassword);

export default router;
