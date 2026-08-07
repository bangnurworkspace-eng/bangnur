/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, Upload, User, LayoutDashboard, Package, RefreshCw, Tags, LogOut, Menu, Maximize, Minimize, Moon, Sun, ArrowDownCircle, ArrowUpCircle, FileText, Building, Beaker, Database } from 'lucide-react';
import Inbound from './components/Inbound';
import Outbound from './components/Outbound';
import Reports from './components/Reports';
import SyncSheet from './components/SyncSheet';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Borrowings from './components/Borrowings';
import Categories from './components/Categories';
import Facilities from './components/Facilities';
import Reagents from './components/Reagents';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem('avatarUrl') || '');

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setAvatarUrl(base64String);
        localStorage.setItem('avatarUrl', base64String);
      };
      reader.readAsDataURL(file);
    }
  };
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });


  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      document.documentElement.style.setProperty('--mouse-x', e.clientX.toString());
      document.documentElement.style.setProperty('--mouse-y', e.clientY.toString());
      document.documentElement.style.setProperty('--cursor-opacity', '1');
    };
    const handleMouseLeave = () => {
      document.documentElement.style.setProperty('--cursor-opacity', '0');
    };
    
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseout', handleMouseLeave);
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseout', handleMouseLeave);
    };
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

    const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Data Master', icon: Package },
    { id: 'inbound', label: 'Barang Masuk', icon: ArrowDownCircle },
    { id: 'outbound', label: 'Barang Keluar', icon: ArrowUpCircle },
    { id: 'borrowings', label: 'Peminjaman', icon: RefreshCw },
    { id: 'facilities', label: 'Sarpras Kantor', icon: Building },
    { id: 'reagents', label: 'Reagen', icon: Beaker },
    { id: 'categories', label: 'Kategori', icon: Tags },
    { id: 'reports', label: 'Laporan', icon: FileText },
    { id: 'sync', label: 'Sinkronisasi', icon: Database },
  ];

  const renderContent = () => {
        switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'inventory': return <Inventory />;
      case 'inbound': return <Inbound />;
      case 'outbound': return <Outbound />;
      case 'reports': return <Reports />;
      case 'sync': return <SyncSheet />;
      case 'borrowings': return <Borrowings />;
      case 'categories': return <Categories />;
      case 'facilities': return <Facilities />;
      case 'reagents': return <Reagents />;
      default: return <Dashboard />;
    }
  };

  return (
    <>
      <div className="premium-bg"></div>
      <div className="cursor-glow"></div>
    <div className={`flex h-screen font-sans overflow-hidden ${isDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      {/* Sidebar */}
      <aside className={`${isMobileMenuOpen ? 'block' : 'hidden'} md:flex w-64 bg-slate-900 flex-col border-r border-slate-800 flex-shrink-0 z-20 absolute md:relative h-full`}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center font-bold text-white">SB</div>
            <div className="flex flex-col"><h1 className="text-lg font-bold text-white tracking-tight">SIPBANG</h1><span className="text-[9px] text-slate-400 uppercase tracking-wider hidden md:block w-36 truncate" title="Sistem Informasi Permintaan Barang Gudang">Sistem Informasi Permintaan...</span></div>
          </div>
          <button className="md:hidden text-slate-400" onClick={() => setIsMobileMenuOpen(false)}>
            <LogOut size={20} className="rotate-180" />
          </button>
        </div>
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                  isActive
                    ? 'bg-blue-600/10 text-blue-400 font-medium'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2 : 2} className="premium-icon-hover" />
                {item.label}
              </button>
            );
          })}
        </nav>
        
        <div className="p-4 mt-auto border-t border-slate-800">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="relative group shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-slate-600" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-xs border border-slate-600 text-white font-bold">
                    <User size={16} />
                  </div>
                )}
                <input type="file" accept="image/jpeg, image/png, image/webp" className="hidden" id="avatarUpload" onChange={handleAvatarChange} />
              </div>
              <div className="text-sm">
                <p className="text-white font-medium uppercase">DAYAT</p>
              </div>
            </div>
            <button onClick={() => document.getElementById('avatarUpload')?.click()} className="text-[10px] text-slate-400 hover:text-white transition-colors text-left flex items-center gap-1">
              <Upload size={12} /> Ganti Foto Profil
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 md:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300">
              <Menu size={20} />
            </button>
            <span className="hidden md:inline text-sm font-semibold text-slate-400 dark:text-slate-500">Home</span>
            <span className="hidden md:inline text-slate-300 dark:text-slate-600">/</span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {navItems.find(i => i.id === activeTab)?.label || 'Dashboard'}
            </span>
          </div>
                      <div className="hidden md:flex relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={16} className="text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              </div>
              <input type="text" placeholder="Search across dashboard..." className="bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.1)] text-white text-sm rounded-full pl-10 pr-4 py-2 w-64 focus:outline-none focus:ring-1 focus:ring-blue-500/50 focus:bg-[rgba(255,255,255,0.08)] transition-all placeholder-slate-500 shadow-inner" />
            </div>
            <div className="flex items-center gap-4">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 rounded-lg transition-colors">
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button onClick={toggleFullscreen} className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 rounded-lg transition-colors">
              {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
            </button>
            <button onClick={() => setActiveTab('inventory')} className="hidden md:block bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
              + Tambah Barang
            </button>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-auto p-4 md:p-8 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto space-y-6">
            {renderContent()}
          </div>
        </div>
        
        {/* Bottom Meta */}
        <footer className="h-12 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-4 md:px-8 flex items-center justify-between text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest shrink-0">
          <div>Build: 2.1.0-STABLE</div>
          <div className="hidden md:block">© 2026 UPT. LABKES KOTA BONTANG</div>
        </footer>
      </main>
    </div>
    </>
  );
}
