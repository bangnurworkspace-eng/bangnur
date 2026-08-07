import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

new_mockfetch_start = """  const mockFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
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
    
    const method = init?.method || 'GET';"""

content = re.sub(
    r"  const mockFetch = async \(input: RequestInfo \| URL, init\?: RequestInit\) => \{\n    await ensureSynced\(\);\n\nconst url = typeof input === 'string' \? input : \(input instanceof Request \? input\.url : input\.toString\(\)\);\n    \n    if \(!url\.startsWith\('/api/'\)\) \{\n      return originalFetch\(input, init\);\n    \}\n    \n    const method = init\?\.method \|\| 'GET';",
    new_mockfetch_start,
    content,
    flags=re.DOTALL
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
