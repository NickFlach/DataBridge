import { Request, Response, Router } from 'express';
import { db } from '../../db';
import { wbsItems, wbsDependencies, projects } from '../../../shared/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

/**
 * WBS Items API Router
 * 
 * Provides endpoints for CRUD operations on Work Breakdown Structure items:
 * - Creating new tasks
 * - Retrieving task listings with hierarchical structure
 * - Updating task information
 * - Deleting tasks
 * - Managing task dependencies
 */
const router = Router();

// Create insert schema for validation
const insertWbsItemSchema = createInsertSchema(wbsItems).omit({ 
  id: true,
  createdAt: true,
  updatedAt: true 
});

const insertWbsDependencySchema = createInsertSchema(wbsDependencies).omit({
  id: true,
  createdAt: true
});

/**
 * GET /api/wbs-items
 * 
 * Retrieve WBS items with optional filtering by project
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    // Extract query parameters
    const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
    
    let query = db.select().from(wbsItems);
    
    // Apply filters if provided
    if (projectId) {
      query = query.where(eq(wbsItems.projectId, projectId));
    }
    
    const items = await query;
    
    res.json(items);
  } catch (error) {
    console.error('Error fetching WBS items:', error);
    res.status(500).json({ message: 'Failed to fetch WBS items' });
  }
});

/**
 * GET /api/wbs-items/:id
 * 
 * Retrieve a specific WBS item by ID
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const itemId = Number(req.params.id);
    
    const item = await db.select()
      .from(wbsItems)
      .where(eq(wbsItems.id, itemId))
      .limit(1);
      
    if (item.length === 0) {
      return res.status(404).json({ message: 'WBS item not found' });
    }
    
    // Get dependencies for this item
    const dependencies = await db.select()
      .from(wbsDependencies)
      .where(eq(wbsDependencies.predecessorId, itemId));
    
    // Get dependent tasks (where this is a predecessor)
    const dependents = await db.select()
      .from(wbsDependencies)
      .where(eq(wbsDependencies.successorId, itemId));
    
    res.json({
      ...item[0],
      dependencies,
      dependents
    });
  } catch (error) {
    console.error('Error fetching WBS item details:', error);
    res.status(500).json({ message: 'Failed to fetch WBS item details' });
  }
});

/**
 * POST /api/wbs-items
 * 
 * Create a new WBS item
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Validate request body against schema
    const validation = insertWbsItemSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid WBS item data', 
        errors: validation.error.errors 
      });
    }
    
    // Verify project exists
    const projectExists = await db.select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, validation.data.projectId))
      .limit(1);
      
    if (projectExists.length === 0) {
      return res.status(400).json({ message: 'Project not found' });
    }
    
    // If this is a child task, verify parent exists
    if (validation.data.parentId !== null && validation.data.parentId !== 0) {
      const parentExists = await db.select({ id: wbsItems.id })
        .from(wbsItems)
        .where(eq(wbsItems.id, validation.data.parentId))
        .limit(1);
        
      if (parentExists.length === 0) {
        return res.status(400).json({ message: 'Parent task not found' });
      }
    }
    
    // Insert the new WBS item
    const result = await db.insert(wbsItems).values({
      ...validation.data,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning({ id: wbsItems.id });
    
    // Return the created WBS item
    const createdItem = await db.select()
      .from(wbsItems)
      .where(eq(wbsItems.id, result[0].id))
      .limit(1);
    
    res.status(201).json(createdItem[0]);
  } catch (error) {
    console.error('Error creating WBS item:', error);
    res.status(500).json({ message: 'Failed to create WBS item' });
  }
});

/**
 * PATCH /api/wbs-items/:id
 * 
 * Update an existing WBS item
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const itemId = Number(req.params.id);
    
    // Verify WBS item exists
    const itemExists = await db.select({ id: wbsItems.id })
      .from(wbsItems)
      .where(eq(wbsItems.id, itemId))
      .limit(1);
      
    if (itemExists.length === 0) {
      return res.status(404).json({ message: 'WBS item not found' });
    }
    
    // Validate request body (partial schema for updates)
    const updateWbsItemSchema = insertWbsItemSchema.partial();
    const validation = updateWbsItemSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid WBS item data', 
        errors: validation.error.errors 
      });
    }
    
    // If parent is being updated, verify it exists
    if (validation.data.parentId !== undefined && 
        validation.data.parentId !== null && 
        validation.data.parentId !== 0) {
      const parentExists = await db.select({ id: wbsItems.id })
        .from(wbsItems)
        .where(eq(wbsItems.id, validation.data.parentId))
        .limit(1);
        
      if (parentExists.length === 0) {
        return res.status(400).json({ message: 'Parent task not found' });
      }
      
      // Prevent circular references by checking that the new parent isn't a descendant
      // This would require a recursive query which is complex in this context
      if (validation.data.parentId === itemId) {
        return res.status(400).json({ message: 'Cannot set a task as its own parent' });
      }
    }
    
    // Update the WBS item
    await db.update(wbsItems)
      .set({
        ...validation.data,
        updatedAt: new Date()
      })
      .where(eq(wbsItems.id, itemId));
    
    // Return the updated WBS item
    const updatedItem = await db.select()
      .from(wbsItems)
      .where(eq(wbsItems.id, itemId))
      .limit(1);
    
    res.json(updatedItem[0]);
  } catch (error) {
    console.error('Error updating WBS item:', error);
    res.status(500).json({ message: 'Failed to update WBS item' });
  }
});

/**
 * DELETE /api/wbs-items/:id
 * 
 * Delete a WBS item and optionally its children
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const itemId = Number(req.params.id);
    const deleteChildren = req.query.deleteChildren === 'true';
    
    // Verify WBS item exists
    const itemExists = await db.select({ id: wbsItems.id })
      .from(wbsItems)
      .where(eq(wbsItems.id, itemId))
      .limit(1);
      
    if (itemExists.length === 0) {
      return res.status(404).json({ message: 'WBS item not found' });
    }
    
    // Check if this item has children
    const children = await db.select({ id: wbsItems.id })
      .from(wbsItems)
      .where(eq(wbsItems.parentId, itemId));
    
    if (children.length > 0 && !deleteChildren) {
      return res.status(400).json({ 
        message: 'This WBS item has child tasks. Set deleteChildren=true to delete them as well.' 
      });
    }
    
    // Begin transaction to ensure all operations succeed or fail together
    await db.transaction(async (tx) => {
      // If deleting children, do it first
      if (deleteChildren && children.length > 0) {
        const childIds = children.map(child => child.id);
        
        // Delete dependencies involving child tasks
        await tx.delete(wbsDependencies)
          .where(
            or(
              inArray(wbsDependencies.predecessorId, childIds),
              inArray(wbsDependencies.successorId, childIds)
            )
          );
        
        // Delete child tasks
        await tx.delete(wbsItems)
          .where(inArray(wbsItems.id, childIds));
      }
      
      // Delete dependencies involving this task
      await tx.delete(wbsDependencies)
        .where(
          or(
            eq(wbsDependencies.predecessorId, itemId),
            eq(wbsDependencies.successorId, itemId)
          )
        );
      
      // Delete the WBS item
      await tx.delete(wbsItems)
        .where(eq(wbsItems.id, itemId));
    });
    
    res.status(204).end();
  } catch (error) {
    console.error('Error deleting WBS item:', error);
    res.status(500).json({ message: 'Failed to delete WBS item' });
  }
});

/**
 * POST /api/wbs-items/:id/dependencies
 * 
 * Add a dependency to a WBS item
 */
router.post('/:id/dependencies', async (req: Request, res: Response) => {
  try {
    const successorId = Number(req.params.id);
    
    // Validate request body
    const validation = insertWbsDependencySchema
      .omit({ successorId: true })
      .safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid dependency data', 
        errors: validation.error.errors 
      });
    }
    
    const predecessorId = validation.data.predecessorId;
    
    // Verify both tasks exist
    const tasksExist = await db.select({ id: wbsItems.id })
      .from(wbsItems)
      .where(
        or(
          eq(wbsItems.id, successorId),
          eq(wbsItems.id, predecessorId)
        )
      );
    
    if (tasksExist.length < 2) {
      return res.status(400).json({ message: 'One or both tasks not found' });
    }
    
    // Check if dependency already exists
    const existingDependency = await db.select()
      .from(wbsDependencies)
      .where(
        and(
          eq(wbsDependencies.predecessorId, predecessorId),
          eq(wbsDependencies.successorId, successorId)
        )
      )
      .limit(1);
    
    if (existingDependency.length > 0) {
      return res.status(400).json({ message: 'Dependency already exists' });
    }
    
    // Create the dependency
    const result = await db.insert(wbsDependencies).values({
      predecessorId,
      successorId,
      type: validation.data.type,
      lag: validation.data.lag || 0,
      createdAt: new Date()
    }).returning({ id: wbsDependencies.id });
    
    // Return the created dependency
    const createdDependency = await db.select()
      .from(wbsDependencies)
      .where(eq(wbsDependencies.id, result[0].id))
      .limit(1);
    
    res.status(201).json(createdDependency[0]);
  } catch (error) {
    console.error('Error creating dependency:', error);
    res.status(500).json({ message: 'Failed to create dependency' });
  }
});

/**
 * DELETE /api/wbs-items/:id/dependencies/:dependencyId
 * 
 * Remove a dependency from a WBS item
 */
router.delete('/:id/dependencies/:dependencyId', async (req: Request, res: Response) => {
  try {
    const itemId = Number(req.params.id);
    const dependencyId = Number(req.params.dependencyId);
    
    // Verify WBS item exists
    const itemExists = await db.select({ id: wbsItems.id })
      .from(wbsItems)
      .where(eq(wbsItems.id, itemId))
      .limit(1);
      
    if (itemExists.length === 0) {
      return res.status(404).json({ message: 'WBS item not found' });
    }
    
    // Verify dependency exists and is related to this item
    const dependency = await db.select()
      .from(wbsDependencies)
      .where(
        and(
          eq(wbsDependencies.id, dependencyId),
          or(
            eq(wbsDependencies.predecessorId, itemId),
            eq(wbsDependencies.successorId, itemId)
          )
        )
      )
      .limit(1);
    
    if (dependency.length === 0) {
      return res.status(404).json({ message: 'Dependency not found or not related to this item' });
    }
    
    // Delete the dependency
    await db.delete(wbsDependencies)
      .where(eq(wbsDependencies.id, dependencyId));
    
    res.status(204).end();
  } catch (error) {
    console.error('Error deleting dependency:', error);
    res.status(500).json({ message: 'Failed to delete dependency' });
  }
});

export default router;

// Helper imports needed in the file
function or(...conditions: unknown[]) {
  return sql.raw(`(${conditions.join(' OR ')})`);
}