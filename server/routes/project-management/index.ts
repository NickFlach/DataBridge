import { Router } from 'express';
import projectsRouter from './projects';
import wbsItemsRouter from './wbs-items';
import portfoliosRouter from './portfolios';
import erpIntegrationsRouter from './erp-integrations';
import resourcesRouter from './resources';

/**
 * Project Management API Router
 * 
 * This router assembles all the project management API endpoints:
 * - /api/project-management/projects - Projects and task management
 * - /api/project-management/wbs-items - Work Breakdown Structure items
 * - /api/project-management/portfolios - Project portfolio management
 * - /api/project-management/erp-integrations - External ERP system integrations
 * - /api/project-management/resources - Resource management (team members, assignments)
 */
const router = Router();

// Mount all project management routes
router.use('/projects', projectsRouter);
router.use('/wbs-items', wbsItemsRouter);
router.use('/portfolios', portfoliosRouter);
router.use('/erp-integrations', erpIntegrationsRouter);
router.use('/resources', resourcesRouter);

export default router;