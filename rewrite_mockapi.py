with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

# Replace Object.defineProperty block with standard assignment
# But first, we need to extract the logic inside the fetch function.
import re

start_idx = content.find("const url = typeof input")
end_idx = content.rfind("} catch (e: any) {")

if start_idx != -1 and end_idx != -1:
    logic = content[start_idx:end_idx]
    
    new_content = """// Mock API using localStorage

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const getStore = (key: string) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const setStore = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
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

export function setupMockApi() {
  if (_originalFetch) return; // Already setup
  _originalFetch = window.fetch;
  
  const originalFetch = window.fetch.bind(window);
  
  const mockFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
""" + logic + """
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
"""
    with open('src/lib/mockApi.ts', 'w') as f:
        f.write(new_content)
