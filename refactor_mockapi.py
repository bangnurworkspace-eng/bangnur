import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

# Make getStore and setStore async calls
content = re.sub(r'getStore\(', r'await getStore(', content)
content = re.sub(r'setStore\(', r'await setStore(', content)

# But we need to define getStore and setStore as async functions at the top!
# Let's write the top part.
top_part = """import { getAccessToken } from './firebase';

const SPREADSHEET_ID = '12_nt5r2c3INC5ylkE3yJJyTfpLReJYRJ5K8BCj0CH7s';

const sheetMap: Record<string, string> = {
  'categories': 'kategori',
  'items': 'data_master',
  'inbound': 'barang_masuk',
  'outbound': 'barang_keluar',
  'borrowings': 'peminjaman',
  'facilities': 'sarpras_kantor',
  'facility_history': 'laporan', // We will map facility history to laporan? Wait, user said data laporan tersimpan di sheet laporan. The SyncSheet mapped reports to laporan. But reports is generated dynamically.
  // We'll keep it in local memory or handle it.
};

let memCache: Record<string, any[]> = {};
let isInitialized = false;

const initCache = async () => {
    // Try to load from local storage first for speed
    const keys = ['categories', 'items', 'inbound', 'outbound', 'borrowings', 'facilities', 'facility_history'];
    keys.forEach(k => {
        const data = localStorage.getItem(k);
        if (data) memCache[k] = JSON.parse(data);
        else memCache[k] = [];
    });
    
    // Now try to fetch from Sheets
    const token = await getAccessToken();
    if (!token) return;
    
    try {
        // Read sheets
        // We will do it lazily or all at once?
        // Let's implement lazy loading in getStore.
    } catch (e) {
        console.error('Error fetching sheets', e);
    }
};

const getStore = async (key: string) => {
    // We will do the actual Google Sheets fetch here
};
"""

# Let's use a simpler approach. 
# We'll rewrite mockApi.ts fully to use a memory cache, and sync to Google Sheets asynchronously in the background when `setStore` is called.
# And on initial load, we fetch everything from Google Sheets if we are authenticated.

