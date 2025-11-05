// src/routes/activation.ts
import { Router } from 'express';
import {
    generateCode,
    completeActivation,
    checkStatus,
    cancelActivation,
    cleanupExpiredCodes,
    getDeviceActivation,
    deactivateDevice,  // ✅ Add new import
    updateDisplay,
    checkForUpdates,
    forceCleanup,
    getPendingActivations,
    updatMedia
} from '../controller/activationController';
import { createDynamicTokenVerifier } from '../middleware/verifyDynamicToken';
import verifyClient from '../middleware/verifyClient';

const router = Router();

// 📱 Generate activation code (called by Android TV app)
router.post('/generate-code', verifyClient, generateCode);

// ✅ Complete activation (called by enterprise web app)
router.post('/complete', createDynamicTokenVerifier('display-activation'), completeActivation);

router.put('/update', createDynamicTokenVerifier('display-activation'), updateDisplay);

router.post('/check-update', createDynamicTokenVerifier('display-activation'), checkForUpdates);

router.post('/update-media/:unit', createDynamicTokenVerifier('display-activation'), updatMedia);

// 🔍 Check activation status
router.get('/status/:code', verifyClient, checkStatus);

// 🗑️ Cancel activation
router.post('/cancel', verifyClient, cancelActivation);

// 🔓 Deactivate device (NEW ROUTE)
router.post('/deactivate', verifyClient, deactivateDevice);

router.post('/deactivate-external', createDynamicTokenVerifier('display-activation'), deactivateDevice);

// 🧹 Cleanup expired codes (utility endpoint)
router.post('/cleanup', cleanupExpiredCodes);

// 📊 Get device activation details
router.get('/device/:deviceId', getDeviceActivation);

router.post('/cleanup', forceCleanup);       

router.get('/pending', getPendingActivations);       

// 📋 List all pending activations (for admin/debugging)
router.get('/pending', async (req, res) => {
    try {
        const { db } = require('../db');
        const pendingCodes = await db('activation_codes')
            .select('code', 'device_id', 'expires_at', 'created_at')
            .where('status', 'pending')
            .where('expires_at', '>', new Date())
            .orderBy('created_at', 'desc');

        res.json({
            success: true,
            count: pendingCodes.length,
            codes: pendingCodes
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 🩺 Debug table structure (for troubleshooting)
router.get('/debug/table', async (req, res) => {
    try {
        const { db } = require('../db');

        // Check if table exists
        const tableExists = await db.raw(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_NAME = 'activation_codes'
        `);

        if (tableExists.length === 0) {
            return res.json({
                success: false,
                tableExists: false,
                message: 'Table activation_codes does not exist. Run migrations first.',
                suggestion: 'npx knex migrate:latest'
            });
        }

        // Get column information
        const columns = await db.raw(`
            SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_NAME = 'activation_codes'
            ORDER BY ORDINAL_POSITION
        `);

        // Get sample data
        const sampleData = await db.raw(`
            SELECT TOP 5 * FROM activation_codes ORDER BY created_at DESC
        `);

        res.json({
            success: true,
            tableExists: true,
            columns: columns,
            sampleData: sampleData,
            recordCount: await db.raw(`SELECT COUNT(*) as count FROM activation_codes`)
        });
    } catch (error) {
        console.error('Error in debug route:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

export default router;