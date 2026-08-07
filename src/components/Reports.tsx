import React, { useEffect, useState } from 'react';
import { Search, Download, Calendar, Filter } from 'lucide-react';
import { format, parseISO, subDays, startOfMonth, subMonths, startOfYear, subYears, endOfMonth, endOfYear } from 'date-fns';

export default function Reports() {
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [fundingFilter, setFundingFilter] = useState('all');
  const [period, setPeriod] = useState('this-month');

  useEffect(() => {
    fetchData();
  }, [period]);

  const fetchData = async () => {
    const res = await fetch('/api/reports/audit');
    if (!res.ok) return;
    let data = await res.json();
    
    // Filter logic client-side for simplicity, real app would pass to backend
    const now = new Date();
    let startDate = new Date(0);
    let endDate = new Date('9999-12-31');

    if (period === 'today') { startDate = new Date(); startDate.setHours(0,0,0,0); endDate = new Date(); endDate.setHours(23,59,59,999); }
    else if (period === 'yesterday') { startDate = subDays(new Date(), 1); startDate.setHours(0,0,0,0); endDate = new Date(startDate); endDate.setHours(23,59,59,999); }
    else if (period === 'last-7') { startDate = subDays(new Date(), 7); endDate = new Date(); }
    else if (period === 'this-month') { startDate = startOfMonth(new Date()); endDate = new Date(); }
    else if (period === 'last-month') { startDate = startOfMonth(subMonths(new Date(), 1)); endDate = endOfMonth(subMonths(new Date(), 1)); }
    else if (period === 'this-year') { startDate = startOfYear(new Date()); endDate = new Date(); }
    else if (period === 'last-year') { startDate = startOfYear(subYears(new Date(), 1)); endDate = endOfYear(subYears(new Date(), 1)); }

    if (period !== 'all') {
      data = data.filter((d: any) => {
        const dDate = new Date(d.date);
        return dDate >= startDate && dDate <= endDate;
      });
    }

    setLogs(data);
  };

  const filtered = logs.filter(l => 
    (l.txNumber || '').toLowerCase().includes(search.toLowerCase()) || 
    (l.itemName || '').toLowerCase().includes(search.toLowerCase()) ||
    (l.person || '').toLowerCase().includes(search.toLowerCase()) ||
    (l.type || '').toLowerCase().includes(search.toLowerCase())
  );
  
  const finalFiltered = filtered
    .filter(l => typeFilter === 'all' || l.type === typeFilter)
    .filter(l => {
      if (fundingFilter === 'all') return true;
      if (fundingFilter === 'gfk' && (l.fundingSource || '').toLowerCase().includes('gfk')) return true;
      if (fundingFilter === 'blud' && (l.fundingSource || '').toLowerCase().includes('blud')) return true;
      if (fundingFilter === 'apbd' && (l.fundingSource || '').toLowerCase().includes('apbd')) return true;
      if (fundingFilter === 'lainnya') {
        const src = (l.fundingSource || '').toLowerCase();
        if (!src.includes('gfk') && !src.includes('blud') && !src.includes('apbd')) return true;
      }
      // Exact match for predefined options if needed, but includes is safer for free text
      return (l.fundingSource || '').toLowerCase() === fundingFilter.toLowerCase();
    });


  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Laporan & Riwayat</h2>
        <button onClick={() => window.print()} className="glass-btn px-3 py-2 rounded-xl text-sm font-medium text-white flex items-center gap-2">
          <Download size={16} /> Print Laporan
        </button>
      </div>

      <div className="glass-card page-enter p-6  space-y-4">
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg w-fit mb-2">
          <button onClick={() => setTypeFilter('all')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${typeFilter === 'all' ? 'glass-card text-white shadow-[0_0_10px_rgba(59,130,246,0.5)] bg-[rgba(255,255,255,0.1)]' : 'text-slate-500 dark:text-slate-400'}`}>Semua Riwayat</button>
          <button onClick={() => setTypeFilter('Barang Masuk')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${typeFilter === 'Barang Masuk' ? 'glass-card text-white shadow-[0_0_10px_rgba(59,130,246,0.5)] bg-[rgba(255,255,255,0.1)]' : 'text-slate-500 dark:text-slate-400'}`}>Barang Masuk</button>
          <button onClick={() => setTypeFilter('Barang Keluar')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${typeFilter === 'Barang Keluar' ? 'glass-card text-white shadow-[0_0_10px_rgba(59,130,246,0.5)] bg-[rgba(255,255,255,0.1)]' : 'text-slate-500 dark:text-slate-400'}`}>Barang Keluar</button>
          <button onClick={() => setTypeFilter('Peminjaman')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${typeFilter === 'Peminjaman' ? 'glass-card text-white shadow-[0_0_10px_rgba(59,130,246,0.5)] bg-[rgba(255,255,255,0.1)]' : 'text-slate-500 dark:text-slate-400'}`}>Peminjaman</button>
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
            <input type="text" placeholder="Cari aktivitas..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100" />
          </div>
          
          <div className="flex items-center gap-2 relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
            <select value={fundingFilter} onChange={e => setFundingFilter(e.target.value)} className="pl-9 pr-8 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100">
              <option value="all">Semua Sumber Dana</option>
              <option value="gfk">GFK</option>
              <option value="blud">BLUD</option>
              <option value="apbd">APBD</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </div>

          <div className="flex items-center gap-2 relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
            <select value={period} onChange={e => setPeriod(e.target.value)} className="pl-9 pr-8 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100">
              <option value="today">Hari Ini</option>
              <option value="yesterday">Kemarin</option>
              <option value="last-7">7 Hari Terakhir</option>
              <option value="this-month">Bulan Ini</option>
              <option value="last-month">Bulan Lalu</option>
              <option value="this-year">Tahun Ini</option>
              <option value="last-year">Tahun Lalu</option>
              <option value="all">Semua Waktu</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="premium-table whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                <th className="p-3">Waktu</th>
                <th className="p-3">No Transaksi</th>
                <th className="p-3">Aktivitas</th>
                <th className="p-3">Barang</th>
                <th className="p-3">Sumber Dana</th>
                <th className="p-3 text-right">Jumlah</th>
                <th className="p-3">Pelaku / Ruangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {finalFiltered.map((l, i) => (
                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-sm text-slate-800 dark:text-slate-100">
                  <td className="p-3">{format(parseISO(l.date), 'dd MMM yyyy')}</td>
                  <td className="p-3 font-mono text-slate-500 dark:text-slate-400">{l.txNumber || '-'}</td>
                  <td className="p-3">
                    <span className={`inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded ${
                      l.type === 'Barang Masuk' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      l.type === 'Barang Keluar' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    }`}>
                      {l.type}
                    </span>
                  </td>
                  <td className="p-3">{l.itemName}</td>
                  <td className="p-3">
                    {l.fundingSource === '-' ? '-' : (
                      <span className="inline-block px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {l.fundingSource}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right font-bold">{l.type === 'Barang Keluar' ? '-' : '+'}{l.quantity}</td>
                  <td className="p-3">
                    <p className="font-medium">{l.person}</p>
                    {l.room && <p className="text-[10px] text-slate-400 uppercase">{l.room}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {finalFiltered.length === 0 && <div className="p-8 text-center text-slate-400 text-sm">Tidak ada data untuk periode ini</div>}
        </div>
      </div>
    </div>
  );
}
