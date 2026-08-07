import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

new_reset = """export const resetDatabase = () => {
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
"""

# add it near forceSyncFromSheets
content = content.replace("export const forceSyncFromSheets = async () => {", new_reset + "\nexport const forceSyncFromSheets = async () => {")

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)

with open('src/components/SyncSheet.tsx', 'r') as f:
    content2 = f.read()

content2 = content2.replace("import { forceSyncFromSheets, forceSyncToSheets, getSpreadsheetId } from '../lib/mockApi';", "import { forceSyncFromSheets, forceSyncToSheets, getSpreadsheetId, resetDatabase } from '../lib/mockApi';")

new_button = """                <button 
                  onClick={syncToSheet} 
                  disabled={isSyncing}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                  {isSyncing ? 'Menyinkronkan Data...' : 'Mulai Sinkronisasi Data ke Google Sheets'}
                </button>
                <button 
                  onClick={() => {
                    if (window.confirm('Yakin ingin mereset/mengosongkan seluruh data aplikasi? Aksi ini tidak dapat dibatalkan.')) {
                      resetDatabase();
                      window.location.reload();
                    }
                  }}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors mt-3"
                >
                  <AlertCircle size={16} />
                  Reset Seluruh Data
                </button>"""

content2 = content2.replace("""                <button 
                  onClick={syncToSheet} 
                  disabled={isSyncing}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                  {isSyncing ? 'Menyinkronkan Data...' : 'Mulai Sinkronisasi Data ke Google Sheets'}
                </button>""", new_button)

with open('src/components/SyncSheet.tsx', 'w') as f:
    f.write(content2)
