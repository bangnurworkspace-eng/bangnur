import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

# Make SPREADSHEET_ID dynamic
content = content.replace("const SPREADSHEET_ID = '12_nt5r2c3INC5ylkE3yJJyTfpLReJYRJ5K8BCj0CH7s';", "export const getSpreadsheetId = () => localStorage.getItem('APP_SPREADSHEET_ID') || '12_nt5r2c3INC5ylkE3yJJyTfpLReJYRJ5K8BCj0CH7s';\nexport const setSpreadsheetId = (id: string) => localStorage.setItem('APP_SPREADSHEET_ID', id);")
content = content.replace("SPREADSHEET_ID", "getSpreadsheetId()")
content = content.replace("getSpreadsheetId():batchUpdate", "${getSpreadsheetId()}:batchUpdate")

new_sync_funcs = """export const forceSyncToSheets = async () => {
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

export const forceSyncFromSheets = async () => {
    hasSynced = false;
    syncPromise = null;
    await ensureSynced();
};"""

content = re.sub(
    r"export const forceSyncFromSheets = async \(\) => \{\n    hasSynced = false;\n    syncPromise = null;\n    await ensureSynced\(\);\n\};",
    new_sync_funcs,
    content,
    flags=re.DOTALL
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
