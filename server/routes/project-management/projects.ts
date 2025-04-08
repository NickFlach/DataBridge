import { Request, Response, Router } from 'express';
import { db } from '../../db';
import { projects, wbsItems } from '../../../shared/schema';
import { eq, sql } from 'drizzle-orm';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

/**
 * Projects API Router
 * 
 * Provides endpoints for CRUD operations on projects including:
 * - Creating new projects
 * - Retrieving project listings and details
 * - Updating project information
 * - Deleting projects
 * - Getting WBS items associated with a project
 */
const router = Router();

// Create insert schema for validation
const insertProjectSchema = createInsertSchema(projects).omit({ 
  id: true,
  createdAt: true,
  updatedAt: true 
});

/**
 * GET /api/projects
 * 
 * Retrieve all projects with basic information
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    // Check portfolio filter if specified
    const portfolioId = req.query.portfolioId ? Number(req.query.portfolioId) : undefined;
    
    let query = db.select().from(projects);
    
    if (portfolioId) {
      query = query.where(eq(projects.portfolioId, portfolioId));
    }
    
    const allProjects = await query;
    
    res.json(allProjects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ message: 'Failed to fetch projects' });
  }
});

/**
 * GET /api/projects/:id
 * 
 * Retrieve a specific project by ID with full details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.id);
    
    const project = await db.select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
      
    if (project.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    
    res.json(project[0]);
  } catch (error) {
    console.error('Error fetching project details:', error);
    res.status(500).json({ message: 'Failed to fetch project details' });
  }
});

/**
 * GET /api/projects/:id/wbs
 * 
 * Retrieve all WBS items for a specific project
 */
router.get('/:id/wbs', async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.id);
    
    // Verify project exists
    const projectExists = await db.select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
      
    if (projectExists.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    
    // Get all WBS items for this project
    const items = await db.select()
      .from(wbsItems)
      .where(eq(wbsItems.projectId, projectId));
    
    res.json(items);
  } catch (error) {
    console.error('Error fetching WBS items:', error);
    res.status(500).json({ message: 'Failed to fetch WBS items' });
  }
});

/**
 * POST /api/projects
 * 
 * Create a new project
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Validate request body against schema
    const validation = insertProjectSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid project data', 
        errors: validation.error.errors 
      });
    }
    
    // Insert the new project
    const result = await db.insert(projects).values({
      ...validation.data,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning({ id: projects.id });
    
    // Return the created project
    const createdProject = await db.select()
      .from(projects)
      .where(eq(projects.id, result[0].id))
      .limit(1);
    
    res.status(201).json(createdProject[0]);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ message: 'Failed to create project' });
  }
});

/**
 * PATCH /api/projects/:id
 * 
 * Update an existing project
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.id);
    
    // Verify project exists
    const projectExists = await db.select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
      
    if (projectExists.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    
    // Validate request body (partial schema for updates)
    const updateProjectSchema = insertProjectSchema.partial();
    const validation = updateProjectSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid project data', 
        errors: validation.error.errors 
      });
    }
    
    // Update the project
    await db.update(projects)
      .set({
        ...validation.data,
        updatedAt: new Date()
      })
      .where(eq(projects.id, projectId));
    
    // Return the updated project
    const updatedProject = await db.select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    
    res.json(updatedProject[0]);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ message: 'Failed to update project' });
  }
});

/**
 * DELETE /api/projects/:id
 * 
 * Delete a project
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.id);
    
    // Verify project exists
    const projectExists = await db.select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
      
    if (projectExists.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    
    // Delete the project
    await db.delete(projects)
      .where(eq(projects.id, projectId));
    
    res.status(204).end();
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ message: 'Failed to delete project' });
  }
});

/**
 * GET /api/projects/:id/statistics
 * 
 * Get project statistics including completion percentage,
 * task counts, resource allocation, etc.
 */
router.get('/:id/statistics', async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.id);
    
    // Verify project exists
    const projectExists = await db.select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
      
    if (projectExists.length === 0) {
      return res.status(404).json({ message: 'Project not found' });
    }
    
    // Count total and completed WBS items
    const taskCounts = await db.select({
      total: sql<number>`count(*)`,
      completed: sql<number>`sum(case when progress = 100 then 1 else 0 end)`
    })
    .from(wbsItems)
    .where(eq(wbsItems.projectId, projectId));
    
    // Calculate average progress
    const progressResult = await db.select({
      avgProgress: sql<number>`avg(progress)`
    })
    .from(wbsItems)
    .where(eq(wbsItems.projectId, projectId));
    
    const statistics = {
      taskTotal: taskCounts[0].total || 0,
      taskCompleted: taskCounts[0].completed || 0,
      completionPercentage: progressResult[0].avgProgress || 0
    };
    
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching project statistics:', error);
    res.status(500).json({ message: 'Failed to fetch project statistics' });
  }
});

export default router;