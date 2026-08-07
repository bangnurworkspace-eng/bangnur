import re
with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

# Change const syncToSheets = async (key: string, data: any[]) => {
# to async function syncToSheets(key: string, data: any[]) {
content = content.replace("const syncToSheets = async (key: string, data: any[]) => {", "async function syncToSheets(key: string, data: any[]) {")

# To be safe, if we call syncToSheets in setStore before it's defined (even with function hoisting), let's ensure it doesn't crash if called before module fully loads
content = content.replace(
    "  syncToSheets(key, data).catch(console.error); // Fire and forget sync",
    "  if (typeof syncToSheets === 'function') syncToSheets(key, data).catch(console.error); // Fire and forget sync"
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
