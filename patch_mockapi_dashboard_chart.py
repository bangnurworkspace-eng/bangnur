import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

replacement = """        return jsonResponse({
          totalItems,
          totalStock,
          lowStockItems,
          totalInbound: in_count,
          totalOutbound: out_count,
          inboundChart: [],
          outboundChart: [],
          categoryChart: [],
          periodStats: {"""

content = re.sub(
    r"return jsonResponse\(\{\s*totalItems,\s*totalStock,\s*lowStockItems,\s*totalInbound: in_count,\s*totalOutbound: out_count,\s*inboundChart: \[\],\s*outboundChart: \[\],\s*periodStats: \{",
    replacement,
    content,
    flags=re.DOTALL
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
