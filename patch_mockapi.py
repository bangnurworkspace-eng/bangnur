import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

replacement = """
  Object.defineProperty(window, 'fetch', {
    configurable: true,
    writable: true,
    value: async (input: RequestInfo | URL, init?: RequestInit) => {
"""

# We need to replace "window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {"
# and the ending "};" for window.fetch

# Actually it's easier to replace the entire window.fetch block carefully.
