// src/controllers/activationController.ts
import { RequestHandler } from 'express';
import crypto from 'crypto';
import { utils } from '../utils';
import { db } from '../db';
import { io } from '../app';
import _ from 'lodash';
import { sendToDevice } from '../utils/socketUtils';

const { asyncHandler } = utils;

// 🔥 Device Socket Map - Tracks device_id -> socket_id mappings
export const deviceSocketMap = new Map<string, string>();

// 🔑 Generate Refresh Token
export const generateRefreshToken = (): string => {
    return crypto.randomBytes(32).toString('hex');
};

// 🔑 Generate API Key (you might need this too)
export const generateApiKey = (): string => {
    const timestamp = Date.now().toString(36);
    const random = crypto.randomBytes(16).toString('hex');
    return `ak_${timestamp}_${random}`;
};

// 📱 Generate Activation Code
export const generateCode: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { deviceId, code, sessionId, expiresAt, deviceInfo, invalidateOldCodes } = req.body;

        // 🔥 CRITICAL FIX: Invalidate all old pending codes for this device first
        if (invalidateOldCodes !== false) { // Default to true
            console.log(`🧹 Invalidating old pending codes for device: ${deviceId}`);
            
            await db('activation_codes')
                .update({ 
                    status: 'expired'
                })
                .where({ 
                    device_id: deviceId, 
                    status: 'pending' 
                });
                
            console.log(`✅ Old codes invalidated for device: ${deviceId}`);
        }

        // Now create the new activation code
        await db.raw(
            `EXEC sp_CreateActivationCode 
                @Code = ?, 
                @DeviceId = ?, 
                @SessionId = ?, 
                @ExpiresAt = ?, 
                @DeviceInfo = ?`,
            [code, deviceId, sessionId, expiresAt, JSON.stringify(deviceInfo)]
        );

        console.log(`✅ New activation code generated: ${code} for device: ${deviceId}`);
        res.json({ success: true, code });
        
    } catch (error) {
        console.error('❌ Error generating activation code:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ✅ Complete Activation
// Simplified completeActivation controller (no refresh tokens)
export const completeActivation: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { code, userId, settings } = req.body;

        // Generate API credentials (no refresh token needed)
        const apiKey = generateApiKey();

        // Point to display-backend service
        const apiUrl = process.env.DISPLAY_BACKEND_URL;

        // Complete activation
        const result = await db.raw(
            `EXEC sp_CompleteActivation 
                @Code = ?, 
                @UserId = ?, 
                @ApiKey = ?, 
                @ApiUrl = ?, 
                @Settings = ?`,
            [code, userId, apiKey, apiUrl, JSON.stringify(settings || {})]
        );
        // Extract device_id from stored procedure result

        const deviceId = _.get(result, '[0].device_id', null);
        if (!deviceId) {
            console.log('Invalid or expired activation code');
            return res.status(400).json({ error: 'Invalid or expired activation code' });
        }

        const activationData = {
            apiKey,
            apiUrl,
            settings: settings || {},
            userId,
            apiTimeout: 10000
        };

        // Send activation success to device via socket
        const socketResult = await sendToDevice(deviceId, 'ACTIVATION_SUCCESS', activationData);

        if (socketResult.success) {
            console.log(`✅ Activation success sent to device: ${deviceId.slice(-8)}`);
        } else {
            console.warn(`⚠️ Could not send activation to device: ${deviceId.slice(-8)} - ${socketResult.error}`);
            // Note: We still return success because activation was completed in DB
            // The device will get the activation when it reconnects
        }

        res.json({
            success: true,
            deviceId,
            message: 'Device activated successfully'
        });

    } catch (error) {
        console.error('Error completing activation:', error);

        if (error.message?.includes('Invalid or expired activation code')) {
            return res.status(400).json({
                success: false,
                error: 'Invalid or expired activation code'
            });
        }

        res.status(500).json({
            success: false,
            error: 'Internal server error during activation'
        });
    }
});

export const updateDisplay: RequestHandler = asyncHandler(async (req, res) => {
    try {
        console.log('Raw settings from req.body:', JSON.stringify(req.body, null, 2));
        const { deviceId, userId, settings, updatedAt } = req.body;
        console.log(settings);

        // Complete activation
        // const result = await db.raw(
        //     `EXEC sp_UpdateDisplay 
        //         @DeviceId = ?, 
        //         @UserId = ?, 
        //         @Settings = ?,
        //         @UpdatedAt = ?`,
        //     [deviceId, userId, JSON.stringify(settings), updatedAt]
        // );

        await db('device_activations')
            .update({
                'settings': JSON.stringify(settings),
            })
            .where('device_id', deviceId);

        const socketResult = await sendToDevice(deviceId, 'SETTINGS_UPDATE', settings);

        if (socketResult.success) {
            console.log(`✅ Activation success sent to device: ${deviceId.slice(-8)}`);
        } else {
            console.warn(`⚠️ Could not send activation to device: ${deviceId.slice(-8)} - ${socketResult.error}`);
            // Note: We still return success because activation was completed in DB
            // The device will get the activation when it reconnects
        }

        res.json({
            success: true,
            deviceId,
            message: 'Display updated successfully'
        });

    } catch (error) {
        console.error('Error updated display:', error);

        res.status(500).json({
            success: false,
            error: 'Internal server error during update'
        });
    }
});

// 🔍 Check Activation Status
export const checkStatus: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { code } = req.params;

        const [activation] = await db.raw(
            `EXEC sp_GetActivationByCode @Code = ?`,
            [code]
        );

        if (!activation) {
            return res.status(404).json({ error: 'Activation code not found' });
        }

        const isExpired = new Date(activation.expires_at) < new Date();
        const isCompleted = activation.status === 'completed';

        res.json({
            success: true,
            status: activation.status,
            isExpired,
            isCompleted,
            expiresAt: activation.expires_at,
            deviceId: activation.device_id
        });
    } catch (error) {
        console.error('Error checking activation status:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

//UPDATE_AVAILABLE
export const checkForUpdates: RequestHandler = asyncHandler(async (req, res) => {
    try {
        io.emit('UPDATE_AVAILABLE');
        res.json({ success: true });
    } catch (error) {
        console.error('Error sending socket request:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// UPDATE_MEDIA
export const updatMedia: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { unit } = req.query;
        io.emit('UPDATE_MEDIA', unit);
        res.json({ success: true });
    } catch (error) {
        console.error('Error sending socket request:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 🗑️ Cancel Activation
export const cancelActivation: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { code, deviceId } = req.body;

        if (code) {
            // Cancel specific code
            await db('activation_codes')
                .update({ status: 'expired' })
                .where({ code: code, status: 'pending' });
                
            console.log(`Cancelled specific code: ${code}`);
            
        } else if (deviceId) {
            // Cancel all pending codes for device
            const result = await db('activation_codes')
                .update({ status: 'expired' })
                .where({ device_id: deviceId, status: 'pending' });
                
            console.log(`Cancelled ${result} codes for device: ${deviceId}`);
        } else {
            return res.status(400).json({ 
                success: false, 
                error: 'Either code or deviceId is required' 
            });
        }

        res.json({ success: true, message: 'Activation cancelled' });
        
    } catch (error) {
        console.error('Error cancelling activation:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 🧹 Cleanup Expired Codes (utility function for cron jobs)
export const cleanupExpiredCodes: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const result = await db.raw(`EXEC sp_CleanupExpiredCodes`);
        const expiredCount = result[0]?.expired_count || 0;

        res.json({
            success: true,
            message: `Cleaned up ${expiredCount} expired codes`
        });
    } catch (error) {
        console.error('Error cleaning up expired codes:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 📊 Get Device Activation Info
export const getDeviceActivation: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { deviceId } = req.params;

        const [activation] = await db.raw(
            `EXEC sp_GetDeviceActivation @DeviceId = ?`,
            [deviceId]
        );

        if (!activation) {
            return res.status(404).json({ error: 'Device activation not found' });
        }

        // Don't expose sensitive data
        const { api_key, ...safeActivation } = activation;

        res.json({
            success: true,
            activation: {
                ...safeActivation,
                hasApiKey: !!api_key
            }
        });
    } catch (error) {
        console.error('Error getting device activation:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

export const deactivateDevice: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { deviceId } = req.body;

        if (!deviceId) {
            return res.status(400).json({ success: false, error: 'Device ID is required' });
        }

        const [activation] = await db.raw(
            `EXEC sp_GetDeviceActivation @DeviceId = ?`,
            [deviceId]
        );

        if (!activation) {
            return res.status(404).json({
                success: false,
                error: 'Device activation not found'
            });
        }

        // Remove device activation
        await db('device_activations')
            .where({ device_id: deviceId })
            .del();

        // 🔥 ENHANCED: Also mark any pending activation codes for this device as expired
        const expiredCodes = await db('activation_codes')
            .update({ status: 'expired' })
            .where({ device_id: deviceId, status: 'pending' });

        console.log(`🧹 Expired ${expiredCodes} pending codes during deactivation`);

        await sendToDevice(deviceId, 'ACTIVATION_REVOKED', {
            reason: 'Device deactivated',
            timestamp: new Date().toISOString()
        });

        console.log(`Device ${deviceId} deactivated successfully`);
        res.json({
            success: true,
            message: 'Device deactivated successfully',
            deviceId,
            expiredCodes
        });
        
    } catch (error) {
        console.error('Error deactivating device:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 🆕 NEW: Force cleanup endpoint for manual cleanup
export const forceCleanup: RequestHandler = asyncHandler(async (req, res) => {
    try {
        const { deviceId } = req.body;

        if (!deviceId) {
            return res.status(400).json({ 
                success: false, 
                error: 'Device ID is required' 
            });
        }

        // Mark all pending codes for this device as expired
        const result = await db('activation_codes')
            .update({ status: 'expired' })
            .where({ device_id: deviceId, status: 'pending' });

        console.log(`🧹 Force cleanup: expired ${result} codes for device: ${deviceId}`);
        
        res.json({ 
            success: true, 
            message: `Cleaned up ${result} pending codes`,
            expiredCount: result
        });
        
    } catch (error) {
        console.error('Error in force cleanup:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 📋 NEW: Get pending activations (for your web app)
export const getPendingActivations: RequestHandler = asyncHandler(async (req, res) => {
    try {
        // Only get non-expired pending codes
        const pendingCodes = await db('activation_codes')
            .select([
                'code',
                'device_id', 
                'created_at',
                'expires_at',
                'device_info'
            ])
            .where({ status: 'pending' })
            .where('expires_at', '>', new Date()) // Only non-expired
            .orderBy('created_at', 'desc');

        // Format for frontend display
        const formattedCodes = pendingCodes.map(activation => ({
            code: activation.code,
            deviceId: activation.device_id,
            shortDeviceId: activation.device_id?.slice(-6) || 'Unknown',
            createdAt: activation.created_at,
            expiresAt: activation.expires_at,
            deviceInfo: activation.device_info ? JSON.parse(activation.device_info) : null
        }));

        res.json({ 
            success: true, 
            pendingActivations: formattedCodes,
            count: formattedCodes.length
        });
        
    } catch (error) {
        console.error('Error getting pending activations:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});
