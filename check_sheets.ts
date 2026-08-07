import { getAccessToken } from './src/lib/firebase.js';

// Wait, firebase uses client-side auth. We can't easily run it from node.js without a service account.
