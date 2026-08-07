with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

content = content.replace(
    "_originalFetch = window.fetch;",
    "_originalFetch = window.fetch;\n  // Workaround for AI Studio iframe environment where window.fetch might only have a getter\n  const originalFetch = window.fetch.bind(window);"
)

content = content.replace(
    "Object.defineProperty(window, 'fetch', { configurable: true, writable: true, value: async (input: RequestInfo | URL, init?: RequestInit) => {",
    "Object.defineProperty(window, 'fetch', {\n    configurable: true,\n    enumerable: true,\n    get() {\n      return async (input: RequestInfo | URL, init?: RequestInit) => {"
)

content = content.replace(
    "return _originalFetch(input, init);",
    "return originalFetch(input, init);"
)

content = content.replace(
    "    }\n  }\n  });\n}",
    "    };\n  }\n  });\n}"
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
