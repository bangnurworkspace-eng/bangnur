with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

content = content.replace(
    "    }\n  });\n}",
    "    };\n  }\n  });\n}"
)
content = content.replace(
    "    };\n  }\n  });\n}",
    "    }\n  }\n  });\n}"
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
