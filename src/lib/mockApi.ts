// Mock API using localStorage

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getStore = (key: string) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const setStore = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
  if (typeof syncToSheets === 'function') syncToSheets(key, data).catch(console.error); // Fire and forget sync
};

// Initialize with some data if empty
if (!localStorage.getItem('categories')) {
  setStore('categories', [
    { id: 1, name: 'Barang Medis' },
    { id: 2, name: 'Barang Reagen' },
    { id: 3, name: 'ATK' }
  ]);
}
if (!localStorage.getItem('items')) setStore('items', []);
if (!localStorage.getItem('inbound')) setStore('inbound', []);
if (!localStorage.getItem('outbound')) setStore('outbound', []);
if (!localStorage.getItem('borrowings')) setStore('borrowings', []);
if (!localStorage.getItem('facilities')) setStore('facilities', []);
if (!localStorage.getItem('facility_history')) setStore('facility_history', []);


let _originalFetch: typeof fetch;

// --- Google Sheets Sync Logic ---
export const getSpreadsheetId = () => localStorage.getItem('APP_SPREADSHEET_ID') || '12_nt5r2c3INC5ylkE3yJJyTfpLReJYRJ5K8BCj0CH7s';
export const setSpreadsheetId = (id: string) => localStorage.setItem('APP_SPREADSHEET_ID', id);
let hasSynced = false;
let syncPromise: Promise<void> | null = null;

export const forceSyncToSheets = async () => {
    const { getAccessToken } = await import('./firebase');
    const token = await getAccessToken();
    if (!token) throw new Error('Not logged in');
    
    // Check if sheet exists, if not create one
    let sid = getSpreadsheetId();
    let res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sid}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) {
        // Create new
        const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ properties: { title: 'Labkesmas App Data Backup' } })
        });
        if (!createRes.ok) throw new Error('Failed to create spreadsheet');
        const newData = await createRes.json();
        sid = newData.spreadsheetId;
        setSpreadsheetId(sid);
        
        // Let it run ensureSynced to create sheets
    }
    
    // First, ensure all sheets exist
    await ensureSynced();
    
    // Push all collections
    const collections = ['categories', 'items', 'inbound', 'outbound', 'borrowings', 'facilities'];
    for (const key of collections) {
        const data = getStore(key);
        if (data && data.length > 0) {
            await syncToSheets(key, data);
        }
    }
};

export const resetDatabase = () => {
    localStorage.clear();
    setStore('categories', [
      { id: 1, name: 'Barang Medis' },
      { id: 2, name: 'Barang Reagen' },
      { id: 3, name: 'ATK' }
    ]);
    setStore('items', []);
    setStore('inbound', []);
    setStore('outbound', []);
    setStore('borrowings', []);
    setStore('facilities', []);
    setStore('facility_history', []);
    hasSynced = false;
    syncPromise = null;
    return true;
};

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
            if (!token) {
                hasSynced = true; // Mark as synced so we don't block
                return;
            }

            

            // Ensure sheets exist
            const spreadsheetInfoRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSpreadsheetId()}`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (spreadsheetInfoRes.ok) {
                const spreadsheetInfo = await spreadsheetInfoRes.json();
                const existingSheets = spreadsheetInfo.sheets.map((s: any) => s.properties.title);
                const requiredSheets = ['data_master', 'barang_masuk', 'barang_keluar', 'peminjaman', 'sarpras_kantor', 'reagen', 'kategori', 'laporan'];
                const missingSheets = requiredSheets.filter(s => !existingSheets.includes(s));
                
                if (missingSheets.length > 0) {
                  const batchUpdateBody = {
                    requests: missingSheets.map(title => ({
                      addSheet: { properties: { title } }
                    }))
                  };
                  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSpreadsheetId()}:batchUpdate`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify(batchUpdateBody)
                  });
                }
            }
            
            const fetchSheet = async (sheet: string) => {

                const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSpreadsheetId()}/values/${sheet}!A1:Z`, {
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
        quantity: t.quantity, person: t.supplier, room: '', notes: t.notes, created_at: t.createdAt, fundingSource: t.fundingSource || "-"
      });
    });
    
    outbound.forEach((t: any) => {
      const item = items.find((i: any) => i.id === t.itemId);
      audit.push({
        txNumber: t.txNumber, date: t.date, type: 'Barang Keluar', itemName: item?.name || t.itemId,
        quantity: t.quantity, person: t.takerName, room: t.room, notes: t.notes, created_at: t.createdAt, fundingSource: t.fundingSource || "-"
      });
    });
    
    borrowings.forEach((t: any) => {
      const item = items.find((i: any) => i.id === t.itemId);
      audit.push({
        txNumber: t.txNumber, date: t.date, type: 'Peminjaman', itemName: item?.name || t.itemId,
        quantity: t.quantity, person: t.borrowerName, room: t.room, notes: t.notes, created_at: t.createdAt, fundingSource: t.fundingSource || "-"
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
    
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSpreadsheetId()}/values/${sheetName}:clear`, {
       method: 'POST',
       headers: { 'Authorization': `Bearer ${token}` }
    });
    
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSpreadsheetId()}/values/${sheetName}!A1?valueInputOption=USER_ENTERED`, {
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

async function syncToSheets(key: string, data: any[]) {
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
          
          await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSpreadsheetId()}/values/${sheetName}:clear`, {
             method: 'POST',
             headers: { 'Authorization': `Bearer ${token}` }
          });
          
          await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${getSpreadsheetId()}/values/${sheetName}!A1?valueInputOption=USER_ENTERED`, {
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


export function setupMockApi() {
  if (_originalFetch) return; // Already setup
  _originalFetch = window.fetch;
  
  const originalFetch = window.fetch.bind(window);
  
  const mockFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    await ensureSynced();

    const urlStr = typeof input === 'string' ? input : (input instanceof Request ? input.url : input.toString());
    
    // Check if it's an API request
    if (!urlStr.includes('/api/')) {
      return originalFetch(input, init);
    }
    
    // Extract just the pathname for routing
    let url = urlStr;
    try {
      url = new URL(urlStr, window.location.origin).pathname;
    } catch(e) {
      if (urlStr.startsWith('http')) {
         url = new URL(urlStr).pathname;
      }
    }
    
    console.log("MockFetch received:", url, init?.method, init?.body);
    
    const method = init?.method || 'GET';
    const body = init?.body ? JSON.parse(init.body as string) : {};
    
    // Helper to return response
    const jsonResponse = (data: any, status = 200) => {
      return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' }
      });
    };
    
    // Simulate network delay
    await delay(100);
    
    try {
      // --- Dashboard ---
      if (url.startsWith('/api/dashboard')) {
        let period = 'month';
        try {
          const urlObj = new URL(urlStr, window.location.origin);
          period = urlObj.searchParams.get('period') || 'month';
        } catch(e) {}
        
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString();
        
        const filterByPeriod = (itemDate) => {
           if (!itemDate) return true;
           if (period === 'today') return itemDate >= startOfToday;
           if (period === 'month') return itemDate >= startOfMonth;
           if (period === 'year') return itemDate >= startOfYear;
           return true;
        };

        const items = getStore('items');
        const allInbound = getStore('inbound');
        const allOutbound = getStore('outbound');
        const allBorrowings = getStore('borrowings');
        
        const inbound = allInbound.filter((tx: any) => filterByPeriod(tx.date || tx.createdAt));
        const outbound = allOutbound.filter((tx: any) => filterByPeriod(tx.date || tx.createdAt));
        const borrowings = allBorrowings.filter((tx: any) => filterByPeriod(tx.borrowDate || tx.createdAt));
        
        let totalItems = items.length;
        let totalStock = items.reduce((acc: number, item: any) => acc + item.stock, 0);
        let lowStockItems = items.filter((item: any) => item.stock <= item.minStock).length;
           
        const in_count = inbound.length;
        const out_count = outbound.length;
           
        return jsonResponse({
          totalItems,
          totalStock,
          lowStockItems,
          lowStockCount: items.filter((i: any) => i.stock > 0 && i.stock <= i.minStock).length,
          outOfStock: items.filter((i: any) => i.stock === 0).length,
          totalInbound: in_count,
          totalOutbound: out_count,
          topOutbound: (() => {
            const outQtyByItem: Record<string, number> = {};
            outbound.forEach((tx: any) => {
              if (tx.itemId) {
                outQtyByItem[tx.itemId] = (outQtyByItem[tx.itemId] || 0) + (tx.quantity || 0);
              }
            });
            const top = Object.keys(outQtyByItem).map(itemId => {
              const item = items.find((i: any) => String(i.id) === String(itemId));
              return { name: item ? item.name : 'Unknown', totalQty: outQtyByItem[itemId] };
            }).sort((a: any, b: any) => b.totalQty - a.totalQty).slice(0, 10);
            return top;
          })(),
          inboundChart: [],
          outboundChart: [],
          categoryChart: (() => {
            const categories = getStore('categories');
            const stockByCat: Record<string, number> = {};
            items.forEach((item: any) => {
              if (item.categoryId) {
                stockByCat[item.categoryId] = (stockByCat[item.categoryId] || 0) + (item.stock || 0);
              }
            });
            return Object.keys(stockByCat).map(catId => {
              const cat = categories.find((c: any) => String(c.id) === String(catId));
              return { name: cat ? cat.name : 'Unknown', totalStock: stockByCat[catId] };
            }).sort((a: any, b: any) => b.totalStock - a.totalStock);
          })(),
          periodStats: {
            inboundQty: inbound.reduce((acc: any, curr: any) => acc + (curr.quantity || 0), 0),
            outboundQty: outbound.reduce((acc: any, curr: any) => acc + (curr.quantity || 0), 0),
            borrowQty: borrowings.reduce((acc: any, curr: any) => acc + (curr.status === 'Dipinjam' ? (curr.quantity || 0) : 0), 0),
            returnQty: borrowings.reduce((acc: any, curr: any) => acc + (curr.status === 'Dikembalikan' ? (curr.quantity || 0) : 0), 0)
          }
        });
      }
      
      // --- Categories ---
      if (url === '/api/categories') {
        if (method === 'GET') return jsonResponse(getStore('categories'));
        if (method === 'POST') {
          const cats = getStore('categories');
          const newCat = { id: Date.now(), name: body.name };
          cats.push(newCat);
          setStore('categories', cats);
          return jsonResponse(newCat);
        }
      }
      
      const catMatch = url.match(/^\/api\/categories\/(\d+)$/);
      if (catMatch) {
        const id = parseInt(catMatch[1]);
        const cats = getStore('categories');
        const idx = cats.findIndex((c: any) => c.id == id || Number(c.id) === id);
        if (idx !== -1) {
          if (method === 'PUT') {
            cats[idx] = { ...cats[idx], ...body };
            setStore('categories', cats);
            return jsonResponse(cats[idx]);
          }
          if (method === 'DELETE') {
            const deleted = cats.splice(idx, 1);
            setStore('categories', cats);
            return jsonResponse(deleted[0]);
          }
        }
      }
      
      // --- Items ---
      if (url === '/api/items') {
        if (method === 'GET') {
          const items = getStore('items');
          const cats = getStore('categories');
          const enriched = items.map((i: any) => ({
            ...i,
            categoryName: cats.find((c: any) => c.id == i.categoryId || Number(c.id) === Number(i.categoryId))?.name || 'Unknown'
          }));
          return jsonResponse(enriched.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
        }
        if (method === 'POST') {
          const items = getStore('items');
          const count = items.length;
          const code = "ITM-" + String(count + 1).padStart(5, '0');
          const newItem = {
            id: Date.now(),
            code,
            ...body,
            stock: parseInt(body.stock || '0'),
            minStock: parseInt(body.minStock || '0'),
            createdAt: new Date().toISOString()
          };
          items.push(newItem);
          setStore('items', items);
          return jsonResponse(newItem);
        }
      }
      
      if (url.match(/^\/api\/items\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        const items = getStore('items');
        const idx = items.findIndex((i: any) => i.id == id || Number(i.id) === id);
        
        if (method === 'PUT') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          items[idx] = { ...items[idx], ...body, stock: parseInt(body.stock), minStock: parseInt(body.minStock) };
          setStore('items', items);
          return jsonResponse(items[idx]);
        }
        if (method === 'DELETE') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          const deleted = items.splice(idx, 1);
          setStore('items', items);
          return jsonResponse(deleted[0]);
        }
      }
      
      // --- Inbound ---
      if (url === '/api/inbound') {
        if (method === 'GET') {
          const tx = getStore('inbound');
          const items = getStore('items');
          const cats = getStore('categories');
          const enriched = tx.map((t: any) => {
            const item = items.find((i: any) => i.id === t.itemId);
            return {
              ...t,
              itemName: item?.name,
              categoryName: cats.find((c: any) => c.id === item?.categoryId)?.name
            };
          });
          return jsonResponse(enriched.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        }
        if (method === 'POST') {
          const tx = getStore('inbound');
          const items = getStore('items');
          
          const parsedQty = parseInt(body.quantity);
          const txNumber = "IN-" + String(tx.length + 1).padStart(5, '0');
          
          const newTx = {
            id: Date.now(),
            txNumber,
            ...body,
            itemId: parseInt(body.itemId),
            quantity: parsedQty,
            createdAt: new Date().toISOString()
          };
          
          // Update stock
          const itemIdx = items.findIndex((i: any) => i.id === newTx.itemId);
          if (itemIdx !== -1) {
            items[itemIdx].stock += parsedQty;
            setStore('items', items);
          }
          
          tx.push(newTx);
          setStore('inbound', tx);
          return jsonResponse(newTx);
        }
      }
      
      if (url.startsWith('/api/inbound/')) {
        const id = parseInt(url.split('/').pop() || '');
        const tx = getStore('inbound');
        const items = getStore('items');
        const idx = tx.findIndex((t: any) => t.id == id);
        
        if (method === 'PUT') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          
          const oldTx = tx[idx];
          const newQty = parseInt(body.quantity);
          const oldQty = oldTx.quantity;
          
          const itemIdx = items.findIndex((i: any) => i.id === (body.itemId ? parseInt(body.itemId) : oldTx.itemId));
          if (itemIdx !== -1) {
            // Revert old quantity
            const oldItemIdx = items.findIndex((i: any) => i.id == oldTx.itemId);
            if (oldItemIdx !== -1) {
              items[oldItemIdx].stock -= oldQty;
            }
            
            // Add new quantity
            items[itemIdx].stock += newQty;
            setStore('items', items);
          }
          
          tx[idx] = { ...oldTx, ...body, itemId: body.itemId ? parseInt(body.itemId) : oldTx.itemId, quantity: newQty };
          if (body.unitPrice) {
            tx[idx].totalPrice = newQty * parseFloat(body.unitPrice);
          } else {
            tx[idx].totalPrice = undefined;
          }
          
          setStore('inbound', tx);
          return jsonResponse(tx[idx]);
        }
        
        if (method === 'DELETE') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          const oldTx = tx[idx];
          if (oldTx.status === 'Dipinjam') {
            const itemIdx = items.findIndex((i: any) => i.id == oldTx.itemId);
            if (itemIdx !== -1) {
              items[itemIdx].stock += Number(oldTx.quantity);
              setStore('items', items);
            }
          }
          tx.splice(idx, 1);
          setStore('borrowings', tx);
          return jsonResponse({success: true});
        }
      }
      
      // --- Outbound ---
      if (url === '/api/outbound') {
        if (method === 'GET') {
          const tx = getStore('outbound');
          const items = getStore('items');
          const cats = getStore('categories');
          const enriched = tx.map((t: any) => {
            const item = items.find((i: any) => i.id === t.itemId);
            return {
              ...t,
              itemName: item?.name,
              categoryName: cats.find((c: any) => c.id === item?.categoryId)?.name
            };
          });
          return jsonResponse(enriched.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        }
        if (method === 'POST') {
          const tx = getStore('outbound');
          const items = getStore('items');
          
          const parsedQty = parseInt(body.quantity);
          const itemId = parseInt(body.itemId);
          
          const itemIdx = items.findIndex((i: any) => i.id === itemId);
          if (itemIdx === -1 || items[itemIdx].stock < parsedQty) {
            return jsonResponse({error: 'Stok tidak mencukupi.'}, 400);
          }
          
          const txNumber = "OUT-" + String(tx.length + 1).padStart(5, '0');
          const newTx = {
            id: Date.now(),
            txNumber,
            ...body,
            itemId,
            quantity: parsedQty,
            createdAt: new Date().toISOString()
          };
          
          items[itemIdx].stock -= parsedQty;
          setStore('items', items);
          
          tx.push(newTx);
          setStore('outbound', tx);
          return jsonResponse(newTx);
        }
      }
      
      if (url.startsWith('/api/outbound/')) {
        const id = parseInt(url.split('/').pop() || '');
        const tx = getStore('outbound');
        const items = getStore('items');
        const idx = tx.findIndex((t: any) => t.id == id);
        
        if (method === 'PUT') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          
          const oldTx = tx[idx];
          const newQty = parseInt(body.quantity);
          const oldQty = oldTx.quantity;
          
          const itemIdx = items.findIndex((i: any) => i.id === (body.itemId ? parseInt(body.itemId) : oldTx.itemId));
          if (itemIdx !== -1) {
            // Check stock if item is same or changed
            const oldItemIdx = items.findIndex((i: any) => i.id == oldTx.itemId);
            
            // Temporary revert stock to check available
            if (oldItemIdx !== -1) items[oldItemIdx].stock += oldQty;
            
            if (items[itemIdx].stock < newQty) {
              // revert back since failed
              if (oldItemIdx !== -1) items[oldItemIdx].stock -= oldQty;
              return jsonResponse({error: 'Stok tidak mencukupi.'}, 400);
            }
            
            // Proceed with update
            items[itemIdx].stock -= newQty;
            setStore('items', items);
          }
          
          tx[idx] = { ...oldTx, ...body, itemId: body.itemId ? parseInt(body.itemId) : oldTx.itemId, quantity: newQty };
          if (body.unitPrice) {
            tx[idx].totalPrice = newQty * parseFloat(body.unitPrice);
          } else {
            tx[idx].totalPrice = undefined;
          }
          
          setStore('outbound', tx);
          return jsonResponse(tx[idx]);
        }
        
        if (method === 'DELETE') {
          if (idx !== -1) {
            const oldTx = tx[idx];
            const itemIdx = items.findIndex((i: any) => i.id == oldTx.itemId);
            if (itemIdx !== -1) {
              items[itemIdx].stock += Number(oldTx.quantity);
              setStore('items', items);
            }
            tx.splice(idx, 1);
            setStore('outbound', tx);
          }
          return jsonResponse({success: true});
        }
      }
      
      // --- Borrowings ---
      if (url === '/api/borrowings') {
        if (method === 'GET') {
          const tx = getStore('borrowings');
          const items = getStore('items');
          const enriched = tx.map((t: any) => {
            const item = items.find((i: any) => i.id === t.itemId);
            return {
              ...t,
              itemName: item?.name,
              itemCode: item?.code
            };
          });
          return jsonResponse(enriched.sort((a: any, b: any) => new Date(b.borrowDate).getTime() - new Date(a.borrowDate).getTime()));
        }
        if (method === 'POST') {
          const tx = getStore('borrowings');
          const items = getStore('items');
          
          const parsedQty = parseInt(body.quantity);
          const itemId = parseInt(body.itemId);
          
          const itemIdx = items.findIndex((i: any) => i.id === itemId);
          if (itemIdx === -1 || items[itemIdx].stock < parsedQty) {
            return jsonResponse({error: 'Stok tidak mencukupi.'}, 400);
          }
          
          const txNumber = "BRW-" + String(tx.length + 1).padStart(5, '0');
          const newTx = {
            id: Date.now(),
            txNumber,
            ...body,
            itemId,
            quantity: parsedQty,
            status: 'Dipinjam'
          };
          
          items[itemIdx].stock -= parsedQty;
          setStore('items', items);
          
          tx.push(newTx);
          setStore('borrowings', tx);
          return jsonResponse(newTx);
        }
      }
      
      if (url.match(/^\/api\/borrowings\/\d+\/return$/)) {
        if (method === 'POST') {
          const id = parseInt(url.split('/')[3]);
          const tx = getStore('borrowings');
          const items = getStore('items');
          
          const idx = tx.findIndex((t: any) => t.id == id);
          if (idx === -1 || tx[idx].status === 'Dikembalikan') {
            return jsonResponse({error: 'Invalid'}, 400);
          }
          
          tx[idx].status = 'Dikembalikan';
          tx[idx].returnDate = body.returnDate || new Date().toISOString().split("T")[0];
          
          const itemIdx = items.findIndex((i: any) => i.id === tx[idx].itemId);
          if (itemIdx !== -1) {
            items[itemIdx].stock += tx[idx].quantity;
            setStore('items', items);
          }
          
          setStore('borrowings', tx);
          return jsonResponse(tx[idx]);
        }
      }

      if (url.match(/^\/api\/borrowings\/\d+$/)) {
        const id = parseInt(url.split('/').pop() || '');
        const tx = getStore('borrowings');
        const items = getStore('items');
        const idx = tx.findIndex((t: any) => t.id == id);
        
        if (method === 'PUT') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          
          const oldTx = tx[idx];
          if (oldTx.status === 'Dikembalikan') {
             return jsonResponse({error: 'Cannot edit returned borrowing'}, 400);
          }
          const itemIdx = items.findIndex((i: any) => i.id == oldTx.itemId);
          const newItemIdx = items.findIndex((i: any) => i.id == parseInt(body.itemId));
          const oldQty = oldTx.quantity;
          const newQty = parseInt(body.quantity);

          if (itemIdx === -1 || newItemIdx === -1) return jsonResponse({error: 'Item not found'}, 404);

          // Return old stock
          items[itemIdx].stock += oldQty;
          
          // Deduct new stock
          if (items[newItemIdx].stock < newQty) {
            return jsonResponse({error: 'Stok tidak mencukupi.'}, 400);
          }
          items[newItemIdx].stock -= newQty;

          tx[idx] = { ...tx[idx], ...body, itemId: parseInt(body.itemId), quantity: newQty };
          setStore('items', items);
          setStore('borrowings', tx);
          return jsonResponse(tx[idx]);
        }
        
        if (method === 'DELETE') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          const oldTx = tx[idx];
          if (oldTx.status === 'Dipinjam') {
            const itemIdx = items.findIndex((i: any) => i.id == oldTx.itemId);
            if (itemIdx !== -1) {
              items[itemIdx].stock += Number(oldTx.quantity);
              setStore('items', items);
            }
          }
          tx.splice(idx, 1);
          setStore('borrowings', tx);
          return jsonResponse({success: true});
        }
      }
      
      // --- Facilities ---
      if (url === '/api/facilities') {
        if (method === 'GET') {
          return jsonResponse(getStore('facilities'));
        }
        if (method === 'POST') {
          const facilities = getStore('facilities');
          const history = getStore('facility_history');
          
          const code = "FCL-" + String(facilities.length + 1).padStart(5, '0');
          const newFac = {
            id: Date.now(),
            code,
            ...body,
            price: parseFloat(body.price || 0),
            createdAt: new Date().toISOString()
          };
          
          facilities.push(newFac);
          setStore('facilities', facilities);
          
          history.push({
            id: Date.now(),
            facilityId: newFac.id,
            date: new Date().toISOString().split('T')[0],
            toRoom: body.currentRoom,
            pic: body.pic,
            conditionAtTime: body.condition,
            notes: 'Pendaftaran awal sarpras'
          });
          setStore('facility_history', history);
          
          return jsonResponse(newFac);
        }
      }
      
      if (url.match(/^\/api\/facilities\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        const facilities = getStore('facilities');
        const idx = facilities.findIndex((f: any) => f.id == id || Number(f.id) === id);
        
        if (method === 'PUT') {
          if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
          facilities[idx] = { ...facilities[idx], ...body, price: parseFloat(body.price || 0) };
          setStore('facilities', facilities);
          return jsonResponse(facilities[idx]);
        }
        if (method === 'DELETE') {
          if (idx !== -1) {
            facilities.splice(idx, 1);
            setStore('facilities', facilities);
            
            const history = getStore('facility_history').filter((h: any) => h.facilityId != id && Number(h.facilityId) !== id);
            setStore('facility_history', history);
          }
          return jsonResponse({success: true});
        }
      }
      
      if (url.match(/^\/api\/facilities\/\d+\/history$/)) {
        const id = parseInt(url.split('/')[3]);
        const history = getStore('facility_history').filter((h: any) => h.facilityId == id || Number(h.facilityId) === id);
        return jsonResponse(history);
      }
      
      if (url.match(/^\/api\/facilities\/\d+\/move$/)) {
        const id = parseInt(url.split('/')[3]);
        const facilities = getStore('facilities');
        const history = getStore('facility_history');
        
        const idx = facilities.findIndex((f: any) => f.id == id || Number(f.id) === id);
        if (idx === -1) return jsonResponse({error: 'Not found'}, 404);
        
        const fromRoom = facilities[idx].currentRoom;
        facilities[idx].currentRoom = body.toRoom;
        facilities[idx].condition = body.conditionAtTime;
        facilities[idx].pic = body.pic;
        
        const newHist = {
          id: Date.now(),
          facilityId: id,
          date: body.date,
          fromRoom,
          toRoom: body.toRoom,
          pic: body.pic,
          conditionAtTime: body.conditionAtTime,
          notes: body.notes
        };
        
        history.push(newHist);
        setStore('facilities', facilities);
        setStore('facility_history', history);
        
        return jsonResponse(newHist);
      }
      
      // --- Reports ---
      if (url === '/api/reports/audit') {
        const inbound = getStore('inbound');
        const outbound = getStore('outbound');
        const borrowings = getStore('borrowings');
        const items = getStore('items');
        
        let audit: any[] = [];
        
        inbound.forEach((t: any) => {
          const item = items.find((i: any) => i.id === t.itemId);
          audit.push({
            txNumber: t.txNumber, date: t.date, type: 'Barang Masuk', itemName: item?.name,
            quantity: t.quantity, person: t.supplier, room: '', notes: t.notes, created_at: t.createdAt, fundingSource: t.fundingSource || "-"
          });
        });
        
        outbound.forEach((t: any) => {
          const item = items.find((i: any) => i.id === t.itemId);
          audit.push({
            txNumber: t.txNumber, date: t.date, type: 'Barang Keluar', itemName: item?.name,
            quantity: t.quantity, person: t.takerName, room: t.room, notes: t.notes, created_at: t.createdAt, fundingSource: t.fundingSource || "-"
          });
        });
        
        borrowings.forEach((t: any) => {
          const item = items.find((i: any) => i.id === t.itemId);
          audit.push({
            txNumber: t.txNumber, date: t.borrowDate, type: 'Peminjaman', itemName: item?.name,
            quantity: t.quantity, person: t.borrowerName, room: t.room, notes: t.notes, created_at: t.borrowDate, fundingSource: "-"
          });
        });
        
        audit.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return jsonResponse(audit);
      }
      
      // --- Reagents ---
      if (url === '/api/reagents/dashboard') {
        const items = getStore('items');
        const cats = getStore('categories');
        
        const allItems = items.map((i: any) => ({
          ...i,
          categoryName: cats.find((c: any) => c.id === i.categoryId)?.name || ''
        })).filter((i: any) => i.categoryName === 'Barang Reagen' || i.categoryName.includes('Reagen'));
        
        let totalJenis = allItems.length;
        let tersedia = 0;
        let menipis = 0;
        let habis = 0;
        
        for (const item of allItems) {
          if (item.stock == 0) habis++;
          else if (item.stock <= item.minStock) menipis++;
          else tersedia++;
        }
        
        return jsonResponse({
          totalJenis,
          tersedia,
          menipis,
          habis,
          chartData: [
            { name: 'Tersedia', value: tersedia, fill: '#10b981' },
            { name: 'Menipis', value: menipis, fill: '#f59e0b' },
            { name: 'Habis', value: habis, fill: '#ef4444' }
          ]
        });
      }

      // Default 404 for unmatched /api routes
      return jsonResponse({error: 'Not found in mock API'}, 404);
      
    
    } catch (e: any) {
      return new Response(JSON.stringify({error: e.message}), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  };
  
  try {
    window.fetch = mockFetch;
  } catch (e) {
    // If window.fetch only has a getter (like in some iframe environments)
    Object.defineProperty(window, 'fetch', {
      configurable: true,
      enumerable: true,
      get() {
        return mockFetch;
      }
    });
  }
}
