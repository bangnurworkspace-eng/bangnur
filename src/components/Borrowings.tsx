import React, { useEffect, useState } from 'react';
import { Borrowing, Item } from '../types';
import { Plus, Search, RotateCcw, X, Download, Eye, Edit2, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function Borrowings() {
  const [borrowings, setBorrowings] = useState<Borrowing[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailBorrowing, setDetailBorrowing] = useState<Borrowing | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [returnId, setReturnId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    borrowerName: '', room: '', itemId: '', quantity: '1', borrowDate: new Date().toISOString().split('T')[0]
  });

  const fetchData = () => {
    fetch('/api/borrowings').then(res => res.json()).then(data => {
        if (Array.isArray(data)) setBorrowings(data);
        else setBorrowings([]);
      });
    fetch('/api/items').then(res => res.json()).then(data => {
        if (Array.isArray(data)) setItems(data);
        else setItems([]);
      });
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editId ? `/api/borrowings/${editId}` : '/api/borrowings';
    const method = editId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });

    if (!res.ok) {
      const data = await res.json();
      setErrorMsg(data.error || 'Terjadi kesalahan');
      return;
    }

    setIsModalOpen(false);
    setEditId(null);
    fetchData();
  };

  const handleEdit = (borrowing: Borrowing) => {
    setEditId(borrowing.id);
    setFormData({
      borrowerName: borrowing.borrowerName,
      room: borrowing.room,
      itemId: borrowing.itemId.toString(),
      quantity: borrowing.quantity.toString(),
      borrowDate: borrowing.borrowDate.split('T')[0]
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Yakin ingin menghapus transaksi ini? Stok akan dikembalikan (jika masih dipinjam).')) {
      try {
        const res = await fetch(`/api/borrowings/${id}`, { method: 'DELETE' });
        if (res.ok) { fetchData(); } else { const err = await res.json(); alert(err.error || "Gagal menghapus"); }
      } catch (err) { alert('Terjadi kesalahan'); }
    }
  };

  const handleDetail = (borrowing: Borrowing) => {
    setDetailBorrowing(borrowing);
    setDetailModalOpen(true);
  };

  const openAddModal = () => {
    setEditId(null);
    setFormData({ borrowerName: '', room: '', itemId: items.length > 0 ? String(items[0].id) : '', quantity: '1', borrowDate: new Date().toISOString().split('T')[0] });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const confirmReturn = (id: number) => {
    setReturnId(id);
    setIsReturnModalOpen(true);
  };

  const processReturn = async () => {
    if (!returnId) return;
    try {
      const res = await fetch(`/api/borrowings/${returnId}/return`, { method: 'POST' });
      if (!res.ok) {
        console.error('Gagal mengembalikan barang');
      }
      setIsReturnModalOpen(false);
      setReturnId(null);
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const filteredBorrowings = borrowings.filter(b => {
    const matchesSearch = (b.borrowerName || '').toLowerCase().includes(search.toLowerCase()) || 
                          (b.itemName || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'all' || b.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Riwayat Peminjaman</h2>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-white flex items-center gap-2">
            <Download size={16} /> Print/Export
          </button>
          <button onClick={openAddModal} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
            <Plus size={16} /> Pinjam Barang
          </button>
        </div>
      </div>

      <div className="glass-card page-enter p-6  space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 dark:text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Cari peminjam atau barang..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Semua Status</option>
            <option value="Dipinjam">Sedang Dipinjam</option>
            <option value="Sudah Kembali">Sudah Kembali</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="premium-table whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                <th className="p-3 font-medium">Nama Peminjam</th>
                <th className="p-3 font-medium">Ruangan</th>
                <th className="p-3 font-medium">Barang</th>
                <th className="p-3 font-medium text-right">Jumlah</th>
                <th className="p-3 font-medium">Tgl Pinjam</th>
                <th className="p-3 font-medium">Tgl Kembali</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {filteredBorrowings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50 dark:bg-slate-800/50 transition-colors text-sm">
                  <td className="p-3 font-medium text-slate-800 dark:text-slate-100">{b.borrowerName}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">{b.room}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">
                    <span className="font-mono text-xs text-slate-400 dark:text-slate-500 dark:text-slate-400 mr-2">{b.itemCode}</span>
                    {b.itemName}
                  </td>
                  <td className="p-3 text-right font-medium">{b.quantity}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">{format(parseISO(b.borrowDate), 'dd MMM yyyy')}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">{b.returnDate ? format(parseISO(b.returnDate), 'dd MMM yyyy') : '-'}</td>
                  <td className="p-3">
                    <span className={`inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded ${b.status === 'Dipinjam' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end items-center gap-1">
                      {b.status === 'Dipinjam' ? (
                        <>
                          <button onClick={() => confirmReturn(b.id)} title="Kembalikan" className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                            <RotateCcw size={16} />
                          </button>
                          <button onClick={() => handleEdit(b)} title="Edit" className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                            <Edit2 size={16} />
                          </button>
                        </>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-wider mr-2">Selesai</span>
                      )}
                      <button onClick={() => handleDetail(b)} title="Detail" className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-300 dark:hover:bg-slate-800/50 rounded-lg transition-colors">
                        <Eye size={16} />
                      </button>
                      <button onClick={() => handleDelete(b.id)} title="Hapus" className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBorrowings.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 dark:text-slate-500 dark:text-slate-400 font-medium">Tidak ada data transaksi</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">{editId ? 'Edit Peminjaman' : 'Form Peminjaman'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 dark:text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:text-slate-300 p-1">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-100/10 border border-red-500/20 text-red-500 rounded-lg text-sm font-medium">
                  {errorMsg}
                </div>
              )}
              <form id="borrowForm" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Nama Peminjam</label>
                  <input required type="text" value={formData.borrowerName} onChange={e => setFormData({...formData, borrowerName: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Ruangan / Tujuan</label>
                  <input required type="text" value={formData.room} onChange={e => setFormData({...formData, room: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Barang yang Dipinjam</label>
                  <select required value={formData.itemId} onChange={e => setFormData({...formData, itemId: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="" disabled>Pilih Barang</option>
                    {items.filter(i => i.stock > 0).map(i => (
                      <option key={i.id} value={i.id}>{i.name} (Stok: {i.stock})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Jumlah</label>
                    <input required type="number" min="1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 dark:text-slate-400 uppercase mb-1">Tgl Pinjam</label>
                    <input required type="date" value={formData.borrowDate} onChange={e => setFormData({...formData, borrowDate: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              </form>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3 bg-slate-50 dark:bg-slate-800/50">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 rounded-lg transition-colors">Batal</button>
              <button form="borrowForm" type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">Simpan Pinjaman</button>
            </div>
          </div>
        </div>
      )}

      {isReturnModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card shadow-2xl w-full max-w-sm overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Konfirmasi Pengembalian</h3>
              <button onClick={() => setIsReturnModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1">
                <X size={20} />
              </button>
            </div>
            <div className="p-5">
              <p className="text-slate-600 dark:text-slate-300">Apakah Anda yakin ingin menyelesaikan peminjaman ini dan mengembalikan barang ke stok?</p>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3 bg-slate-50 dark:bg-slate-800/50">
              <button onClick={() => setIsReturnModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 rounded-lg transition-colors">Batal</button>
              <button onClick={processReturn} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">Ya, Kembalikan</button>
            </div>
          </div>
        </div>
      )}

      {detailModalOpen && detailBorrowing && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Detail Peminjaman</h3>
              <button onClick={() => setDetailModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">No Transaksi</p>
                <p className="font-medium text-slate-800 dark:text-slate-100">{detailBorrowing.txNumber || '-'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Peminjam</p>
                <p className="font-medium text-slate-800 dark:text-slate-100">{detailBorrowing.borrowerName}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Ruangan / Tujuan</p>
                <p className="font-medium text-slate-800 dark:text-slate-100">{detailBorrowing.room}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Barang</p>
                <p className="font-medium text-slate-800 dark:text-slate-100">{detailBorrowing.itemName} ({detailBorrowing.itemCode})</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Jumlah</p>
                <p className="font-medium text-slate-800 dark:text-slate-100">{detailBorrowing.quantity}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Tanggal Pinjam</p>
                <p className="font-medium text-slate-800 dark:text-slate-100">{format(parseISO(detailBorrowing.borrowDate), 'dd MMM yyyy')}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Tanggal Kembali</p>
                <p className="font-medium text-slate-800 dark:text-slate-100">{detailBorrowing.returnDate ? format(parseISO(detailBorrowing.returnDate), 'dd MMM yyyy') : '-'}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Status</p>
                <span className={`inline-block mt-1 px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded ${detailBorrowing.status === 'Dipinjam' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                  {detailBorrowing.status}
                </span>
              </div>
            </div>
            <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex justify-end bg-slate-50 dark:bg-slate-800/50">
              <button onClick={() => setDetailModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 rounded-lg transition-colors">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
