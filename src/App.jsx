import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, LogOut, Leaf } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

import { cn } from './lib/utils';
import {
  DEMO_FARM_NODES, DEMO_READINGS, DEMO_CROPS,
  DEMO_ANNOUNCEMENTS, DEMO_NEWS
} from './lib/data';
import { api } from './lib/api';
import LoginScreen from './components/LoginScreen';
import AdminView   from './components/AdminView';

// ── Session helpers ───────────────────────────────────────────────────────────
function loadSession() {
  try { return JSON.parse(localStorage.getItem('farmit_session') ?? 'null'); }
  catch { return null; }
}

// ── Root App ──────────────────────────────────────────────────────────────────
const OFFLINE_MODE = true; // false = use XAMPP backend with auth

export default function App() {
  const [session, setSession] = useState(() => {
    const s = loadSession();
    if (OFFLINE_MODE && !s) {
      return { username: 'admin', name: 'Offline Admin', role: 'admin' };
    }
    return s;
  });
  const [syncing, setSyncing] = useState(false);

  // Data (demo data as default — replaced when XAMPP API responds)
  const [nodes,         setNodes]         = useState(DEMO_FARM_NODES);
  const [crops,         setCrops]         = useState(DEMO_CROPS);
  const [announcements, setAnnouncements] = useState(DEMO_ANNOUNCEMENTS);
  const [weatherNews,   setWeatherNews]   = useState(DEMO_NEWS);

  const sync = useCallback(async (silent = false) => {
    if (!silent) setSyncing(true);
    const [c, a, w, n] = await Promise.all([
      api.getCrops(), api.getAnnouncements(), api.getWeather(), api.getNodes(),
    ]);
    if (c?.length) setCrops(c);
    if (a?.length) setAnnouncements(a);
    if (w?.length) setWeatherNews(w);
    if (n?.length) setNodes(n.map(node => ({
      ...DEMO_FARM_NODES.find(d => d.id === node.node_id) ?? {},
      ...node, id: node.node_id,
    })));
    if (!silent) setSyncing(false);
  }, []);

  useEffect(() => {
    if (!session) return;
    sync(true);
    const id = setInterval(() => sync(true), 30_000);
    return () => clearInterval(id);
  }, [sync, session]);

  const handleLogin = (user) => {
    setSession(user);
    toast.success(`Welcome back, ${user.name}!`);
  };

  const handleLogout = () => {
    localStorage.removeItem('farmit_session');
    setSession(null);
    toast('Signed out successfully');
  };

  // ── Not logged in → show login page ──────────────────────────────────────
  if (!session) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  // ── Logged in → full admin dashboard ──────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top navigation bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 bg-[#1B4332] rounded-lg flex items-center justify-center">
              <Leaf className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <span className="font-bold text-[#1B4332] text-base leading-none">FarmIT</span>
              <span className="ml-1.5 text-[10px] bg-[#1B4332]/10 text-[#1B4332] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">Zimbabwe</span>
            </div>
          </div>

          {/* Centre breadcrumb */}
          <div className="hidden md:flex items-center gap-2 text-sm text-slate-400">
            <span className="font-semibold text-slate-600">Admin Dashboard</span>
            <span>·</span>
            <span>{format(new Date(), 'EEEE, d MMMM yyyy')}</span>
          </div>

          {/* Right: sync + user + logout */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => sync(false)}
              disabled={syncing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors"
              title="Sync data from XAMPP"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', syncing && 'animate-spin')} />
              <span className="hidden sm:inline">{syncing ? 'Syncing…' : 'Sync'}</span>
            </button>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-100">
              <div className="w-8 h-8 rounded-full bg-[#1B4332] text-white flex items-center justify-center text-xs font-bold">
                {session.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold text-slate-700 leading-none">{session.name}</p>
                <p className="text-[10px] text-slate-400 capitalize mt-0.5">{session.role}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 text-xs font-semibold text-slate-500 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main content — full width */}
      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key="admin"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <AdminView
              nodes={nodes}
              crops={crops}
              announcements={announcements}
              news={weatherNews}
              onDataChanged={() => sync(true)}
              session={session}
            />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
