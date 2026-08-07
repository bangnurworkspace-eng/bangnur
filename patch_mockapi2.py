with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

content = content.replace(
    "window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {",
    "Object.defineProperty(window, 'fetch', { configurable: true, writable: true, value: async (input: RequestInfo | URL, init?: RequestInit) => {"
)

content = content.replace(
    "    }\n  };\n}",
    "    }\n  }\n  });\n}"
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
