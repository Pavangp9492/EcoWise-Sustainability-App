import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { identifyWastePhoto } from '../controllers/wastePhotoController.js';

const router = Router();

router.post('/photo', requireAuth, identifyWastePhoto);

export default router;
