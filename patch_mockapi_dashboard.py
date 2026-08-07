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
          periodStats: {
            inboundQty: inbound.reduce((acc, curr) => acc + (curr.quantity || 0), 0),
            outboundQty: outbound.reduce((acc, curr) => acc + (curr.quantity || 0), 0),
            borrowQty: getStore('borrowings').reduce((acc, curr) => acc + (curr.status === 'Dipinjam' ? (curr.quantity || 0) : 0), 0),
            returnQty: getStore('borrowings').reduce((acc, curr) => acc + (curr.status === 'Dikembalikan' ? (curr.quantity || 0) : 0), 0)
          }
        });"""

import re
content = re.sub(
    r"return jsonResponse\(\{\s*totalItems,\s*totalStock,\s*lowStockItems,\s*totalInbound: in_count,\s*totalOutbound: out_count,\s*inboundChart: \[\],\s*outboundChart: \[\]\s*\}\);",
    replacement,
    content,
    flags=re.DOTALL
)

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
