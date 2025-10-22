import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "68f856c3e0bbe2e63f5e58d4", 
  requiresAuth: true // Ensure authentication is required for all operations
});
