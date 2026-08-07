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
    
    console.log("MockFetch received:", url, init?.method, init?.body);
    
    const method = init?.method || 'GET';"""

content = re.sub(
    r"  const mockFetch = async \(input: RequestInfo \| URL, init\?: RequestInit\) => \{\n    await ensureSynced\(\);\n\n    const urlStr = typeof input === 'string' \? input : \(input instanceof Request \? input\.url : input\.toString\(\)\);\n    \n    // Check if it's an API request\n    if \(!urlStr\.includes\('/api/'\)\) \{\n      return originalFetch\(input, init\);\n    \}\n    \n    // Extract just the pathname for routing\n    let url = urlStr;\n    try \{\n      url = new URL\(urlStr, window\.location\.origin\)\.pathname;\n    \} catch\(e\) \{\n      if \(urlStr\.startsWith\('http'\)\) \{\n         url = new URL\(urlStr\)\.pathname;\n      \}\n    \}\n    \n    const method = init\?\.method \|\| 'GET';",
    new_mockfetch_start,
    content,
    flags=re.DOTALL
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
