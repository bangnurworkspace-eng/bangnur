import { setupMockApi } from './src/lib/mockApi.ts';

global.window = {} as any;
global.localStorage = {
  store: {} as any,
  getItem(k: string) { return this.store[k] || null; },
  setItem(k: string, v: string) { this.store[k] = v; }
} as any;
global.Response = class {
  body: any;
  status: number;
  constructor(body: any, init: any) {
    this.body = body;
    this.status = init?.status || 200;
  }
  json() { return JSON.parse(this.body); }
  text() { return this.body; }
} as any;

setupMockApi();

(async () => {
  // Create an item
  await window.fetch('/api/items', { method: 'POST', body: JSON.stringify({ name: 'Test', stock: 10 }) });
  
  // Create a borrowing
  const item = JSON.parse(global.localStorage.getItem('items'))[0];
  const req = await window.fetch('/api/borrowings', { 
    method: 'POST', 
    body: JSON.stringify({ itemId: item.id, quantity: 2, borrowerName: 'John', borrowDate: '2023-01-01' }) 
  });
  const tx = await req.json();
  console.log('Created tx:', tx);
  
  // Delete the borrowing
  const delReq = await window.fetch(`/api/borrowings/${tx.id}`, { method: 'DELETE' });
  console.log('Delete res:', await delReq.json());
  
  console.log('Borrowings after delete:', global.localStorage.getItem('borrowings'));
  console.log('Items after delete:', global.localStorage.getItem('items'));
})();
