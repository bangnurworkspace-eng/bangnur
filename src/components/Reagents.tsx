import React, { useState, useEffect } from 'react';
import { Beaker, Search, Download, FileText, Printer, ChevronDown, ChevronUp, Bell, AlertTriangle, RefreshCw } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { calculateReagentDashboard, getReagentStatus } from '../lib/reagentHelper';

export default function Reagents() {
  const [stats, setStats] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  
  // Sorting
  const [sortConfig, setSortConfig] = useState<{key: string, direction: 'asc' | 'desc'} | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await fetch('/api/items');
      const data = await res.json();
      if (Array.isArray(data)) {
        const dashboardStats = calculateReagentDashboard(data);
        setStats(dashboardStats);
        setItems(dashboardStats.tableData);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getStatus = (item: any) => getReagentStatus(item);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.code.toLowerCase().includes(searchTerm.toLowerCase());
    const itemStatus = getStatus(item).label.toLowerCase();
    const matchesStatus = statusFilter === 'all' || itemStatus === statusFilter;
    const matchesLocation = locationFilter === 'all' || item.location === locationFilter;
    return matchesSearch && matchesStatus && matchesLocation;
  });

  if (sortConfig !== null) {
    filteredItems.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      
      // Handle derived properties like status
      if (sortConfig.key === 'status') {
        aVal = getStatus(a).label;
        bVal = getStatus(b).label;
      }
      
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Pagination
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const locations = Array.from(new Set(items.map(i => i.location))).filter(Boolean);

  const exportExcel = () => {
    const exportData = filteredItems.map(item => ({
      'Kode': item.code,
      'Nama Reagen': item.name,
      'Kategori': item.categoryName,
      'Brand': item.brand,
      'Stok': item.stock,
      'Min Stok': item.minStock,
      'Satuan': item.unit,
      'Lokasi': item.location,
      'Kedaluwarsa': item.expirationDate || '-',
      'Batch Number': item.batchNumber || '-',
      'Status': getStatus(item).label
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reagen");
    XLSX.writeFile(wb, "rekap_reagen.xlsx");
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('Rekapitulasi Stok Reagen', 14, 15);
    
    const tableData = filteredItems.map(item => [
      item.code, item.name, item.stock.toString(), item.unit, 
      item.location, item.expirationDate || '-', getStatus(item).label
    ]);
    
    (doc as any).autoTable({
      head: [['Kode', 'Nama', 'Stok', 'Satuan', 'Lokasi', 'Kedaluwarsa', 'Status']],
      body: tableData,
      startY: 20,
    });
    
    doc.save("rekap_reagen.pdf");
  };

  const printData = () => {
    window.print();
  };

  const handleRefresh = () => {
    setStats(null); // Show loading state
    fetchItems();
  };

  const notifications = stats?.warnings || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <Beaker className="text-blue-500" /> Dashboard Reagen
        </h2>
        <div className="flex gap-2">
          <button onClick={handleRefresh} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <RefreshCw size={16} /> Refresh
          </button>
          <button onClick={exportExcel} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <Download size={16} /> Excel
          </button>
          <button onClick={exportPDF} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <FileText size={16} /> PDF
          </button>
          <button onClick={printData} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <Printer size={16} /> Print
          </button>
        </div>
      </div>

      {notifications.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 mb-6">
          <h4 className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-500 mb-2">
            <Bell size={18} /> Peringatan Sistem ({notifications.length})
          </h4>
          <ul className="space-y-1">
            {notifications.slice(0, 5).map((notif, idx) => (
              <li key={idx} className={`text-sm flex items-center gap-2 ${notif.type === 'danger' ? 'text-red-600 dark:text-red-400 font-medium' : 'text-amber-700 dark:text-amber-400'}`}>
                <AlertTriangle size={14} /> {notif.msg}
              </li>
            ))}
            {notifications.length > 5 && <li className="text-sm text-amber-600 dark:text-amber-500 italic mt-1">+ {notifications.length - 5} peringatan lainnya</li>}
          </ul>
        </div>
      )}

      {/* Stats Cards */}
      {stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Jenis Reagen" value={stats.totalJenis} color="border-l-blue-500" />
          <StatCard title="Tersedia" value={stats.tersedia} color="border-l-green-500" />
          <StatCard title="Stok Menipis" value={stats.menipis} color="border-l-amber-500" />
          <StatCard title="Habis" value={stats.habis} color="border-l-red-500" />
        </div>
      ) : (
        <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"></div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 glass-card p-5 h-64 page-enter">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-2">Kondisi Stok</h3>
          {stats && stats.totalJenis > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.chartData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={2} dataKey="value">
                  {stats.chartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px' }}/>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-slate-400">Tidak ada data</div>
          )}
        </div>

        <div className="lg:col-span-3 glass-card p-5 page-enter overflow-hidden flex flex-col">
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input 
                type="text" 
                placeholder="Cari reagen..." 
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
              />
            </div>
            <select 
              value={statusFilter} 
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
            >
              <option value="all">Semua Status</option>
              <option value="tersedia">Tersedia</option>
              <option value="menipis">Menipis</option>
              <option value="habis">Habis</option>
            </select>
            <select 
              value={locationFilter} 
              onChange={(e) => { setLocationFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
            >
              <option value="all">Semua Lokasi</option>
              {locations.map((loc: any) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto flex-1 border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-left whitespace-nowrap">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                <tr className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" onClick={() => handleSort('name')}>Nama Reagen</th>
                  <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" onClick={() => handleSort('categoryName')}>Kategori</th>
                  <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" onClick={() => handleSort('stock')}>Stok / Min</th>
                  <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" onClick={() => handleSort('location')}>Lokasi</th>
                  <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" onClick={() => handleSort('expirationDate')}>Kedaluwarsa</th>
                  <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" onClick={() => handleSort('status')}>Status</th>
                  <th className="p-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedItems.map(item => {
                  const status = getStatus(item);
                  const isExpanded = expandedId === item.id;
                  return (
                    <React.Fragment key={item.id}>
                      <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-sm group">
                        <td className="p-3">
                          <div className="font-bold text-slate-800 dark:text-slate-100">{item.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">{item.code}</div>
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300">{item.categoryName}</td>
                        <td className="p-3">
                          <span className="font-bold text-slate-800 dark:text-slate-100">{item.stock}</span> 
                          <span className="text-slate-400 mx-1">/</span> 
                          <span className="text-slate-500 text-xs">{item.minStock} {item.unit}</span>
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300">{item.location}</td>
                        <td className="p-3 text-slate-600 dark:text-slate-300">{item.expirationDate || '-'}</td>
                        <td className="p-3">
                          <span className={`inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded border ${status.color}`}>
                            {status.label}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button 
                            onClick={() => setExpandedId(isExpanded ? null : item.id)} 
                            className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded transition-colors"
                          >
                            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50/50 dark:bg-slate-800/30">
                          <td colSpan={7} className="p-4 border-b border-slate-200 dark:border-slate-700">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
                              <div>
                                <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-2 border-b border-slate-200 dark:border-slate-700 pb-1">Detail Informasi</h4>
                                <ul className="space-y-1 text-slate-600 dark:text-slate-400">
                                  <li><span className="font-medium text-slate-800 dark:text-slate-300">Brand:</span> {item.brand}</li>
                                  <li><span className="font-medium text-slate-800 dark:text-slate-300">Batch No:</span> {item.batchNumber || '-'}</li>
                                  <li><span className="font-medium text-slate-800 dark:text-slate-300">Kondisi:</span> {item.condition}</li>
                                  <li><span className="font-medium text-slate-800 dark:text-slate-300">Keterangan:</span> {item.description || '-'}</li>
                                </ul>
                              </div>
                              <div className="md:col-span-2">
                                <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-2 border-b border-slate-200 dark:border-slate-700 pb-1">Panduan Tindakan</h4>
                                {status.label === 'Habis' ? (
                                  <div className="bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 p-3 rounded-lg border border-red-100 dark:border-red-900/30">
                                    Segera lakukan permintaan pembelian ulang (restock). Pastikan supplier memiliki stok tersedia.
                                  </div>
                                ) : status.label === 'Menipis' ? (
                                  <div className="bg-amber-50 dark:bg-amber-900/10 text-amber-700 dark:text-amber-500 p-3 rounded-lg border border-amber-100 dark:border-amber-900/30">
                                    Stok berada di bawah ambang batas minimum. Siapkan rencana pengadaan reagen untuk periode berikutnya.
                                  </div>
                                ) : (
                                  <div className="bg-green-50 dark:bg-green-900/10 text-green-700 dark:text-green-500 p-3 rounded-lg border border-green-100 dark:border-green-900/30">
                                    Stok dalam kondisi aman. Perhatikan tanggal kedaluwarsa untuk memastikan kualitas reagen.
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                {paginatedItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 font-medium">Tidak ada data reagen</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500">Menampilkan {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filteredItems.length)} dari {filteredItems.length} data</span>
              <div className="flex gap-1">
                <button 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded disabled:opacity-50 text-sm"
                >
                  Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button 
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1 rounded text-sm ${currentPage === page ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}
                  >
                    {page}
                  </button>
                ))}
                <button 
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded disabled:opacity-50 text-sm"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, color }: { title: string; value: string | number; color: string }) {
  return (
    <div className={`glass-card p-5 border-l-4 ${color} page-enter`}>
      <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{title}</h3>
      <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
    </div>
  );
}
