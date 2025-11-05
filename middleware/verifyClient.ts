const verifyClient = (req, res, next) => {
    // 1. Validate API Key
    const apiKey = req.headers['x-api-key'] ||
        req.headers['authorization']?.replace('Bearer ', '');

    if (apiKey !== process.env.ACTIVATION_API_KEY) {
        return res.status(401).json({
            success: false, 
            error: 'Invalid API key'
        });
    }

    // 2. Validate App Signature
    const appSignature = req.headers['x-app-signature'];
    const clientId = req.headers['x-client-id'];

    if (appSignature !== 'EOS_AndroidTV_DisplayApp' ||
        clientId !== 'eos-androidtv-display-client') {
        return res.status(403).json({
            success: false, 
            error: 'Invalid app signature'
        });
    }

    // 3. Validate Platform
    const platform = req.headers['x-platform'];
    const deviceType = req.headers['x-device-type'];

    // Accept both android and web platforms
    const validPlatforms = ['android'];
    const validDeviceTypes = ['android-tv'];

    if (!validPlatforms.includes(platform) || !validDeviceTypes.includes(deviceType)) {
        return res.status(400).json({
            success: false, 
            error: `Invalid platform. Expected: ${validPlatforms.join('/')} with device type: ${validDeviceTypes.join('/')}`
        });
    }

    next();
};

export default verifyClient;