// src/services/RedisService.ts
import 'dotenv/config';
import Redis from 'ioredis';

const { REDIS_HOST, REDIS_PASSWORD } = process.env;

class RedisService {
    private client: Redis;

    constructor() {

        this.client = new Redis({
            host: REDIS_HOST,
            port: 6380,
            password: REDIS_PASSWORD,

            // ✅ ADD THIS - Required for Azure Redis port 6380
            tls: {
                servername: 'android-display.redis.cache.windows.net',
                // For development, you can set this to false if you get cert issues
                rejectUnauthorized: process.env.NODE_ENV !== 'test'
            },

            // Optional but recommended
            connectTimeout: 10000,
            commandTimeout: 5000,
            lazyConnect: true,
            maxRetriesPerRequest: 3
        });

        // Connection event handlers
        this.client.on('connect', () => {
            console.log('✅ Redis connected successfully');
        });

        this.client.on('error', (error) => {
            console.error('❌ Redis connection error:', error);
        });

        this.client.on('close', () => {
            console.log('🔌 Redis connection closed');
        });

        this.client.on('reconnecting', () => {
            console.log('🔄 Redis reconnecting...');
        });
    }

    async setDeviceSocket(deviceId: string, socketId: string): Promise<void> {
        try {
            await Promise.all([
                this.client.hset('device_sockets', deviceId, socketId),
                this.client.hset('socket_devices', socketId, deviceId),
                this.client.setex(`device:${deviceId}:heartbeat`, 60, Date.now().toString())
            ]);
        } catch (error) {
            console.error('Error setting device socket in Redis:', error);
            throw error;
        }
    }

    async getSocketByDevice(deviceId: string): Promise<string | null> {
        try {
            return await this.client.hget('device_sockets', deviceId);
        } catch (error) {
            console.error('Error getting socket by device from Redis:', error);
            return null;
        }
    }

    async getDeviceBySocket(socketId: string): Promise<string | null> {
        try {
            return await this.client.hget('socket_devices', socketId);
        } catch (error) {
            console.error('Error getting device by socket from Redis:', error);
            return null;
        }
    }

    async removeDevice(deviceId: string): Promise<void> {
        try {
            const socketId = await this.client.hget('device_sockets', deviceId);
            if (socketId) {
                await Promise.all([
                    this.client.hdel('device_sockets', deviceId),
                    this.client.hdel('socket_devices', socketId),
                    this.client.del(`device:${deviceId}:heartbeat`)
                ]);
            }
        } catch (error) {
            console.error('Error removing device from Redis:', error);
            throw error;
        }
    }

    async removeSocket(socketId: string): Promise<void> {
        try {
            const deviceId = await this.client.hget('socket_devices', socketId);
            if (deviceId) {
                await this.removeDevice(deviceId);
            }
        } catch (error) {
            console.error('Error removing socket from Redis:', error);
            throw error;
        }
    }

    async getAllConnectedDevices(): Promise<string[]> {
        try {
            return await this.client.hkeys('device_sockets');
        } catch (error) {
            console.error('Error getting all connected devices from Redis:', error);
            return [];
        }
    }

    async updateHeartbeat(deviceId: string): Promise<void> {
        try {
            await this.client.setex(`device:${deviceId}:heartbeat`, 60, Date.now().toString());
        } catch (error) {
            console.error('Error updating heartbeat in Redis:', error);
            // Don't throw - heartbeat errors shouldn't break the app
        }
    }

    async getConnectionCount(): Promise<number> {
        try {
            return await this.client.hlen('device_sockets');
        } catch (error) {
            console.error('Error getting connection count from Redis:', error);
            return 0;
        }
    }

    async isConnected(): Promise<boolean> {
        try {
            const result = await this.client.ping();
            return result === 'PONG';
        } catch (error) {
            return false;
        }
    }

    async disconnect(): Promise<void> {
        try {
            await this.client.quit();
            console.log('✅ Redis disconnected gracefully');
        } catch (error) {
            console.error('Error disconnecting from Redis:', error);
        }
    }

    // Debug helper
    async getDebugInfo(): Promise<any> {
        try {
            const [deviceCount, allDevices] = await Promise.all([
                this.getConnectionCount(),
                this.getAllConnectedDevices()
            ]);

            return {
                connected: await this.isConnected(),
                deviceCount,
                devices: allDevices.map(id => id.slice(-8)), // Only show last 8 chars for privacy
            };
        } catch (error) {
            return { error: error.message };
        }
    }
}

export default new RedisService();