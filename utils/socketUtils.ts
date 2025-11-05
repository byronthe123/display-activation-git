// src/utils/socketUtils.ts
import { io } from '../app';
import { deviceSocketMap } from '../controller/activationController';
import RedisService from '../services/RedisService';

console.log(`🔧 [socketUtils] io instance loaded: ${!!io}`);
console.log(`🔧 [socketUtils] io.sockets.sockets available: ${!!io?.sockets?.sockets}`);

export async function getActiveSocket(deviceId: string): Promise<string | null> {
    console.log(`🔍 [getActiveSocket] Starting for device: ${deviceId.slice(-8)}`);
    
    // 1. Check memory first (fastest)
    let socketId = deviceSocketMap.get(deviceId);
    console.log(`📝 [getActiveSocket] Memory map result: ${socketId || 'NOT FOUND'}`);
    
    if (!socketId) {
        console.log(`📦 [getActiveSocket] Checking Redis...`);
        // 2. Check Redis (slower but persistent)
        socketId = await RedisService.getSocketByDevice(deviceId);
        console.log(`📦 [getActiveSocket] Redis result: ${socketId || 'NOT FOUND'}`);
        
        if (socketId) {
            console.log(`🔌 [getActiveSocket] Verifying socket ${socketId}...`);
            // 3. Verify socket is actually connected
            const socket = io.sockets.sockets.get(socketId);
            const socketExists = !!socket;
            const socketConnected = socket?.connected || false;
            console.log(`🔌 [getActiveSocket] Socket ${socketId}: exists=${socketExists}, connected=${socketConnected}`);
            
            if (socket && socket.connected) {
                // Update memory for future fast access
                deviceSocketMap.set(deviceId, socketId);
                console.log(`✅ [getActiveSocket] Socket verified and cached: ${deviceId.slice(-8)} -> ${socketId}`);
                return socketId;
            } else {
                // Socket is stale - clean up
                console.log(`🧹 [getActiveSocket] Cleaning up stale socket: ${deviceId.slice(-8)}`);
                await RedisService.removeDevice(deviceId);
                console.log(`❌ [getActiveSocket] Returning null - socket not connected`);
                return null;
            }
        } else {
            console.log(`❌ [getActiveSocket] Returning null - not found in Redis`);
            return null;
        }
    } else {
        console.log(`🔌 [getActiveSocket] Verifying memory socket ${socketId}...`);
        // 4. Verify memory socket is still connected
        const socket = io.sockets.sockets.get(socketId);
        const socketExists = !!socket;
        const socketConnected = socket?.connected || false;
        console.log(`🔌 [getActiveSocket] Memory socket ${socketId}: exists=${socketExists}, connected=${socketConnected}`);
        
        if (!socket || !socket.connected) {
            // Clean up stale memory entry
            console.log(`🧹 [getActiveSocket] Cleaning up stale memory socket: ${deviceId.slice(-8)}`);
            deviceSocketMap.delete(deviceId);
            await RedisService.removeDevice(deviceId);
            console.log(`❌ [getActiveSocket] Returning null - memory socket not connected`);
            return null;
        }
    }
    
    console.log(`✅ [getActiveSocket] Returning active socket: ${deviceId.slice(-8)} -> ${socketId}`);
    return socketId;
}

export async function sendToDevice(
    deviceId: string, 
    event: string, 
    data: any
): Promise<{ success: boolean; error?: string }> {
    try {
        console.log(`📡 [sendToDevice] Starting - Device: ${deviceId.slice(-8)}, Event: ${event}`);
        
        const socketId = await getActiveSocket(deviceId);
        console.log(`📡 [sendToDevice] getActiveSocket returned: ${socketId || 'NULL'}`);
        
        if (!socketId) {
            console.log(`❌ [sendToDevice] No active socket found`);
            return { 
                success: false, 
                error: 'Device not currently connected' 
            };
        }
        
        console.log(`📡 [sendToDevice] Emitting event '${event}' to socket ${socketId}`);
        io.to(socketId).emit(event, data);
        console.log(`✅ [sendToDevice] Event '${event}' sent to device: ${deviceId.slice(-8)}`);
        
        return { success: true };
    } catch (error) {
        console.error(`❌ [sendToDevice] Error sending to device ${deviceId.slice(-8)}:`, error);
        return { 
            success: false, 
            error: 'Failed to send message to device' 
        };
    }
}

// src/app.ts - Add after creating socket handlers
export async function recoverDeviceConnections() {
    try {
        console.log('🔄 Recovering device connections from Redis...');
        
        const devicesInRedis = await RedisService.getAllConnectedDevices();
        console.log(`📊 Found ${devicesInRedis.length} devices in Redis`);
        
        if (devicesInRedis.length > 0) {
            console.log('🎯 Devices will re-register when they reconnect');
            
            // Optional: Clean up stale Redis entries after 2 minutes
            setTimeout(async () => {
                const currentDevices = Array.from(deviceSocketMap.keys());
                const staleDevices = devicesInRedis.filter(id => !currentDevices.includes(id));
                
                for (const deviceId of staleDevices) {
                    await RedisService.removeDevice(deviceId);
                    console.log(`🧹 Cleaned up stale Redis entry: ${deviceId.slice(-8)}`);
                }
            }, 120000); // 2 minutes
        }
        
    } catch (error) {
        console.error('❌ Error recovering connections:', error);
    }
}
