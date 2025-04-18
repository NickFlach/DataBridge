import { Router } from 'express';
import { Request, Response, NextFunction } from 'express';
import { storage } from '../../storage';
import { db } from '../../db';
import { sql } from 'drizzle-orm';
import { eq, and } from 'drizzle-orm';
import {
  resourceAssignments,
  resourceSkills,
  resourceCalendars,
  insertResourceAssignmentSchema,
  insertResourceSkillSchema,
  insertResourceCalendarSchema
} from '@shared/schema';
import { z } from 'zod';

// Extend the Express Request interface to add session property
declare module 'express-session' {
  interface SessionData {
    userId?: number;
  }
}

// Extend Express Request to include our session
declare module 'express' {
  interface Request {
    session: {
      userId?: number;
      [key: string]: any;
    }
  }
}

/**
 * Resource Management API Router
 * 
 * This router provides endpoints for managing team member resources:
 * - GET    /api/project-management/resources/assignments - List all resource assignments
 * - GET    /api/project-management/resources/assignments/:id - Get a specific resource assignment
 * - GET    /api/project-management/resources/assignments/team/:teamMemberId - List assignments for a team member
 * - GET    /api/project-management/resources/assignments/project/:projectId - List assignments for a project
 * - POST   /api/project-management/resources/assignments - Create a new resource assignment
 * - GET    /api/project-management/resources/team-members/project-managers - List all project managers
 * - GET    /api/project-management/resources/team-members/engineers - List all engineers
 */
const router = Router();

// Middleware to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};

/**
 * GET /api/project-management/resources/assignments
 * 
 * List all resource assignments with team member and project details
 */
router.get('/assignments', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const results = await db.execute(sql`
      SELECT 
        ra.*, 
        tm.initials as team_member_initials,
        tm.role as team_member_role,
        p.name as project_name
      FROM resource_assignments ra
      JOIN team_members tm ON ra.team_member_id = tm.id
      JOIN projects p ON ra.project_id = p.id
      ORDER BY ra.created_at DESC
    `);
    
    res.json(results.rows);
  } catch (error) {
    console.error('Error getting resource assignments:', error);
    res.status(500).json({ message: 'Failed to retrieve resource assignments' });
  }
});

/**
 * GET /api/project-management/resources/assignments/:id
 * 
 * Get a specific resource assignment by ID
 */
router.get('/assignments/:id', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const parsedId = parseInt(id, 10);
    
    if (isNaN(parsedId)) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    const results = await db.execute(sql`
      SELECT 
        ra.*, 
        tm.initials as team_member_initials,
        tm.role as team_member_role,
        p.name as project_name
      FROM resource_assignments ra
      JOIN team_members tm ON ra.team_member_id = tm.id
      JOIN projects p ON ra.project_id = p.id
      WHERE ra.id = ${parsedId}
    `);
    
    if (results.rows.length === 0) {
      return res.status(404).json({ message: 'Resource assignment not found' });
    }
    
    res.json(results.rows[0]);
  } catch (error) {
    console.error('Error getting resource assignment:', error);
    res.status(500).json({ message: 'Failed to retrieve resource assignment' });
  }
});

/**
 * GET /api/project-management/resources/assignments/team/:teamMemberId
 * 
 * List all resource assignments for a specific team member
 */
router.get('/assignments/team/:teamMemberId', isAuthenticated, async (req: Request, res: Response) => {
  try {
    const { teamMemberId } = req.params;
    const parsedId = parseInt(teamMemberId, 10);
    
    if (isNaN(parsedId)) {
      return res.status(400).json({ message: 'Invalid team member ID format' });
    }

    const results = await db.execute(sql`
      SELECT 
        ra.*, 
        p.name as project_name
      FROM resource_assignments ra
      JOIN projects p ON ra.project_id = p.id
      WHERE ra.team_member_id = ${parsedId}
      ORDER BY ra.start_date DESC
    `);
    
    res.json(results.rows);
  } catch (error) {
    console.error('Error getting team member assignments:', error);
    res.status(500).json({ message: 'Failed to retrieve team member assignments' });
  }
});

/**
 * GET /api/project-management/resources/assignments/project/:projectId
 * 
 * List all resource assignments for a specific project
 */
router.get('/assignments/project/:projectId', isAuthenticated, async (req, res) => {
  try {
    const { projectId } = req.params;
    const parsedId = parseInt(projectId, 10);
    
    if (isNaN(parsedId)) {
      return res.status(400).json({ message: 'Invalid project ID format' });
    }

    const results = await db.execute(sql`
      SELECT 
        ra.*, 
        tm.initials as team_member_initials,
        tm.role as team_member_role,
        tm.code_name as team_member_code_name
      FROM resource_assignments ra
      JOIN team_members tm ON ra.team_member_id = tm.id
      WHERE ra.project_id = ${parsedId}
      ORDER BY ra.role_type, tm.initials
    `);
    
    res.json(results.rows);
  } catch (error) {
    console.error('Error getting project assignments:', error);
    res.status(500).json({ message: 'Failed to retrieve project assignments' });
  }
});

/**
 * POST /api/project-management/resources/assignments
 * 
 * Create a new resource assignment
 */
router.post('/assignments', isAuthenticated, async (req, res) => {
  try {
    // Validate the request body against the schema
    const validatedData = insertResourceAssignmentSchema.parse(req.body);
    
    // Insert the new resource assignment
    const [newAssignment] = await db.insert(resourceAssignments).values(validatedData).returning();
    
    res.status(201).json(newAssignment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.errors });
    }
    
    console.error('Error creating resource assignment:', error);
    res.status(500).json({ message: 'Failed to create resource assignment' });
  }
});

/**
 * GET /api/project-management/resources/team-members/project-managers
 * 
 * List all team members who are designated as project managers
 */
router.get('/team-members/project-managers', isAuthenticated, async (req, res) => {
  try {
    const results = await db.execute(sql`
      SELECT 
        tm.id, 
        tm.initials, 
        tm.code_name, 
        tm.role, 
        tm.specialization,
        u.id as user_id
      FROM team_members tm
      JOIN users u ON tm.user_id = u.id
      WHERE tm.is_project_manager = true
      ORDER BY tm.initials
    `);
    
    res.json(results.rows);
  } catch (error) {
    console.error('Error getting project managers:', error);
    res.status(500).json({ message: 'Failed to retrieve project managers' });
  }
});

/**
 * GET /api/project-management/resources/team-members/engineers
 * 
 * List all team members who are designated as engineers
 */
router.get('/team-members/engineers', isAuthenticated, async (req, res) => {
  try {
    const results = await db.execute(sql`
      SELECT 
        tm.id, 
        tm.initials, 
        tm.code_name, 
        tm.role, 
        tm.specialization,
        u.id as user_id
      FROM team_members tm
      JOIN users u ON tm.user_id = u.id
      WHERE tm.is_engineer = true
      ORDER BY tm.initials
    `);
    
    res.json(results.rows);
  } catch (error) {
    console.error('Error getting engineers:', error);
    res.status(500).json({ message: 'Failed to retrieve engineers' });
  }
});

export default router;