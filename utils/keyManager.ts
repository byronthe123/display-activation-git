import axios, { AxiosInstance } from "axios";

const api: AxiosInstance = axios.create({
    baseURL: process.env.KEY_MANAGER_URL,
    headers: {
        Authorization: `Bearer ${process.env.KEY_MANAGER_SECRET}`
    },
    timeout: 5000 // 5 second timeout
});

// Cache for the token to avoid excessive API calls
let cache = {
    key: null,
    url: null,
    expiresAt: null,
    cacheDurationMs: 5 * 60 * 1000 // 5 minutes cache
};

type Response = Promise<{ key: string, url: string }>;

// Function to fetch token from key-manager
async function fetchTokenFromKeyManager(keyId: string): Response {
    try {
        const response = await api.get(`/keys/${keyId}`);

        if (response.data && response.data.key) {
            // Update cache
            const { key, url } = response.data;
            cache.key = key;
            cache.url = url;
            cache.expiresAt = Date.now() + cache.cacheDurationMs;
            
            console.log(`Token fetched successfully from key-manager for keyId: ${keyId}`);
            return { key, url };
        } else {
            throw new Error('Invalid response format from key-manager');
        }
    } catch (error) {
        console.error('Error fetching token from key-manager:', error.message);
        throw error;
    }
}

// Function to get token with caching
async function getApiKey(keyId: string): Response {
    // Check if we have a valid cached token
    if (cache.key && cache.expiresAt && Date.now() < cache.expiresAt) {
        return cache;
    }

    // Fetch new token
    try {
        return await fetchTokenFromKeyManager(keyId);
    } catch (error) {
        // If fetching fails and we have a cached token (even expired), use it as fallback
        if (cache.key) {
            console.warn('Using expired cached token as fallback');
            return cache;
        }
        throw error;
    }
}

export { getApiKey };