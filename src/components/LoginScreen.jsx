import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Eye, EyeOff, Leaf, Cpu, Users, BarChart3, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { api } from '../lib/api';

export default function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow]         = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) { setError('Enter your username and password.'); return; }
    setLoading(true);
    const res = await api.login({ username: username.trim(), password });
    setLoading(false);
    if (!res) {
      setError('Cannot reach the server. Make sure XAMPP is running.');
      return;
    }
    if (res.error) {
      setError(res.error);
      return;
    }
    // Persist session
    localStorage.setItem('farmit_session', JSON.stringify({ username: res.username, name: res.name, role: res.role }));
    onLogin({ username: res.username, name: res.name, role: res.role });
  };

  const features = [
    { icon: Users,    text: 'Multi-farmer management & profiles' },
    { icon: Cpu,      text: 'Live IoT node monitoring across all plots' },
    { icon: BarChart3,text: 'Agronomic analytics & yield forecasts' },
    { icon: Leaf,     text: 'Broadcast advisories to all farmers' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* ── Brand panel (left) ───────────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#1B4332] flex-col justify-between p-12 relative overflow-hidden">
        {/* Background texture */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/20">
              <Leaf className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-white font-bold text-xl leading-none">FarmIT Zimbabwe</h1>
              <p className="text-white/50 text-xs mt-0.5">Admin Management System</p>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-white/60 text-sm uppercase tracking-widest font-semibold">Platform features</p>
            {features.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-4">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-white/80 text-sm font-medium">{text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <div className="border-t border-white/10 pt-8">
            <div className="flex items-center gap-3 mb-4">
              {['A', 'B', 'C', 'D'].map(p => (
                <div key={p} className="flex-1 rounded-lg bg-white/5 border border-white/10 py-2 text-center">
                  <p className="text-white/40 text-[9px] uppercase tracking-widest font-bold">Plot {p}</p>
                  <p className="text-emerald-400 text-xs font-bold mt-0.5">Online</p>
                </div>
              ))}
            </div>
            <p className="text-white/30 text-xs">
              © 2025 FarmIT Zimbabwe · Mashonaland East · All rights reserved
            </p>
          </div>
        </div>

        {/* Decorative circle */}
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl" />
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-white/5 rounded-full blur-2xl" />
      </div>

      {/* ── Login form (right) ────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 p-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-9 h-9 bg-[#1B4332] rounded-xl flex items-center justify-center">
              <Leaf className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-[#1B4332] font-bold text-lg">FarmIT Zimbabwe</span>
          </div>

          <div className="mb-8">
            <div className="inline-flex items-center gap-2 bg-[#1B4332]/8 border border-[#1B4332]/15 rounded-full px-3 py-1 mb-4">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1B4332]" />
              <span className="text-[#1B4332] text-xs font-bold uppercase tracking-wider">Admin Portal</span>
            </div>
            <h2 className="text-3xl font-bold text-slate-800 leading-tight">Welcome back</h2>
            <p className="text-slate-400 mt-2 text-sm">Sign in to the FarmIT management system</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                autoCapitalize="none"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332] transition-all shadow-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Password</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full px-4 py-3 pr-11 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332] transition-all shadow-sm"
                />
                <button type="button" onClick={() => setShow(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <p className="text-sm text-red-700 font-medium">{error}</p>
              </motion.div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={cn(
                'w-full py-3.5 rounded-xl font-bold text-sm text-white transition-all shadow-lg shadow-[#1B4332]/20 mt-2',
                loading
                  ? 'bg-[#1B4332]/70 cursor-not-allowed'
                  : 'bg-[#1B4332] hover:bg-[#1B4332]/90 active:scale-[0.98]'
              )}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in…
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials hint */}
          <div className="mt-6 p-4 bg-slate-100 rounded-xl border border-slate-200">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Demo credentials</p>
            <div className="flex gap-4">
              <div>
                <p className="text-[10px] text-slate-400 uppercase">Username</p>
                <p className="text-sm font-bold text-slate-700 font-mono">admin</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase">Password</p>
                <p className="text-sm font-bold text-slate-700 font-mono">farmit2024</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
