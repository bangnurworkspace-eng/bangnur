import re

with open('src/components/SyncSheet.tsx', 'r') as f:
    content = f.read()

# Replace syncToSheet logic
new_sync_func = """  const syncToSheet = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      if (!token) throw new Error('Silakan login terlebih dahulu');
      await forceSyncFromSheets();
      setSyncStatus({ success: true, message: 'Berhasil sinkronisasi dengan Google Sheets!' });
    } catch (err: any) {
      console.error(err);
      setSyncStatus({ success: false, message: err.message || 'Terjadi kesalahan saat sinkronisasi' });
    } finally {
      setIsSyncing(false);
    }
  };"""

content = re.sub(r'  const syncToSheet = async \(\) => \{.*?(?=  return \()', new_sync_func + '\n\n', content, flags=re.DOTALL)

with open('src/components/SyncSheet.tsx', 'w') as f:
    f.write(content)
