/**
 * workspace.routes.ts — Express router for workspace endpoints
 */

import express, { type Request } from 'express';
import * as controller from './workspace.controller.ts';
import { requireAuth } from '../../middleware/requireAuth.ts';
import { sourceUpload } from '../../middleware/upload.ts';

const router = express.Router();

router.use(requireAuth);

router.post('/', (req, res, next) => controller.create(req, res, next));
router.get('/', (req, res, next) => controller.list(req, res, next));
router.get('/:id', (req, res, next) => controller.get(req, res, next));
router.put('/:id', (req, res, next) => controller.update(req, res, next));
router.delete('/:id', (req, res, next) => controller.remove(req, res, next));

// Chat
router.post('/:id/chat', (req, res, next) => controller.chat(req, res, next));
router.get('/:id/messages', (req, res, next) => controller.getMessages(req, res, next));

// Sources
router.post('/:id/sources', sourceUpload.single('file'), (req, res, next) =>
  controller.addSource(req as Request<{ id: string }>, res, next),
);
router.get('/:id/sources', (req, res, next) => controller.listSources(req, res, next));
router.delete('/:id/sources/:sourceId', (req, res, next) =>
  controller.deleteSource(req, res, next),
);

export default router;
