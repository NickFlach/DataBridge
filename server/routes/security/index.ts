/**
 * Security Routes
 *
 * These routes provide security monitoring and threat information
 * for the advanced security monitoring dashboard.
 */

import { Router } from 'express';
import { SecurityMonitorService } from '../../securityMonitorService';
import { storage } from '../../storage';
import honeypotRoutes from './honeypot';

const router = Router();

// Mount honeypot activity routes
router.use(honeypotRoutes);

// Get security threats with optional filtering
router.get('/threats', async (req, res) => {
  try {
    const threats = await SecurityMonitorService.getSecurityThreats({
      limit: 50
    });
    
    res.json({
      threats,
      total: threats.length
    });
  } catch (error) {
    console.error('Error fetching security threats:', error);
    res.status(500).json({
      error: 'Failed to fetch security threats',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update a threat's blocked status
router.patch('/threats/:id/block', async (req, res) => {
  try {
    const { id } = req.params;
    const { blockedStatus } = req.body;
    
    if (!blockedStatus || !['none', 'temporary', 'permanent'].includes(blockedStatus)) {
      return res.status(400).json({ error: 'Invalid blocked status' });
    }
    
    const updatedThreat = await storage.updateSecurityThreatBlockStatus(
      parseInt(id), 
      blockedStatus
    );
    
    if (!updatedThreat) {
      return res.status(404).json({ error: 'Threat not found' });
    }
    
    res.json(updatedThreat);
  } catch (error) {
    console.error('Error updating threat block status:', error);
    res.status(500).json({
      error: 'Failed to update threat block status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Block IP address
router.post('/block-ip', async (req, res) => {
  try {
    const { ipAddress, blockedStatus } = req.body;
    
    if (!ipAddress) {
      return res.status(400).json({ error: 'IP address is required' });
    }
    
    if (!blockedStatus || !['temporary', 'permanent'].includes(blockedStatus)) {
      return res.status(400).json({ error: 'Invalid blocked status' });
    }
    
    const updatedThreats = await storage.updateSecurityThreatByIp(
      ipAddress, 
      blockedStatus
    );
    
    res.json({
      blockedIp: ipAddress,
      blockedStatus,
      affectedRecords: updatedThreats.length
    });
  } catch (error) {
    console.error('Error blocking IP address:', error);
    res.status(500).json({
      error: 'Failed to block IP address',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
