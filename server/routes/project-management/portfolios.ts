import { Request, Response, Router } from 'express';
import { db } from '../../db';
import { portfolios, projects, wbsItems } from '../../../shared/schema';
import { eq, sql } from 'drizzle-orm';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

/**
 * Portfolios API Router
 * 
 * Provides endpoints for managing project portfolios:
 * - Creating new portfolios
 * - Retrieving portfolio lists and rollup data
 * - Updating portfolio information
 * - Deleting portfolios
 */
const router = Router();

// Create insert schema for validation
const insertPortfolioSchema = createInsertSchema(portfolios).omit({ 
  id: true,
  createdAt: true,
  updatedAt: true 
});

/**
 * GET /api/portfolios
 * 
 * Retrieve all portfolios with summary information
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const allPortfolios = await db.select().from(portfolios);
    
    // For each portfolio, get count of projects
    const result = await Promise.all(
      allPortfolios.map(async (portfolio) => {
        const projectCount = await db.select({
          count: sql<number>`count(*)`
        })
        .from(projects)
        .where(eq(projects.portfolioId, portfolio.id));
        
        // Get aggregated completion percentage across all projects
        const progressData = await db.select({
          avgCompletion: sql<number>`
            SELECT AVG(wi.progress)
            FROM ${wbsItems} as wi
            JOIN ${projects} as p ON wi.project_id = p.id
            WHERE p.portfolio_id = ${portfolio.id}
          `
        })
        .from(projects)
        .where(eq(projects.portfolioId, portfolio.id))
        .limit(1);
        
        return {
          ...portfolio,
          projectCount: projectCount[0].count || 0,
          completion: Math.round(progressData[0]?.avgCompletion || 0)
        };
      })
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching portfolios:', error);
    res.status(500).json({ message: 'Failed to fetch portfolios' });
  }
});

/**
 * GET /api/portfolios/:id
 * 
 * Retrieve a specific portfolio by ID with detailed information
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const portfolioId = Number(req.params.id);
    
    // Get the portfolio
    const portfolio = await db.select()
      .from(portfolios)
      .where(eq(portfolios.id, portfolioId))
      .limit(1);
      
    if (portfolio.length === 0) {
      return res.status(404).json({ message: 'Portfolio not found' });
    }
    
    // Get all projects in this portfolio
    const portfolioProjects = await db.select()
      .from(projects)
      .where(eq(projects.portfolioId, portfolioId));
    
    // Get aggregated statistics
    const stats = await db.select({
      totalProjects: sql<number>`count(distinct p.id)`,
      totalTasks: sql<number>`count(distinct wi.id)`,
      completedTasks: sql<number>`sum(case when wi.progress = 100 then 1 else 0 end)`,
      avgCompletion: sql<number>`avg(wi.progress)`
    })
    .from(projects.as('p'))
    .leftJoin(wbsItems.as('wi'), eq(wbsItems.projectId, projects.id))
    .where(eq(projects.portfolioId, portfolioId));
    
    const response = {
      ...portfolio[0],
      projects: portfolioProjects,
      statistics: {
        totalProjects: stats[0].totalProjects || 0,
        totalTasks: stats[0].totalTasks || 0,
        completedTasks: stats[0].completedTasks || 0,
        completionPercentage: Math.round(stats[0].avgCompletion || 0)
      }
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error fetching portfolio details:', error);
    res.status(500).json({ message: 'Failed to fetch portfolio details' });
  }
});

/**
 * POST /api/portfolios
 * 
 * Create a new portfolio
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Validate request body against schema
    const validation = insertPortfolioSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid portfolio data', 
        errors: validation.error.errors 
      });
    }
    
    // Insert the new portfolio
    const result = await db.insert(portfolios).values({
      ...validation.data,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning({ id: portfolios.id });
    
    // Return the created portfolio
    const createdPortfolio = await db.select()
      .from(portfolios)
      .where(eq(portfolios.id, result[0].id))
      .limit(1);
    
    res.status(201).json(createdPortfolio[0]);
  } catch (error) {
    console.error('Error creating portfolio:', error);
    res.status(500).json({ message: 'Failed to create portfolio' });
  }
});

/**
 * PATCH /api/portfolios/:id
 * 
 * Update an existing portfolio
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const portfolioId = Number(req.params.id);
    
    // Verify portfolio exists
    const portfolioExists = await db.select({ id: portfolios.id })
      .from(portfolios)
      .where(eq(portfolios.id, portfolioId))
      .limit(1);
      
    if (portfolioExists.length === 0) {
      return res.status(404).json({ message: 'Portfolio not found' });
    }
    
    // Validate request body (partial schema for updates)
    const updatePortfolioSchema = insertPortfolioSchema.partial();
    const validation = updatePortfolioSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid portfolio data', 
        errors: validation.error.errors 
      });
    }
    
    // Update the portfolio
    await db.update(portfolios)
      .set({
        ...validation.data,
        updatedAt: new Date()
      })
      .where(eq(portfolios.id, portfolioId));
    
    // Return the updated portfolio
    const updatedPortfolio = await db.select()
      .from(portfolios)
      .where(eq(portfolios.id, portfolioId))
      .limit(1);
    
    res.json(updatedPortfolio[0]);
  } catch (error) {
    console.error('Error updating portfolio:', error);
    res.status(500).json({ message: 'Failed to update portfolio' });
  }
});

/**
 * DELETE /api/portfolios/:id
 * 
 * Delete a portfolio
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const portfolioId = Number(req.params.id);
    
    // Verify portfolio exists
    const portfolioExists = await db.select({ id: portfolios.id })
      .from(portfolios)
      .where(eq(portfolios.id, portfolioId))
      .limit(1);
      
    if (portfolioExists.length === 0) {
      return res.status(404).json({ message: 'Portfolio not found' });
    }
    
    // Check if portfolio has any projects
    const hasProjects = await db.select({ id: projects.id })
      .from(projects)
      .where(eq(projects.portfolioId, portfolioId))
      .limit(1);
    
    if (hasProjects.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete portfolio with existing projects. Reassign or delete projects first.' 
      });
    }
    
    // Delete the portfolio
    await db.delete(portfolios)
      .where(eq(portfolios.id, portfolioId));
    
    res.status(204).end();
  } catch (error) {
    console.error('Error deleting portfolio:', error);
    res.status(500).json({ message: 'Failed to delete portfolio' });
  }
});

export default router;