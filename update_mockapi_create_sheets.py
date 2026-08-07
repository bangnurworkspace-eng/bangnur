import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

creation_logic = """
            // Ensure sheets exist
            const spreadsheetInfoRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}`, {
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
                  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}:batchUpdate`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify(batchUpdateBody)
                  });
                }
            }
            
            const fetchSheet = async (sheet: string) => {
"""

content = content.replace("            const fetchSheet = async (sheet: string) => {", creation_logic)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
