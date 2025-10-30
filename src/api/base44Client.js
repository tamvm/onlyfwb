import { localClient } from './localClient';

const appMode = import.meta.env.VITE_APP_MODE || 'local';

// Always use local client for now
// To re-enable Base44, reinstall @base44/sdk and update this logic
console.log('🏠 Running in LOCAL mode with Supabase backend');
export const base44 = localClient;
