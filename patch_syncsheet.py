import re

with open('src/components/SyncSheet.tsx', 'r') as f:
    content = f.read()

content = content.replace("import { forceSyncFromSheets } from '../lib/mockApi';", "import { forceSyncFromSheets, forceSyncToSheets, getSpreadsheetId } from '../lib/mockApi';")
content = content.replace("const SPREADSHEET_ID = '12_nt5r2c3INC5ylkE3yJJyTfpLReJYRJ5K8BCj0CH7s';", "")
content = content.replace("await forceSyncFromSheets();", "await forceSyncToSheets();\n      setTimeout(() => window.location.reload(), 1500);")
content = content.replace("{SPREADSHEET_ID}", "{getSpreadsheetId()}")

with open('src/components/SyncSheet.tsx', 'w') as f:
    f.write(content)
