import { Router } from 'express';
import { login, loginWithPin, me } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// POST /api/auth/login
router.post('/login', login);

// POST /api/auth/pin — Login rápido con PIN en tablets
router.post('/pin', loginWithPin);

// GET /api/auth/me
router.get('/me', authenticate, me);

export default router;
