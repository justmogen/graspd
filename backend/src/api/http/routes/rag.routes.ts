import { Router } from 'express';
import { requireAuth } from '../../../middleware/requireAuth.ts';
import * as ragCtrl from '../controllers/rag.controller.ts';
import * as taxonomyCtrl from '../controllers/taxonomy.controller.ts';

const router = Router();

router.post('/ask', requireAuth, ragCtrl.ask);
router.get('/taxonomy', taxonomyCtrl.getTaxonomy);
router.get('/subjects', taxonomyCtrl.getSubjects);
router.get('/topics', taxonomyCtrl.getTopics);

export default router;
