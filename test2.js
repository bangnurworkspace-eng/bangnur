global.window = { fetch: () => {} };
global.localStorage = {
  store: {},
  getItem(k) { return this.store[k] || null; },
  setItem(k, v) { this.store[k] = v; }
};
global.Response = class {
  constructor(body, init) {
    this.body = body;
    this.status = init?.status || 200;
  }
  json() { return JSON.parse(this.body); }
  text() { return this.body; }
};

import('./src/lib/mockApi.ts').then(async ({ setupMockApi }) => {
  setupMockApi();

  await window.fetch('/api/items', { method: 'POST', body: JSON.stringify({ name: 'Test', stock: 10 }) });
  
  const item = JSON.parse(global.localStorage.getItem('items'))[0];
  const req = await window.fetch('/api/borrowings', { 
    method: 'POST', 
    body: JSON.stringify({ itemId: item.id, quantity: 2, borrowerName: 'John', borrowDate: '2023-01-01' }) 
  });
  const tx = await req.json();
  console.log('Created tx:', tx);
  
  const delReq = await window.fetch(`/api/borrowings/${tx.id}`, { method: 'DELETE' });
  console.log('Delete status:', delReq.status);
  console.log('Delete res:', await delReq.json());
  
  console.log('Borrowings after delete:', global.localStorage.getItem('borrowings'));
  console.log('Items after delete:', global.localStorage.getItem('items'));
});
