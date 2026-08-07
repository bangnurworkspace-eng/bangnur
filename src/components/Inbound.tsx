import React, { useEffect, useState } from 'react';
import { InboundTransaction, Item } from '../types';
import { Plus, Search, Download, X, Eye, Edit, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function Inbound() {
  const [transactions, setTransactions] = useState<InboundTransaction[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [detailItem, setDetailItem] = useState<InboundTransaction | null>(null);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0], itemId: '', quantity: '', supplier: '', unitPrice: '', notes: '', fundingSource: '-'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [txRes, itemsRes] = await Promise.all([
      fetch('/api/inbound'), fetch('/api/items')
    ]);
    const txData = await txRes.json(); setTransactions(Array.isArray(txData) ? txData : []);
    const itemsData = await itemsRes.json(); setItems(Array.isArray(itemsData) ? itemsData : []);
  };

  const handleEdit = (tx: InboundTransaction) => {
    setEditingId(tx.id);
    setFormData({
      date: tx.date,
      itemId: tx.itemId.toString(),
      quantity: tx.quantity.toString(),
      supplier: tx.supplier || '',
      unitPrice: tx.unitPrice ? tx.unitPrice.toString() : '',
      notes: tx.notes || '',
      fundingSource: tx.fundingSource || '-'
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Yakin ingin menghapus transaksi ini? Stok akan dikembalikan seperti semula.')) {
      try {
        const res = await fetch(`/api/inbound/${id}`, { method: 'DELETE' });
        if (res.ok) fetchData();
      } catch (err) { alert('Terjadi kesalahan'); }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingId ? `/api/inbound/${editingId}` : '/api/inbound';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
        setFormData({ date: new Date().toISOString().split('T')[0], itemId: '', quantity: '', supplier: '', unitPrice: '', notes: '', fundingSource: '-' });
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (err) { alert('Terjadi kesalahan'); }
  };

  const filtered = transactions.filter(t => 
    (t.txNumber || '').toLowerCase().includes(search.toLowerCase()) || 
    (t.itemName || '').toLowerCase().includes(search.toLowerCase()) ||
    (t.supplier || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Barang Masuk</h2>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-white flex items-center gap-2">
            <Download size={16} /> Export
          </button>
          <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Plus size={16} /> Tambah Barang Masuk
          </button>
        </div>
      </div>

      <div className="glass-card page-enter p-6  space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
          <input type="text" placeholder="Cari transaksi, barang, atau supplier..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="overflow-x-auto">
          <table className="premium-table whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                <th className="p-3">Tanggal</th>
                <th className="p-3">No Transaksi</th>
                <th className="p-3">Barang</th>
                <th className="p-3">Sumber Dana</th>
                <th className="p-3">Supplier</th>
                <th className="p-3 text-right">Jumlah</th>
                <th className="p-3 text-right">Harga Total</th>
                <th className="p-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {filtered.map(t => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-sm text-slate-800 dark:text-slate-100">
                  <td className="p-3">{format(parseISO(t.date), 'dd MMM yyyy')}</td>
                  <td className="p-3 font-mono text-slate-500 dark:text-slate-400">{t.txNumber}</td>
                  <td className="p-3">{t.itemName} <span className="text-xs text-slate-400 block">{t.categoryName}</span></td>
                  <td className="p-3">{t.fundingSource || '-'}</td>
                  <td className="p-3">{t.supplier || '-'}</td>
                  <td className="p-3 text-right font-bold text-green-600">+{t.quantity}</td>
                  <td className="p-3 text-right">{t.totalPrice ? `Rp ${t.totalPrice.toLocaleString()}` : '-'}</td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setDetailItem(t)} className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                        <Eye size={16} />
                      </button>
                      <button onClick={() => handleEdit(t)} className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-lg transition-colors">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => handleDelete(t.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Tambah Barang Masuk</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-5 overflow-y-auto">
              <form id="inboundForm" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Tanggal Masuk</label>
                  <input required type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Pilih Barang</label>
                  <select required value={formData.itemId} onChange={e => setFormData({...formData, itemId: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="" disabled>Pilih Barang</option>
                    {items.map(i => <option key={i.id} value={i.id}>{i.name} ({i.code})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Jumlah</label>
                  <input required type="number" min="1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Supplier (Opsional)</label>
                  <input type="text" value={formData.supplier} onChange={e => setFormData({...formData, supplier: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Harga Satuan (Opsional)</label>
                  <input type="number" min="0" value={formData.unitPrice} onChange={e => setFormData({...formData, unitPrice: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Sumber Dana</label>
                  <select required value={formData.fundingSource} onChange={e => setFormData({...formData, fundingSource: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="-">Pilih Sumber Dana</option>
                    <option value="GFK">GFK</option>
                    <option value="APBD">APBD</option>
                    <option value="BLUD">BLUD</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Keterangan</label>
                  <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-500" rows={2}></textarea>
                </div>
              </form>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3 bg-slate-50 dark:bg-slate-800/50">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300">Batal</button>
              <button form="inboundForm" type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {detailItem && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Detail Transaksi Masuk</h3>
              <button onClick={() => setDetailItem(null)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-1">No Transaksi</p>
                  <p className="font-mono font-medium text-slate-800 dark:text-slate-100">{detailItem.txNumber}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Tanggal</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{format(parseISO(detailItem.date), 'dd MMM yyyy')}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Barang</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{detailItem.itemName}</p>
                  <p className="text-xs text-slate-400">{detailItem.categoryName}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Sumber Dana</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{detailItem.fundingSource || '-'}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Supplier</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{detailItem.supplier || '-'}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Jumlah</p>
                  <p className="font-bold text-green-600">+{detailItem.quantity}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Harga Satuan</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{detailItem.unitPrice ? `Rp ${detailItem.unitPrice.toLocaleString()}` : '-'}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Total Harga</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{detailItem.totalPrice ? `Rp ${detailItem.totalPrice.toLocaleString()}` : '-'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-slate-500 dark:text-slate-400 mb-1">Keterangan</p>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{detailItem.notes || '-'}</p>
                </div>
              </div>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button onClick={() => setDetailItem(null)} className="px-4 py-2 text-sm font-medium text-white bg-slate-600 hover:bg-slate-700 rounded-lg">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
