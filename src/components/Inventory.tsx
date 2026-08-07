import React, { useEffect, useState } from 'react';
import { Item, Category } from '../types';
import { Plus, Search, Edit2, Trash2, X, Download, Filter } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function Inventory() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStock, setFilterStock] = useState('all'); // all, empty, low

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formData, setFormData] = useState({
    name: '', categoryId: '', brand: '', unit: '', location: '', stock: '0', minStock: '0', condition: 'Baik', description: '', expirationDate: '', batchNumber: '', fundingSource: '-'
  });

  const fetchData = () => {
    fetch('/api/items').then(res => res.json()).then(data => {
        if (Array.isArray(data)) setItems(data);
        else setItems([]);
      });
    fetch('/api/categories').then(res => res.json()).then(data => {
        if (Array.isArray(data)) setCategories(data);
        else setCategories([]);
      });
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingItem ? `/api/items/${editingItem.id}` : '/api/items';
    const method = editingItem ? 'PUT' : 'POST';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });

    setIsModalOpen(false);
    fetchData();
  };

    const handleDelete = async () => {
    if (deleteId !== null) {
      await fetch(`/api/items/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      fetchData();
    }
  };

  const openModal = (item?: Item) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name, categoryId: String(item.categoryId), brand: item.brand, unit: item.unit,
        location: item.location, stock: String(item.stock), minStock: String(item.minStock),
        condition: item.condition, description: item.description || '', expirationDate: item.expirationDate || '', batchNumber: item.batchNumber || '', fundingSource: item.fundingSource || '-'
      });
    } else {
      setEditingItem(null);
      setFormData({ name: '', categoryId: categories[0]?.id.toString() || '', brand: '', unit: '', location: '', stock: '0', minStock: '0', condition: 'Baik', description: '', expirationDate: '', batchNumber: '', fundingSource: '-' });
    }
    setIsModalOpen(true);
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = (item.name || '').toLowerCase().includes(search.toLowerCase()) || (item.code || '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'all' || item.categoryId === parseInt(filterCategory);
    let matchesStock = true;
    if (filterStock === 'empty') matchesStock = item.stock === 0;
    if (filterStock === 'low') matchesStock = item.stock > 0 && item.stock <= item.minStock;
    return matchesSearch && matchesCategory && matchesStock;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Data Barang</h2>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-white flex items-center gap-2">
            <Download size={16} /> Print/Export
          </button>
          <button onClick={() => openModal()} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
            <Plus size={16} /> Tambah Barang
          </button>
        </div>
      </div>

      <div className="glass-card page-enter p-6  space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 dark:text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Cari kode atau nama barang..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 dark:text-slate-400" size={16} />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="pl-9 pr-8 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none appearance-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Kategori</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <select
              value={filterStock}
              onChange={(e) => setFilterStock(e.target.value)}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Semua Stok</option>
              <option value="low">Stok Menipis</option>
              <option value="empty">Stok Habis</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="premium-table whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                <th className="p-3 font-medium">Kode</th>
                <th className="p-3 font-medium">Nama Barang</th>
                <th className="p-3 font-medium">Kategori</th>
                <th className="p-3 font-medium">Merk / Satuan</th>
                <th className="p-3 font-medium">Sumber Dana</th>
                <th className="p-3 font-medium text-right">Stok</th>
                <th className="p-3 font-medium">Kondisi</th>
                <th className="p-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-sm">
                  <td className="p-3 font-mono text-slate-500 dark:text-slate-400">{item.code}</td>
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-100">{item.name}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">{item.categoryName}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">{item.brand} / {item.unit}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">{item.fundingSource || '-'}</td>
                  <td className="p-3 text-right">
                    <span className={`font-bold ${item.stock === 0 ? 'text-red-600' : item.stock <= item.minStock ? 'text-amber-600' : 'text-slate-800 dark:text-slate-100'}`}>
                      {item.stock}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded ${item.condition === 'Baik' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {item.condition}
                    </span>
                  </td>
                  <td className="p-3 flex justify-end gap-1">
                    <button onClick={() => openModal(item)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => setDeleteId(item.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 dark:text-slate-500 dark:text-slate-400 font-medium">Tidak ada data ditemukan</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Modal */}
      {deleteId !== null && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Konfirmasi Hapus</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Apakah Anda yakin ingin menghapus barang ini? Data yang dihapus tidak dapat dikembalikan.</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">Batal</button>
              <button type="button" onClick={handleDelete} className="px-4 py-2 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors">Hapus</button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">
                {editingItem ? 'Edit Barang' : 'Tambah Barang'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 dark:text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:text-slate-300 p-1">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <form id="itemForm" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Nama Barang</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Kategori</label>
                  <select required value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="" disabled>Pilih Kategori</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Merk</label>
                  <input required type="text" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Satuan</label>
                  <input required type="text" value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" placeholder="pcs, box, kg..." />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Lokasi Penyimpanan</label>
                  <input required type="text" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Jumlah Stok</label>
                  <input required type="number" min="0" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Stok Minimum</label>
                  <input required type="number" min="0" value={formData.minStock} onChange={e => setFormData({...formData, minStock: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                
                <div className="md:col-span-2 grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Tanggal Kedaluwarsa</label>
                    <input type="date" value={formData.expirationDate} onChange={e => setFormData({...formData, expirationDate: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Batch Number</label>
                    <input type="text" value={formData.batchNumber} onChange={e => setFormData({...formData, batchNumber: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">Sumber Dana</label>
                  <select required value={formData.fundingSource} onChange={e => setFormData({...formData, fundingSource: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="-">Pilih Sumber Dana</option>
                    <option value="GFK">GFK</option>
                    <option value="APBD">APBD</option>
                    <option value="BLUD">BLUD</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Kondisi</label>
                  <select required value={formData.condition} onChange={e => setFormData({...formData, condition: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="Baik">Baik</option>
                    <option value="Rusak">Rusak</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Keterangan</label>
                  <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" rows={3}></textarea>
                </div>
              </form>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3 bg-slate-50 dark:bg-slate-800/50">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 rounded-lg transition-colors">Batal</button>
              <button form="itemForm" type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">Simpan Data</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
