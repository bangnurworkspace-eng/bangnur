import React, { useState, useEffect } from 'react';
import { Database, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { initAuth, googleSignIn, logout, getAccessToken } from '../lib/firebase';
import { User } from 'firebase/auth';
import { forceSyncFromSheets, forceSyncToSheets, getSpreadsheetId, resetDatabase } from '../lib/mockApi';



export default function SyncSheet() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setNeedsAuth(false);
        setUser(user);
        setToken(token);
      },
      () => {
        setNeedsAuth(true);
        setUser(null);
        setToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch (err) {
      console.error('Login failed:', err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const syncToSheet = async () => {
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      if (!token) throw new Error('Silakan login terlebih dahulu');
      await forceSyncToSheets();
      setTimeout(() => window.location.reload(), 1500);
      setSyncStatus({ success: true, message: 'Berhasil sinkronisasi dengan Google Sheets!' });
    } catch (err: any) {
      console.error(err);
      setSyncStatus({ success: false, message: err.message || 'Terjadi kesalahan saat sinkronisasi' });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 md:p-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
          <Database size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Sinkronisasi Database</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Hubungkan data aplikasi ke Google Sheets</p>
        </div>
      </div>

      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700 p-6">
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">Status Koneksi Google</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Untuk melakukan pencadangan atau ekspor ke Google Sheets, Anda perlu login menggunakan akun Google.
          </p>
          
          {needsAuth ? (
            <button
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="gsi-material-button bg-white text-slate-600 border border-slate-300 font-medium py-2 px-4 rounded shadow-sm hover:bg-slate-50 transition-colors flex items-center gap-3"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                <path fill="none" d="M0 0h48v48H0z"></path>
              </svg>
              <span>{isLoggingIn ? 'Memproses...' : 'Sign in with Google'}</span>
            </button>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden">
                  {user?.photoURL ? <img src={user.photoURL} alt="Profile" /> : <div className="w-full h-full flex items-center justify-center text-slate-500 font-bold">{user?.email?.[0]?.toUpperCase()}</div>}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{user?.displayName || 'Terhubung'}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                </div>
                <button onClick={handleLogout} className="ml-auto text-xs text-red-500 hover:text-red-600 font-medium px-3 py-1 bg-red-50 hover:bg-red-100 rounded transition-colors">
                  Logout
                </button>
              </div>
              
              <div className="border-t border-slate-200 dark:border-slate-700 pt-4 mt-4">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  ID Spreadsheet Target:<br/>
                  <code className="bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded text-blue-600 dark:text-blue-400 mt-1 inline-block break-all">
                    {getSpreadsheetId()}
                  </code>
                </p>

                <button 
                  onClick={syncToSheet} 
                  disabled={isSyncing}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={16} className={isSyncing ? 'animate-spin' : ''} />
                  {isSyncing ? 'Menyinkronkan Data...' : 'Mulai Sinkronisasi Data ke Google Sheets'}
                </button>
                <button 
                  onClick={() => {
                    if (window.confirm('Yakin ingin mereset/mengosongkan seluruh data aplikasi? Aksi ini tidak dapat dibatalkan.')) {
                      resetDatabase();
                      window.location.reload();
                    }
                  }}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors mt-3"
                >
                  <AlertCircle size={16} />
                  Reset Seluruh Data
                </button>

                {syncStatus && (
                  <div className={`mt-4 p-3 rounded-lg text-sm flex items-start gap-2 ${syncStatus.success ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {syncStatus.success ? <CheckCircle2 size={16} className="mt-0.5" /> : <AlertCircle size={16} className="mt-0.5" />}
                    <span>{syncStatus.message}</span>
                  </div>
                )}
                
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-4 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg border border-amber-200 dark:border-amber-800">
                  <strong>Penting:</strong> Proses sinkronisasi akan secara otomatis membuat sheet yang dibutuhkan jika belum ada.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
