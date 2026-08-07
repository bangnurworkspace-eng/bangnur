import React, { useState, useEffect } from 'react';
import { Building, Plus, Search, Edit2, Trash2, ArrowRightLeft, History, X, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function Facilities() {
  const [facilities, setFacilities] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [currentFacility, setCurrentFacility] = useState<any>(null);
  const [facilityHistory, setFacilityHistory] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    name: '', category: 'Elektronik', brand: '', typeModel: '', serialNumber: '',
    purchaseDate: '', price: '', condition: 'Baik', currentRoom: '', pic: '', description: ''
  });
  
  const [moveData, setMoveData] = useState({
    date: new Date().toISOString().split('T')[0], toRoom: '', pic: '', conditionAtTime: 'Baik', notes: ''
  });

  const fetchFacilities = () => {
    fetch('/api/facilities')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setFacilities(data);
        } else {
          console.error(data);
          setFacilities([]);
        }
      });
  };

  useEffect(() => {
    fetchFacilities();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = currentFacility ? `/api/facilities/${currentFacility.id}` : '/api/facilities';
    const method = currentFacility ? 'PUT' : 'POST';
    
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    
    setShowModal(false);
    fetchFacilities();
  };

  const handleMove = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch(`/api/facilities/${currentFacility.id}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(moveData)
    });
    
    setShowMoveModal(false);
    fetchFacilities();
  };

    const handleDelete = async () => {
    if (deleteId !== null) {
      await fetch(`/api/facilities/${deleteId}`, { method: 'DELETE' });
      setDeleteId(null);
      fetchFacilities();
    }
  };

  const openAddModal = () => {
    setCurrentFacility(null);
    setFormData({
      name: '', category: 'Elektronik', brand: '', typeModel: '', serialNumber: '',
      purchaseDate: '', price: '', condition: 'Baik', currentRoom: '', pic: '', description: ''
    });
    setShowModal(true);
  };

  const openEditModal = (item: any) => {
    setCurrentFacility(item);
    setFormData({
      name: item.name, category: item.category, brand: item.brand, typeModel: item.typeModel || '', 
      serialNumber: item.serialNumber || '', purchaseDate: item.purchaseDate || '', 
      price: item.price?.toString() || '', condition: item.condition, 
      currentRoom: item.currentRoom, pic: item.pic || '', description: item.description || ''
    });
    setShowModal(true);
  };

  const openMoveModal = (item: any) => {
    setCurrentFacility(item);
    setMoveData({
      date: new Date().toISOString().split('T')[0],
      toRoom: '',
      pic: item.pic || '',
      conditionAtTime: item.condition,
      notes: ''
    });
    setShowMoveModal(true);
  };

  const openHistoryModal = async (item: any) => {
    setCurrentFacility(item);
    const res = await fetch(`/api/facilities/${item.id}/history`);
    const data = await res.json();
    setFacilityHistory(data);
    setShowHistoryModal(true);
  };

  const filtered = facilities.filter(f => 
    f.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.currentRoom.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExportExcel = () => {
    const wsData = [
      ['Kode', 'Nama Sarpras', 'Kategori', 'Merk', 'Tipe/Model', 'Nomor Seri', 'Tanggal Beli', 'Harga', 'Ruangan Saat Ini', 'PIC', 'Kondisi', 'Keterangan'],
      ...filtered.map(f => [
        f.code, f.name, f.category, f.brand, f.typeModel, f.serialNumber, f.purchaseDate, f.price, f.currentRoom, f.pic, f.condition, f.description
      ])
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sarpras Kantor");
    XLSX.writeFile(wb, "rekap_sarpras_kantor.xlsx");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <Building className="text-blue-500" /> Sarpras Kantor
        </h2>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Cari sarpras..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner w-64"
            />
          </div>
          <button onClick={handleExportExcel} className="glass-btn px-4 py-2 rounded-xl text-white flex items-center gap-2 hover:bg-[rgba(255,255,255,0.1)] transition-colors">
            <Download size={18} /> Export
          </button>
          <button onClick={openAddModal} className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.4)] transition-all glass-btn flex items-center gap-2">
            <Plus size={18} /> Tambah Sarpras
          </button>
        </div>
      </div>

      <div className="glass-card page-enter overflow-hidden">
        <div className="overflow-x-auto">
          <table className="premium-table whitespace-nowrap">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama Sarpras</th>
                <th>Kategori</th>
                <th>Merk/Tipe</th>
                <th>Ruangan Saat Ini</th>
                <th>PIC</th>
                <th>Kondisi</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(f => (
                <tr key={f.id}>
                  <td className="font-medium text-blue-400">{f.code}</td>
                  <td>{f.name}</td>
                  <td>{f.category}</td>
                  <td>
                    <div>{f.brand}</div>
                    <div className="text-xs text-slate-400">{f.typeModel}</div>
                  </td>
                  <td>{f.currentRoom}</td>
                  <td>{f.pic || '-'}</td>
                  <td>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      f.condition === 'Baik' ? 'bg-[rgba(16,185,129,0.1)] text-green-400 border border-[rgba(16,185,129,0.2)]' :
                      f.condition === 'Rusak Ringan' ? 'bg-[rgba(245,158,11,0.1)] text-amber-400 border border-[rgba(245,158,11,0.2)]' :
                      'bg-[rgba(239,68,68,0.1)] text-red-400 border border-[rgba(239,68,68,0.2)]'
                    }`}>
                      {f.condition}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => openMoveModal(f)} title="Mutasi Ruangan" className="p-1.5 text-blue-400 hover:bg-[rgba(59,130,246,0.1)] rounded-lg transition-colors">
                        <ArrowRightLeft size={16} />
                      </button>
                      <button onClick={() => openHistoryModal(f)} title="Riwayat" className="p-1.5 text-purple-400 hover:bg-[rgba(168,85,247,0.1)] rounded-lg transition-colors">
                        <History size={16} />
                      </button>
                      <button onClick={() => openEditModal(f)} title="Edit" className="p-1.5 text-slate-400 hover:bg-[rgba(255,255,255,0.1)] rounded-lg transition-colors">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => setDeleteId(f.id)} title="Hapus" className="p-1.5 text-red-400 hover:bg-[rgba(239,68,68,0.1)] rounded-lg transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-500">Tidak ada data sarpras</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>


      {/* Delete Modal */}
      {deleteId !== null && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-sm shadow-2xl modal-enter">
            <h3 className="text-xl font-bold text-slate-100 mb-2">Konfirmasi Hapus</h3>
            <p className="text-slate-400 mb-6">Apakah ingin menghapusnya?</p>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors">Batal</button>
              <button type="button" onClick={handleDelete} className="px-4 py-2 text-sm font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors">Hapus</button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm page-enter">
          <div className="glass-card shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-[rgba(255,255,255,0.08)] flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">{currentFacility ? 'Edit Sarpras' : 'Tambah Sarpras'}</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <form id="facilityForm" onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Nama Sarpras</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Kategori</label>
                  <select required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner">
                    <option value="Elektronik">Elektronik</option>
                    <option value="Furniture">Furniture</option>
                    <option value="Kendaraan">Kendaraan</option>
                    <option value="Peralatan Medis">Peralatan Medis</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Merk / Brand</label>
                  <input required type="text" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Tipe / Model</label>
                  <input type="text" value={formData.typeModel} onChange={e => setFormData({...formData, typeModel: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Nomor Seri</label>
                  <input type="text" value={formData.serialNumber} onChange={e => setFormData({...formData, serialNumber: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Tanggal Pembelian</label>
                  <input type="date" value={formData.purchaseDate} onChange={e => setFormData({...formData, purchaseDate: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Harga (Rp)</label>
                  <input type="number" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Kondisi</label>
                  <select required value={formData.condition} onChange={e => setFormData({...formData, condition: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner">
                    <option value="Baik">Baik</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                  </select>
                </div>
                {!currentFacility && (
                  <>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300">Ruangan Awal</label>
                      <input required type="text" value={formData.currentRoom} onChange={e => setFormData({...formData, currentRoom: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300">Penanggung Jawab (PIC)</label>
                      <input required type="text" value={formData.pic} onChange={e => setFormData({...formData, pic: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                    </div>
                  </>
                )}
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium text-slate-300">Keterangan</label>
                  <textarea rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-[rgba(255,255,255,0.08)] flex justify-end gap-3 mt-auto">
              <button onClick={() => setShowModal(false)} className="glass-btn px-4 py-2 rounded-xl text-sm font-medium text-white transition-all">Batal</button>
              <button type="submit" form="facilityForm" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.4)] transition-all glass-btn">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* Move Modal */}
      {showMoveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm page-enter">
          <div className="glass-card shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-6 border-b border-[rgba(255,255,255,0.08)] flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Mutasi Ruangan</h3>
              <button onClick={() => setShowMoveModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <div className="mb-4 p-3 bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-xl">
                <p className="text-sm text-slate-400">Sarpras: <span className="text-white font-medium">{currentFacility?.name} ({currentFacility?.code})</span></p>
                <p className="text-sm text-slate-400">Ruangan Saat Ini: <span className="text-white font-medium">{currentFacility?.currentRoom}</span></p>
              </div>
              <form id="moveForm" onSubmit={handleMove} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Tanggal Mutasi</label>
                  <input required type="date" value={moveData.date} onChange={e => setMoveData({...moveData, date: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Pindah ke Ruangan</label>
                  <input required type="text" value={moveData.toRoom} onChange={e => setMoveData({...moveData, toRoom: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Penanggung Jawab (PIC) Baru</label>
                  <input required type="text" value={moveData.pic} onChange={e => setMoveData({...moveData, pic: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Kondisi Saat Dipindah</label>
                  <select required value={moveData.conditionAtTime} onChange={e => setMoveData({...moveData, conditionAtTime: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner">
                    <option value="Baik">Baik</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Keterangan</label>
                  <textarea rows={2} value={moveData.notes} onChange={e => setMoveData({...moveData, notes: e.target.value})} className="w-full px-3 py-2 border border-[rgba(255,255,255,0.1)] rounded-xl bg-[rgba(255,255,255,0.03)] focus:outline-none focus:ring-2 focus:ring-blue-500 text-white transition-all shadow-inner" />
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-[rgba(255,255,255,0.08)] flex justify-end gap-3 mt-auto">
              <button onClick={() => setShowMoveModal(false)} className="glass-btn px-4 py-2 rounded-xl text-sm font-medium text-white transition-all">Batal</button>
              <button type="submit" form="moveForm" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.4)] transition-all glass-btn">Mutasi</button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm page-enter">
          <div className="glass-card shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-[rgba(255,255,255,0.08)] flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Riwayat Mutasi Sarpras</h3>
              <button onClick={() => setShowHistoryModal(false)} className="text-slate-400 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <div className="mb-6 p-4 bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[rgba(59,130,246,0.1)] flex items-center justify-center text-blue-500">
                  <Building size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-white text-lg">{currentFacility?.name}</h4>
                  <p className="text-sm text-slate-400">Kode: {currentFacility?.code} | Merk: {currentFacility?.brand}</p>
                </div>
              </div>
              
              <div className="relative border-l border-[rgba(255,255,255,0.1)] ml-4 space-y-6">
                {facilityHistory.map((h, i) => (
                  <div key={h.id} className="relative pl-6">
                    <div className="absolute -left-2 top-1.5 w-4 h-4 rounded-full bg-[rgba(10,10,10,1)] border-2 border-blue-500"></div>
                    <div className="text-sm text-slate-400 mb-1">{h.date}</div>
                    <div className="glass-card p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-white">{h.fromRoom || 'Pendaftaran Awal'}</span>
                        <ArrowRightLeft size={14} className="text-slate-500" />
                        <span className="font-bold text-blue-400">{h.toRoom}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div><span className="text-slate-500">PIC:</span> <span className="text-slate-300">{h.pic}</span></div>
                        <div><span className="text-slate-500">Kondisi:</span> <span className="text-slate-300">{h.conditionAtTime}</span></div>
                      </div>
                      {h.notes && <div className="mt-2 text-sm text-slate-400 italic">"{h.notes}"</div>}
                    </div>
                  </div>
                ))}
                {facilityHistory.length === 0 && (
                  <div className="pl-6 text-slate-500">Belum ada riwayat mutasi.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
