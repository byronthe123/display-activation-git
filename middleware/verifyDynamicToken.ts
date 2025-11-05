// Add this import at the top with other requires

import { getApiKey } from "../utils/keyManager";

// Note: You'll need to handle the ES module import in CommonJS
const crypto = require('crypto'); 

// Add this new function after the existing verifyTokenLogic
export const createDynamicTokenVerifier = (keyId) => {
    return async (req, res, next) => {
        if (process.env.NODE_ENV === 'test') {
            return next();
        }

        const clientIP = req.ip || req.connection.remoteAddress;
        
        try {
            // Validate authorization header format
            const bearerHeader = req.headers['authorization'];
            if (!bearerHeader || !bearerHeader.startsWith('Bearer ')) {
                console.warn('Invalid or missing authorization for dynamic token', {
                    ip: clientIP,
                    path: req.path,
                    keyId: keyId, // Now comes from parameter, not client
                    timestamp: new Date().toISOString()
                });
                return res.status(401).json({ error: 'Invalid authorization' });
            }

            const bearer = bearerHeader.split(' ');
            const bearerToken = bearer[1];

            // Fetch the expected token from key manager
            const { key: expectedToken } = await getApiKey(keyId);

            // Timing-safe comparison
            if (bearerToken && crypto.timingSafeEqual(
                Buffer.from(bearerToken, 'utf8'),
                Buffer.from(expectedToken, 'utf8')
            )) {
                req.keyId = keyId; // Store for downstream use
                next();
            } else {
                console.warn('Failed dynamic token authentication', {
                    ip: clientIP,
                    path: req.path,
                    keyId: keyId,
                    userAgent: req.get('User-Agent'),
                    timestamp: new Date().toISOString()
                });
                res.sendStatus(403);
            }

        } catch (error) {
            console.error('Error in dynamic token verification:', error.message);
            console.error('Dynamic token verification error', {
                ip: clientIP,
                path: req.path,
                keyId: keyId,
                error: error.message,
                timestamp: new Date().toISOString()
            });
            
            res.status(500).json({ error: 'Authentication service unavailable' });
        }
    };
};
