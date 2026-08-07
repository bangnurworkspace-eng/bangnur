import re

with open('src/lib/mockApi.ts', 'r') as f:
    content = f.read()

categories_api = """      if (url === '/api/categories') {
        if (method === 'GET') return jsonResponse(getStore('categories'));
        if (method === 'POST') {
          const cats = getStore('categories');
          const newCat = { id: Date.now(), name: body.name };
          cats.push(newCat);
          setStore('categories', cats);
          return jsonResponse(newCat);
        }
      }
      
      const catMatch = url.match(/^\\/api\\/categories\\/(\\d+)$/);
      if (catMatch) {
        const id = parseInt(catMatch[1]);
        const cats = getStore('categories');
        const idx = cats.findIndex((c: any) => c.id === id);
        if (idx !== -1) {
          if (method === 'PUT') {
            cats[idx] = { ...cats[idx], ...body };
            setStore('categories', cats);
            return jsonResponse(cats[idx]);
          }
          if (method === 'DELETE') {
            const deleted = cats.splice(idx, 1);
            setStore('categories', cats);
            return jsonResponse(deleted[0]);
          }
        }
      }"""

old_cat = """      if (url === '/api/categories') {
        if (method === 'GET') return jsonResponse(getStore('categories'));
        if (method === 'POST') {
          const cats = getStore('categories');
          const newCat = { id: Date.now(), name: body.name };
          cats.push(newCat);
          setStore('categories', cats);
          return jsonResponse(newCat);
        }
      }"""

content = content.replace(old_cat, categories_api.replace('\\\\', '\\'))

with open('src/lib/mockApi.ts', 'w') as f:
    f.write(content)
