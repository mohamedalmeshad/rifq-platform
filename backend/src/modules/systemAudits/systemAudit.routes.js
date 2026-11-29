import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import { listAuditsSchema } from './systemAudit.validation.js';
import * as systemAuditController from './systemAudit.controller.js';

const router = Router();

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  enforceBranchIsolation(),
  validateRequest(listAuditsSchema),
  systemAuditController.listAudits
);

export default router;
