export interface Category { id: number; name: string; }
export interface Item {
  id: number; code: string; name: string; categoryId: number; categoryName?: string;
  brand: string; unit: string; location: string; stock: number; minStock: number;
  condition: string; description: string; createdAt: string;
  expirationDate?: string; batchNumber?: string; fundingSource?: string;
}
export interface Borrowing {
  id: number; txNumber: string; borrowerName: string; room: string; itemId: number; itemName?: string; itemCode?: string;
  quantity: number; borrowDate: string; expectedReturnDate?: string; returnDate?: string; status: string; notes?: string;
}
export interface InboundTransaction {
  id: number; txNumber: string; date: string; itemId: number; itemName?: string; categoryName?: string;
  quantity: number; supplier: string; unitPrice: number; totalPrice: number; fundingSource?: string; notes: string; createdAt: string;
}
export interface OutboundTransaction {
  id: number; txNumber: string; date: string; itemId: number; itemName?: string; categoryName?: string;
  quantity: number; takerName: string; room: string; purpose: string; notes: string; createdAt: string;
}
