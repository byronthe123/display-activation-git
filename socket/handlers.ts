// src/socket/handlers.ts
import { Server as SocketIOServer, Socket } from 'socket.io';
import { deviceSocketMap } from '../controller/activationController';
import RedisService from '../services/RedisService'; // ✅ Add this import

// Define socket event types
interface DeviceRegistrationData {
    deviceId: string;
    deviceType: 'android-tv';
    version: string;
    model?: string;
    osVersion?: string;
}

interface HeartbeatData {
    deviceId: string;
    timestamp: number;
    status?: 'active' | 'idle';
}

// Socket event handlers
export class SocketHandlers {
    private io: SocketIOServer;

    constructor(io: SocketIOServer) {
        this.io = io;
    }

    // Handle new socket connections
    handleConnection(socket: Socket) {
        console.log(`Socket connected: ${socket.id}`);

        // Device registration
        socket.on('DEVICE_REGISTER', (data: DeviceRegistrationData) => {
            this.handleDeviceRegister(socket, data);
        });

        // Heartbeat from device
        socket.on('HEARTBEAT', (data: HeartbeatData) => {
            this.handleHeartbeat(socket, data);
        });

        // Settings changed notification
        socket.on('SETTINGS_CHANGED', (data: any) => {
            this.handleSettingsChanged(socket, data);
        });

        // Status update from device
        socket.on('STATUS_UPDATE', (data: any) => {
            this.handleStatusUpdate(socket, data);
        });

        // Error report from device
        socket.on('ERROR_REPORT', (data: any) => {
            this.handleErrorReport(socket, data);
        });

        // Handle disconnection
        socket.on('disconnect', (reason: string) => {
            this.handleDisconnect(socket, reason);
        });
    }

    // Register device and map to socket
    private async handleDeviceRegister(socket: Socket, data: DeviceRegistrationData) {
        try {
            const { deviceId, deviceType, version, model, osVersion } = data;

            console.log(`📱 Device registration: ${deviceId.slice(-8)} -> Socket: ${socket.id}`);

            // ✅ Store in BOTH memory (fast access) AND Redis (persistence)
            deviceSocketMap.set(deviceId, socket.id);
            await RedisService.setDeviceSocket(deviceId, socket.id);

            // Store device info in socket
            socket.data = {
                deviceId,
                deviceType,
                version,
                model,
                osVersion,
                registeredAt: new Date()
            };

            console.log(`✅ Device registered: ${deviceId.slice(-8)} -> Socket: ${socket.id}`);
            console.log(`📊 Active devices - Memory: ${deviceSocketMap.size}, Redis: ${await RedisService.getConnectionCount()}`);

            // Acknowledge registration
            socket.emit('REGISTRATION_ACK', {
                success: true,
                deviceId,
                socketId: socket.id,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('❌ Error handling device registration:', error);
            socket.emit('REGISTRATION_ACK', {
                success: false,
                error: 'Registration failed'
            });
        }
    }

    // Handle heartbeat from device
    private async handleHeartbeat(socket: Socket, data: HeartbeatData) {
        try {
            const { deviceId, timestamp, status } = data;

            // Verify device is registered
            if (socket.data?.deviceId !== deviceId) {
                console.warn(`💔 Heartbeat from unregistered device: ${deviceId.slice(-8)}`);
                return;
            }

            // Update last seen timestamp
            socket.data.lastHeartbeat = new Date();
            socket.data.status = status || 'active';

            // ✅ Update heartbeat in Redis
            await RedisService.updateHeartbeat(deviceId);

            // Acknowledge heartbeat
            socket.emit('HEARTBEAT_ACK', {
                success: true,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('❌ Error handling heartbeat:', error);
        }
    }

    // Handle settings changes from device
    private handleSettingsChanged(socket: Socket, data: any) {
        try {
            const deviceId = socket.data?.deviceId;
            if (!deviceId) {
                console.warn('Settings change from unregistered device');
                return;
            }

            console.log(`Settings changed for device ${deviceId}:`, data);

            // Optional: Store settings in database
            // await this.updateDeviceSettings(deviceId, data);

        } catch (error) {
            console.error('Error handling settings change:', error);
        }
    }

    // Handle status updates from device
    private handleStatusUpdate(socket: Socket, data: any) {
        try {
            const deviceId = socket.data?.deviceId;
            if (!deviceId) {
                console.warn('Status update from unregistered device');
                return;
            }

            console.log(`Status update from device ${deviceId}:`, data);

            // Optional: Store status in database
            // await this.updateDeviceStatus(deviceId, data);

        } catch (error) {
            console.error('Error handling status update:', error);
        }
    }

    // Handle error reports from device
    private handleErrorReport(socket: Socket, data: any) {
        try {
            const deviceId = socket.data?.deviceId;
            if (!deviceId) {
                console.warn('Error report from unregistered device');
                return;
            }

            console.error(`Error reported by device ${deviceId}:`, data);

            // Optional: Store error in database for monitoring
            // await this.logDeviceError(deviceId, data);

        } catch (error) {
            console.error('Error handling error report:', error);
        }
    }

    // Handle socket disconnection
    private async handleDisconnect(socket: Socket, reason: string) {
        try {
            const deviceId = socket.data?.deviceId;

            if (deviceId) {
                // ✅ Remove from BOTH memory AND Redis
                deviceSocketMap.delete(deviceId);
                await RedisService.removeDevice(deviceId);

                console.log(`🔌 Device disconnected: ${deviceId.slice(-8)} (${reason})`);
                console.log(`📊 Active devices - Memory: ${deviceSocketMap.size}, Redis: ${await RedisService.getConnectionCount()}`);
            } else {
                console.log(`🔌 Unregistered socket disconnected: ${socket.id} (${reason})`);
            }

        } catch (error) {
            console.error('❌ Error handling disconnect:', error);
        }
    }


    // Utility: Send message to specific device
    async sendToDevice(deviceId: string, event: string, data: any): Promise<boolean> {
        try {
            // Check memory first
            let socketId = deviceSocketMap.get(deviceId);

            if (!socketId) {
                // ✅ Fallback to Redis
                socketId = await RedisService.getSocketByDevice(deviceId);
                if (socketId) {
                    // Update memory cache
                    deviceSocketMap.set(deviceId, socketId);
                    console.log(`📦 Retrieved socket from Redis: ${deviceId.slice(-8)} -> ${socketId}`);
                }
            }

            if (socketId) {
                // Verify socket is still connected
                const socket = this.io.sockets.sockets.get(socketId);
                if (socket && socket.connected) {
                    this.io.to(socketId).emit(event, data);
                    console.log(`✅ Event '${event}' sent to device: ${deviceId.slice(-8)}`);
                    return true;
                } else {
                    // Clean up stale data
                    deviceSocketMap.delete(deviceId);
                    await RedisService.removeDevice(deviceId);
                    console.log(`🧹 Cleaned up stale socket: ${deviceId.slice(-8)}`);
                }
            }

            return false;
        } catch (error) {
            console.error(`❌ Error sending to device ${deviceId.slice(-8)}:`, error);
            return false;
        }
    }

    // Utility: Send message to all connected devices
    broadcastToAllDevices(event: string, data: any): void {
        this.io.emit(event, data);
    }

    // Utility: Get connected device count
    async getConnectedDeviceCount(): Promise<number> {
        try {
            return await RedisService.getConnectionCount();
        } catch (error) {
            console.error('Error getting device count:', error);
            return deviceSocketMap.size; // Fallback to memory
        }
    }

    // Utility: Get list of connected devices
    getConnectedDevices(): Array<{ deviceId: string; socketId: string; data: any }> {
        const devices: Array<{ deviceId: string; socketId: string; data: any }> = [];

        deviceSocketMap.forEach((socketId, deviceId) => {
            const socket = this.io.sockets.sockets.get(socketId);
            if (socket) {
                devices.push({
                    deviceId,
                    socketId,
                    data: socket.data
                });
            }
        });

        return devices;
    }

    // Utility: Check if device is connected
    async isDeviceConnected(deviceId: string): Promise<boolean> {
        try {
            const socketId = await RedisService.getSocketByDevice(deviceId);
            if (socketId) {
                const socket = this.io.sockets.sockets.get(socketId);
                return !!(socket && socket.connected);
            }
            return false;
        } catch (error) {
            console.error('Error checking device connection:', error);
            return deviceSocketMap.has(deviceId); // Fallback to memory
        }
    }
}

// Export singleton instance
export let socketHandlers: SocketHandlers;

export const initializeSocketHandlers = (io: SocketIOServer): SocketHandlers => {
    socketHandlers = new SocketHandlers(io);
    return socketHandlers;
};