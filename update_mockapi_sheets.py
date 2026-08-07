import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

# 1. We will add the sync logic at the top, just below `let _originalFetch: typeof fetch;`

sync_logic = """
let _originalFetch: typeof fetch;

// --- Google Sheets Sync Logic ---
const SPREADSHEET_ID = '12_nt5r2c3INC5ylkE3yJJyTfpLReJYRJ5K8BCj0CH7s';
let hasSynced = false;
let syncPromise: Promise<void> | null = null;

export const forceSyncFromSheets = async () => {
    hasSynced = false;
    syncPromise = null;
    await ensureSynced();
};

const ensureSynced = async () => {
    if (hasSynced) return;
    if (syncPromise) return syncPromise;
    
    syncPromise = (async () => {
        try {
            const { getAccessToken } = await import('./firebase');
            // Give auth a moment to initialize if loading on boot
            await new Promise(r => setTimeout(r, 1000));
            const token = await getAccessToken();
            if (!token) return; // Can't sync
            
            const fetchSheet = async (sheet: string) => {
                const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${sheet}!A1:Z`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!res.ok) return [];
                const data = await res.json();
                const rows = data.values || [];
                if (rows.length <= 1) return [];
                const headers = rows[0];
                return rows.slice(1).map((row: any[]) => {
                    const obj: any = {};
                    headers.forEach((h: string, i: number) => {
                        let val = row[i] || '';
                        if (val === 'true') val = true;
                        else if (val === 'false') val = false;
                        else if (!isNaN(Number(val)) && val !== '') val = Number(val);
                        obj[h] = val;
                    });
                    return obj;
                });
            };
            
            const dataMaster = await fetchSheet('data_master');
            const reagen = await fetchSheet('reagen');
            const items = [...dataMaster, ...reagen];
            if (items.length > 0) localStorage.setItem('items', JSON.stringify(items));
            
            const kategori = await fetchSheet('kategori');
            if (kategori.length > 0) localStorage.setItem('categories', JSON.stringify(kategori));
            
            const masuk = await fetchSheet('barang_masuk');
            if (masuk.length > 0) localStorage.setItem('inbound', JSON.stringify(masuk));
            
            const keluar = await fetchSheet('barang_keluar');
            if (keluar.length > 0) localStorage.setItem('outbound', JSON.stringify(keluar));
            
            const pinjam = await fetchSheet('peminjaman');
            if (pinjam.length > 0) localStorage.setItem('borrowings', JSON.stringify(pinjam));
            
            const sarpras = await fetchSheet('sarpras_kantor');
            if (sarpras.length > 0) localStorage.setItem('facilities', JSON.stringify(sarpras));
            
            hasSynced = true;
        } catch(e) {
            console.error('Initial sync error', e);
        }
    })();
    return syncPromise;
};

const updateLaporan = async (token: string) => {
    const inbound = getStore('inbound');
    const outbound = getStore('outbound');
    const borrowings = getStore('borrowings');
    const items = getStore('items');
    
    let audit: any[] = [];
    
    inbound.forEach((t: any) => {
      const item = items.find((i: any) => i.id === t.itemId);
      audit.push({
        txNumber: t.txNumber, date: t.date, type: 'Barang Masuk', itemName: item?.name || t.itemId,
        quantity: t.quantity, person: t.supplier, room: '', notes: t.notes, created_at: t.createdAt
      });
    });
    
    outbound.forEach((t: any) => {
      const item = items.find((i: any) => i.id === t.itemId);
      audit.push({
        txNumber: t.txNumber, date: t.date, type: 'Barang Keluar', itemName: item?.name || t.itemId,
        quantity: t.quantity, person: t.takerName, room: t.room, notes: t.notes, created_at: t.createdAt
      });
    });
    
    borrowings.forEach((t: any) => {
      const item = items.find((i: any) => i.id === t.itemId);
      audit.push({
        txNumber: t.txNumber, date: t.date, type: 'Peminjaman', itemName: item?.name || t.itemId,
        quantity: t.quantity, person: t.borrowerName, room: t.room, notes: t.notes, created_at: t.createdAt
      });
    });
    
    audit.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    
    const sheetName = 'laporan';
    if (audit.length === 0) return;
    const headers = Object.keys(audit[0]);
    const values = [headers];
    audit.forEach((item: any) => {
       values.push(headers.map(h => {
         const val = item[h];
         return val !== null && val !== undefined ? String(val) : '';
       }));
    });
    
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${sheetName}:clear`, {
       method: 'POST',
       headers: { 'Authorization': `Bearer ${token}` }
    });
    
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${sheetName}!A1?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        range: `${sheetName}!A1`,
        majorDimension: 'ROWS',
        values
      })
    });
};

const syncToSheets = async (key: string, data: any[]) => {
    try {
      const { getAccessToken } = await import('./firebase');
      const token = await getAccessToken();
      if (!token) return;
      
      const writeSheet = async (sheetName: string, items: any[]) => {
          if (items.length === 0) return;
          const headers = Object.keys(items[0]);
          const values = [headers];
          items.forEach((item: any) => {
             values.push(headers.map(h => {
               const val = item[h];
               return val !== null && val !== undefined ? String(val) : '';
             }));
          });
          
          await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${sheetName}:clear`, {
             method: 'POST',
             headers: { 'Authorization': `Bearer ${token}` }
          });
          
          await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${sheetName}!A1?valueInputOption=USER_ENTERED`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              range: `${sheetName}!A1`,
              majorDimension: 'ROWS',
              values
            })
          });
      };
      
      if (key === 'items') {
          const categories = getStore('categories');
          const getCatName = (id: any) => categories.find((c:any) => c.id == id)?.name || '';
          const reagents = data.filter((i: any) => getCatName(i.categoryId).toLowerCase().includes('reagen'));
          const master = data.filter((i: any) => !getCatName(i.categoryId).toLowerCase().includes('reagen'));
          
          if (reagents.length > 0) await writeSheet('reagen', reagents);
          if (master.length > 0) await writeSheet('data_master', master);
      } else if (key === 'categories') {
          await writeSheet('kategori', data);
      } else if (key === 'inbound') {
          await writeSheet('barang_masuk', data);
          await updateLaporan(token);
      } else if (key === 'outbound') {
          await writeSheet('barang_keluar', data);
          await updateLaporan(token);
      } else if (key === 'borrowings') {
          await writeSheet('peminjaman', data);
          await updateLaporan(token);
      } else if (key === 'facilities') {
          await writeSheet('sarpras_kantor', data);
      }
      
    } catch(e) {
      console.error('Failed to sync to sheets', e);
    }
};
// --- End Google Sheets Sync Logic ---
"""

content = content.replace("let _originalFetch: typeof fetch;", sync_logic)

# 2. Update setStore to call syncToSheets
new_setStore = """const setStore = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
  syncToSheets(key, data).catch(console.error); // Fire and forget sync
};"""
content = re.sub(r'const setStore = \(key: string, data: any\) => \{.*?\};', new_setStore, content, flags=re.DOTALL)

# 3. In mockFetch, we must add `await ensureSynced();` at the very beginning
new_mockFetch = """  const mockFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    await ensureSynced();
"""
content = content.replace("  const mockFetch = async (input: RequestInfo | URL, init?: RequestInit) => {", new_mockFetch)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
