import { Router } from 'express';
import { authenticateJWT } from '../../common/middlewares/authenticateJWT.js';
import { authorizeRoles } from '../../common/middlewares/authorizeRoles.js';
import { enforceBranchIsolation } from '../../common/middlewares/enforceBranchIsolation.js';
import { validateRequest } from '../../common/middlewares/validateRequest.js';
import {
  branchIdParamSchema,
  createBranchSchema,
  listBranchesSchema,
  updateBranchSchema,
} from './branch.validation.js';
import * as branchController from './branch.controller.js';

const router = Router();

router.post(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN'),
  validateRequest(createBranchSchema),
  branchController.createBranch
);

router.get(
  '/',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(listBranchesSchema),
  branchController.listBranches
);

router.get(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN', 'MANAGER'),
  validateRequest(branchIdParamSchema),
  enforceBranchIsolation((req) => req.params.id),
  branchController.getBranchById
);

router.patch(
  '/:id',
  authenticateJWT,
  authorizeRoles('ADMIN'),
  validateRequest(updateBranchSchema),
  branchController.updateBranch
);

export default router;
