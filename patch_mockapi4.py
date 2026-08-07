with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

content = content.replace(
    "    };\n  }\n  });\n}",
    "    };\n  }\n  });\n}" # wait
)

