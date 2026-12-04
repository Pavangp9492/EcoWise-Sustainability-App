import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { askEcoAi } from '../controllers/ecoAiController.js';

const router = Router();

router.post('/', requireAuth, askEcoAi);

export default router;
