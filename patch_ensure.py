import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

new_ensure = """const ensureSynced = async () => {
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
"""

content = re.sub(
    r"const ensureSynced = async \(\) => \{\n    if \(hasSynced\) return;\n    if \(syncPromise\) return syncPromise;\n    \n    syncPromise = \(async \(\) => \{\n        try \{\n            const \{ getAccessToken \} = await import\('./firebase'\);\n            // Give auth a moment to initialize if loading on boot\n            await new Promise\(r => setTimeout\(r, 1000\)\);\n            const token = await getAccessToken\(\);\n            if \(!token\) return; // Can't sync",
    new_ensure,
    content,
    flags=re.DOTALL
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
