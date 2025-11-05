// src/app.ts
import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import { initializeSocketHandlers } from './socket/handlers';
import activationRoutes from './routes/activation';
import { recoverDeviceConnections } from './utils/socketUtils';
import { deviceSocketMap } from './controller/activationController';
import RedisService from './services/RedisService';


// Create Express app
const app = express();

// Create HTTP server
const httpServer = createServer(app);

// Create Socket.IO server
export const io = new SocketIOServer(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true
    },
    transports: ['websocket', 'polling']
});

// Middleware
app.use(cors({
    origin: "*",
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        connectedDevices: Array.from(require('./controller/activationController').deviceSocketMap.keys()).length
    });
});

// Add this debug endpoint to your app.ts temporarily
app.get('/debug/device/:deviceId', async (req, res) => {
    try {
        const { deviceId } = req.params;
        console.log(`🔍 Debugging device: ${deviceId}`);

        // Check memory map
        const socketIdFromMemory = deviceSocketMap.get(deviceId);
        console.log(`📝 Memory map has: ${socketIdFromMemory || 'NOT FOUND'}`);

        // Check Redis
        const socketIdFromRedis = await RedisService.getSocketByDevice(deviceId);
        console.log(`📦 Redis has: ${socketIdFromRedis || 'NOT FOUND'}`);

        // Check actual socket connections
        const allConnectedSockets = Array.from(io.sockets.sockets.entries()).map(([id, socket]) => ({
            id,
            deviceId: socket.data?.deviceId,
            connected: socket.connected,
            registeredAt: socket.data?.registeredAt
        }));
        console.log(`🔌 All connected sockets:`, allConnectedSockets);

        // Check if the socket ID exists and is connected
        let socketExists = false;
        let socketConnected = false;
        if (socketIdFromMemory || socketIdFromRedis) {
            const socketId = socketIdFromMemory || socketIdFromRedis;
            const socket = io.sockets.sockets.get(socketId);
            socketExists = !!socket;
            socketConnected = socket ? socket.connected : false;
            console.log(`🔍 Socket ${socketId}: exists=${socketExists}, connected=${socketConnected}`);
        }

        res.json({
            deviceId,
            memory: socketIdFromMemory,
            redis: socketIdFromRedis,
            socketExists,
            socketConnected,
            allConnectedSockets,
            totalConnected: io.sockets.sockets.size,
            memoryMapSize: deviceSocketMap.size,
            redisDeviceCount: await RedisService.getConnectionCount()
        });

    } catch (error) {
        console.error('Error debugging device:', error);
        res.status(500).json({ error: error.message });
    }
});

// API Routes
app.use('/api/activation', activationRoutes);


// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ 
        error: 'Endpoint not found',
        method: req.method,
        path: req.originalUrl
    });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Error:', err);
    res.status(500).json({ 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
});

// Initialize Socket.IO handlers
// Call this after initializing socket handlers
const socketHandlers = initializeSocketHandlers(io);
recoverDeviceConnections(); // ✅ Add this line

// Socket.IO connection handling
io.on('connection', (socket) => {
    socketHandlers.handleConnection(socket);
});

// Socket.IO error handling
io.on('connect_error', (error) => {
    console.error('Socket.IO connection error:', error);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    httpServer.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    httpServer.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
    });
});

export { app, httpServer };

// Start server (if this file is run directly)
if (require.main === module) {
    const PORT = process.env.PORT || 3009;
    
    httpServer.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
        console.log(`📡 Socket.IO server ready`);
        console.log(`🔗 HTTP API: http://localhost:${PORT}/api`);
        console.log(`⚡ Socket URL: http://localhost:${PORT}`);
        console.log(`💚 Health check: http://localhost:${PORT}/health`);
    });
}