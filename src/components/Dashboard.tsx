import React, { useEffect, useState } from 'react';
import { Package, AlertTriangle, XOctagon, RotateCcw, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [period, setPeriod] = useState('month'); // today, month, year

  useEffect(() => {
    fetch('/api/dashboard?period=' + period)
      .then(res => res.json())
      .then(data => setStats(data));
  }, [period]);

  if (!stats) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Dashboard Overview</h2>
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          <button onClick={() => setPeriod('today')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${period === 'today' ? 'glass-card text-white shadow-[0_0_10px_rgba(59,130,246,0.5)] bg-[rgba(255,255,255,0.1)]' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>Hari Ini</button>
          <button onClick={() => setPeriod('month')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${period === 'month' ? 'glass-card text-white shadow-[0_0_10px_rgba(59,130,246,0.5)] bg-[rgba(255,255,255,0.1)]' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>Bulan Ini</button>
          <button onClick={() => setPeriod('year')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${period === 'year' ? 'glass-card text-white shadow-[0_0_10px_rgba(59,130,246,0.5)] bg-[rgba(255,255,255,0.1)]' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}>Tahun Ini</button>
        </div>
      </div>
      
      {/* Analytics Cards based on Period */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Barang Masuk" value={stats.periodStats.inboundQty} subtitle={`Total unit masuk ${period === 'today' ? 'hari ini' : period === 'month' ? 'bulan ini' : 'tahun ini'}`} icon={<ArrowDownCircle size={24} className="text-green-500" />} />
        <StatCard title="Barang Keluar" value={stats.periodStats.outboundQty} subtitle={`Total unit keluar ${period === 'today' ? 'hari ini' : period === 'month' ? 'bulan ini' : 'tahun ini'}`} icon={<ArrowUpCircle size={24} className="text-red-500" />} />
        <StatCard title="Barang Dipinjam" value={stats.periodStats.borrowQty} subtitle={`Total unit dipinjam ${period === 'today' ? 'hari ini' : period === 'month' ? 'bulan ini' : 'tahun ini'}`} icon={<RotateCcw size={24} className="text-blue-500" />} />
        <StatCard title="Barang Dikembalikan" value={stats.periodStats.returnQty} subtitle={`Total unit dikembalikan ${period === 'today' ? 'hari ini' : period === 'month' ? 'bulan ini' : 'tahun ini'}`} icon={<Package size={24} className="text-purple-500" />} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Barang" value={stats.totalItems} subtitle="Jenis barang terdaftar" icon={<Package size={24} className="text-blue-500" />} />
        <StatCard title="Total Stok" value={stats.totalStock} subtitle="Unit tersedia di gudang" icon={<Package size={24} className="text-indigo-500" />} />
        <StatCard title="Stok Menipis" value={stats.lowStockCount} subtitle="Barang perlu restock" icon={<AlertTriangle size={24} className="text-orange-500" />} />
        <StatCard title="Stok Habis" value={stats.outOfStock} subtitle="Barang kosong" icon={<XOctagon size={24} className="text-red-500" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card page-enter p-6 ">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Top 10 Barang Sering Keluar</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.topOutbound} layout="vertical" margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} width={80} />
                <RechartsTooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="totalQty" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card page-enter p-6 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Stok per Kategori</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.categoryChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <RechartsTooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="totalStock" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="glass-card page-enter p-6 ">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-4">Distribusi Kategori</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.categoryChart} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="totalStock">
                  {stats.categoryChart.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon }: { title: string; value: string | number; subtitle: string; icon?: React.ReactNode }) {
  return (
    <div className="glass-card page-enter p-5 flex items-start justify-between group">
      <div>
        <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">{title}</h3>
        <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-medium">{subtitle}</p>
      </div>
      {icon && <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">{icon}</div>}
    </div>
  );
}
