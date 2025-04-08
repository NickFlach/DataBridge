import { Request, Response, Router } from 'express';
import { db } from '../../db';
import { erpIntegrations, erpSyncLogs, projects } from '../../../shared/schema';
import { eq, desc } from 'drizzle-orm';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

/**
 * ERP Integrations API Router
 * 
 * Provides endpoints for managing external ERP system integrations:
 * - Creating new ERP connections
 * - Retrieving integration data and sync logs
 * - Updating integration settings
 * - Deleting integrations
 * - Triggering synchronization
 */
const router = Router();

// Create insert schemas for validation
const insertErpIntegrationSchema = createInsertSchema(erpIntegrations).omit({ 
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSyncedAt: true
});

const insertErpSyncLogSchema = createInsertSchema(erpSyncLogs).omit({
  id: true,
  completedAt: true,
  createdAt: true
});

/**
 * GET /api/erp-integrations
 * 
 * Retrieve all ERP integrations
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const allIntegrations = await db.select().from(erpIntegrations);
    
    // For each integration, count associated projects
    const result = await Promise.all(
      allIntegrations.map(async (integration) => {
        const projectCount = await db.select({
          count: sql<number>`count(*)`
        })
        .from(projects)
        .where(eq(projects.erpIntegrationId, integration.id));
        
        // Get last sync log
        const lastSync = await db.select()
          .from(erpSyncLogs)
          .where(eq(erpSyncLogs.integrationId, integration.id))
          .orderBy(desc(erpSyncLogs.createdAt))
          .limit(1);
        
        return {
          ...integration,
          projectCount: projectCount[0].count || 0,
          lastSyncLog: lastSync[0] || null
        };
      })
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching ERP integrations:', error);
    res.status(500).json({ message: 'Failed to fetch ERP integrations' });
  }
});

/**
 * GET /api/erp-integrations/:id
 * 
 * Retrieve a specific ERP integration by ID
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const integrationId = Number(req.params.id);
    
    // Get the integration
    const integration = await db.select()
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, integrationId))
      .limit(1);
      
    if (integration.length === 0) {
      return res.status(404).json({ message: 'ERP integration not found' });
    }
    
    // Get projects using this integration
    const linkedProjects = await db.select({
      id: projects.id,
      name: projects.name,
      code: projects.code,
      status: projects.status
    })
    .from(projects)
    .where(eq(projects.erpIntegrationId, integrationId));
    
    // Get recent sync logs
    const syncLogs = await db.select()
      .from(erpSyncLogs)
      .where(eq(erpSyncLogs.integrationId, integrationId))
      .orderBy(desc(erpSyncLogs.createdAt))
      .limit(10);
    
    const response = {
      ...integration[0],
      projects: linkedProjects,
      syncLogs: syncLogs
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error fetching ERP integration details:', error);
    res.status(500).json({ message: 'Failed to fetch ERP integration details' });
  }
});

/**
 * POST /api/erp-integrations
 * 
 * Create a new ERP integration
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Validate request body against schema
    const validation = insertErpIntegrationSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid ERP integration data', 
        errors: validation.error.errors 
      });
    }
    
    // Insert the new ERP integration
    const result = await db.insert(erpIntegrations).values({
      ...validation.data,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning({ id: erpIntegrations.id });
    
    // Return the created ERP integration
    const createdIntegration = await db.select()
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, result[0].id))
      .limit(1);
    
    res.status(201).json(createdIntegration[0]);
  } catch (error) {
    console.error('Error creating ERP integration:', error);
    res.status(500).json({ message: 'Failed to create ERP integration' });
  }
});

/**
 * PATCH /api/erp-integrations/:id
 * 
 * Update an existing ERP integration
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const integrationId = Number(req.params.id);
    
    // Verify integration exists
    const integrationExists = await db.select({ id: erpIntegrations.id })
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, integrationId))
      .limit(1);
      
    if (integrationExists.length === 0) {
      return res.status(404).json({ message: 'ERP integration not found' });
    }
    
    // Validate request body (partial schema for updates)
    const updateErpIntegrationSchema = insertErpIntegrationSchema.partial();
    const validation = updateErpIntegrationSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: 'Invalid ERP integration data', 
        errors: validation.error.errors 
      });
    }
    
    // Update the integration
    await db.update(erpIntegrations)
      .set({
        ...validation.data,
        updatedAt: new Date()
      })
      .where(eq(erpIntegrations.id, integrationId));
    
    // Return the updated integration
    const updatedIntegration = await db.select()
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, integrationId))
      .limit(1);
    
    res.json(updatedIntegration[0]);
  } catch (error) {
    console.error('Error updating ERP integration:', error);
    res.status(500).json({ message: 'Failed to update ERP integration' });
  }
});

/**
 * DELETE /api/erp-integrations/:id
 * 
 * Delete an ERP integration
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const integrationId = Number(req.params.id);
    
    // Verify integration exists
    const integrationExists = await db.select({ id: erpIntegrations.id })
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, integrationId))
      .limit(1);
      
    if (integrationExists.length === 0) {
      return res.status(404).json({ message: 'ERP integration not found' });
    }
    
    // Check if any projects are using this integration
    const inUseProjects = await db.select({ id: projects.id })
      .from(projects)
      .where(eq(projects.erpIntegrationId, integrationId))
      .limit(1);
    
    if (inUseProjects.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete integration with linked projects. Update projects first.' 
      });
    }
    
    // Begin transaction to ensure all operations succeed or fail together
    await db.transaction(async (tx) => {
      // Delete all sync logs for this integration
      await tx.delete(erpSyncLogs)
        .where(eq(erpSyncLogs.integrationId, integrationId));
      
      // Delete the integration
      await tx.delete(erpIntegrations)
        .where(eq(erpIntegrations.id, integrationId));
    });
    
    res.status(204).end();
  } catch (error) {
    console.error('Error deleting ERP integration:', error);
    res.status(500).json({ message: 'Failed to delete ERP integration' });
  }
});

/**
 * POST /api/erp-integrations/:id/test
 * 
 * Test the connection to an ERP system
 */
router.post('/:id/test', async (req: Request, res: Response) => {
  try {
    const integrationId = Number(req.params.id);
    
    // Verify integration exists
    const integration = await db.select()
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, integrationId))
      .limit(1);
      
    if (integration.length === 0) {
      return res.status(404).json({ message: 'ERP integration not found' });
    }
    
    // TODO: Implement actual connection test logic
    // For now, we'll simulate a test based on the integration type
    
    const integrationData = integration[0];
    let testResult = {
      success: true,
      message: 'Connection successful',
      details: {
        responseTime: Math.floor(Math.random() * 500) + 50, // 50-550ms
        apiVersion: '1.2.3',
        serverTime: new Date().toISOString()
      }
    };
    
    // Simulate failures for certain cases
    if (integrationData.status === 'Error') {
      testResult = {
        success: false,
        message: 'Connection failed: API key rejected',
        details: {
          errorCode: 'AUTH_ERROR',
          responseTime: Math.floor(Math.random() * 200) + 800, // 800-1000ms
          serverTime: new Date().toISOString()
        }
      };
    }
    
    res.json(testResult);
  } catch (error) {
    console.error('Error testing ERP connection:', error);
    res.status(500).json({ message: 'Failed to test ERP connection' });
  }
});

/**
 * POST /api/erp-integrations/:id/sync
 * 
 * Manually trigger a synchronization with the ERP system
 */
router.post('/:id/sync', async (req: Request, res: Response) => {
  try {
    const integrationId = Number(req.params.id);
    
    // Verify integration exists
    const integration = await db.select()
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, integrationId))
      .limit(1);
      
    if (integration.length === 0) {
      return res.status(404).json({ message: 'ERP integration not found' });
    }
    
    // Start a new sync log
    const syncLog = await db.insert(erpSyncLogs).values({
      integrationId,
      status: 'In Progress',
      recordsSynced: 0,
      startedAt: new Date(),
      triggeredBy: 'Manual',
      errors: null,
      createdAt: new Date()
    }).returning({ id: erpSyncLogs.id });
    
    // TODO: Implement actual synchronization with ERP system
    // This would typically be done asynchronously, but for now we'll simulate completion
    
    // Update the sync log with completion
    setTimeout(async () => {
      try {
        // Simulate success or failure
        const success = Math.random() > 0.2; // 80% success rate
        
        let syncResult;
        if (success) {
          syncResult = {
            status: 'Success',
            recordsSynced: Math.floor(Math.random() * 200) + 50, // 50-250 records
            errors: null
          };
        } else {
          syncResult = {
            status: 'Failed',
            recordsSynced: Math.floor(Math.random() * 20), // 0-19 records
            errors: JSON.stringify({
              message: 'API timeout after partial sync',
              code: 'TIMEOUT'
            })
          };
        }
        
        // Update the sync log
        await db.update(erpSyncLogs)
          .set({
            ...syncResult,
            completedAt: new Date(),
            duration: Math.floor(Math.random() * 180) + 20 // 20-200 seconds
          })
          .where(eq(erpSyncLogs.id, syncLog[0].id));
        
        // Update the integration's last sync timestamp
        await db.update(erpIntegrations)
          .set({
            lastSyncedAt: new Date(),
            status: success ? 'Active' : 'Error'
          })
          .where(eq(erpIntegrations.id, integrationId));
      } catch (error) {
        console.error('Error updating sync status:', error);
      }
    }, 2000); // Simulate 2-second delay for sync
    
    // Return the initial sync log
    res.status(202).json({
      message: 'Synchronization started',
      syncId: syncLog[0].id
    });
  } catch (error) {
    console.error('Error starting ERP synchronization:', error);
    res.status(500).json({ message: 'Failed to start ERP synchronization' });
  }
});

/**
 * GET /api/erp-integrations/:id/sync-logs
 * 
 * Get synchronization logs for an ERP integration
 */
router.get('/:id/sync-logs', async (req: Request, res: Response) => {
  try {
    const integrationId = Number(req.params.id);
    
    // Verify integration exists
    const integrationExists = await db.select({ id: erpIntegrations.id })
      .from(erpIntegrations)
      .where(eq(erpIntegrations.id, integrationId))
      .limit(1);
      
    if (integrationExists.length === 0) {
      return res.status(404).json({ message: 'ERP integration not found' });
    }
    
    // Parse pagination parameters
    const limit = Number(req.query.limit) || 20;
    const offset = Number(req.query.offset) || 0;
    
    // Get sync logs with pagination
    const syncLogs = await db.select()
      .from(erpSyncLogs)
      .where(eq(erpSyncLogs.integrationId, integrationId))
      .orderBy(desc(erpSyncLogs.createdAt))
      .limit(limit)
      .offset(offset);
    
    // Get total count for pagination
    const countResult = await db.select({
      count: sql<number>`count(*)`
    })
    .from(erpSyncLogs)
    .where(eq(erpSyncLogs.integrationId, integrationId));
    
    res.json({
      logs: syncLogs,
      pagination: {
        total: countResult[0].count,
        limit,
        offset
      }
    });
  } catch (error) {
    console.error('Error fetching sync logs:', error);
    res.status(500).json({ message: 'Failed to fetch sync logs' });
  }
});

export default router;

// Helper imports needed in the file
import { sql } from 'drizzle-orm';