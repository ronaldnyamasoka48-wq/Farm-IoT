import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard, Cpu, Users, Send, BarChart3, Settings2,
  Search, MapPin, TrendingUp, AlertTriangle, ShieldCheck,
  Thermometer, Droplets, Bell, CloudRain, Download, Zap,
  Plus, Leaf, CheckCircle2, ArrowUpRight, ArrowDownRight,
  Wifi, Battery, MoreHorizontal, X, Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';
import { DEMO_FARMERS, ANALYTICS_DATA } from '../lib/data';
import { api } from '../lib/api';

// ── Navigation config ─────────────────────────────────────────────────────────

const NAV = [
  { id: 'dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
  { id: 'nodes',      label: 'Sensor Nodes', icon: Cpu,      group: 'Farm Management' },
  { id: 'farmers',    label: 'Farmers',      icon: Users,    group: 'Farm Management' },
  { id: 'crops',      label: 'Maize Plots',  icon: Leaf,     group: 'Farm Management' },
  { id: 'broadcast',  label: 'Broadcast',    icon: Send,     group: 'Communications' },
  { id: 'analytics',  label: 'Analytics',    icon: BarChart3, group: 'Reports' },
  { id: 'settings',   label: 'Settings',     icon: Settings2, group: 'System' },
];

const GROUPS = ['Farm Management', 'Communications', 'Reports', 'System'];

// ── Shared atoms ──────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const map = {
    online:   'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning:  'bg-amber-50  text-amber-700  border-amber-200',
    offline:  'bg-red-50    text-red-700    border-red-200',
    active:   'bg-emerald-50 text-emerald-700 border-emerald-200',
    inactive: 'bg-slate-100 text-slate-500  border-slate-200',
    pending:  'bg-blue-50   text-blue-700   border-blue-200',
  };
  const dot = {
    online: 'bg-emerald-500', warning: 'bg-amber-500', offline: 'bg-red-500',
    active: 'bg-emerald-500', inactive: 'bg-slate-400', pending: 'bg-blue-500',
  };
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-semibold capitalize', map[status] ?? map.offline)}>
      <span className={cn('w-1.5 h-1.5 rounded-full', dot[status] ?? 'bg-slate-400')} />
      {status}
    </span>
  );
}

function BatteryBars({ level }) {
  return (
    <div className="flex items-end gap-0.5">
      {[1,2,3,4,5].map(i => (
        <div key={i} style={{ height: `${i * 2 + 4}px` }}
          className={cn('w-1.5 rounded-sm', i <= level
            ? level <= 1 ? 'bg-red-500' : level <= 2 ? 'bg-amber-500' : 'bg-emerald-500'
            : 'bg-slate-200')} />
      ))}
    </div>
  );
}

function SignalBars({ level }) {
  return (
    <div className="flex items-end gap-0.5">
      {[1,2,3,4,5].map(i => (
        <div key={i} style={{ height: `${i * 2 + 4}px` }}
          className={cn('w-1.5 rounded-sm', i <= level ? 'bg-blue-500' : 'bg-slate-200')} />
      ))}
    </div>
  );
}

function MoistureBar({ value }) {
  const color = value < 20 ? 'bg-red-500' : value < 40 ? 'bg-amber-500' : 'bg-emerald-500';
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden shrink-0">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
      <span className={cn('text-xs font-semibold tabular-nums', value < 20 ? 'text-red-600' : 'text-slate-600')}>{value}%</span>
    </div>
  );
}

function KpiCard({ label, value, sub, icon, accent, trend }) {
  const accents = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue:    'bg-blue-50    text-blue-600',
    violet:  'bg-violet-50  text-violet-600',
    amber:   'bg-amber-50   text-amber-600',
    rose:    'bg-rose-50    text-rose-600',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col items-center text-center gap-3">
      <div className="flex items-center justify-center w-full relative">
        <div className={cn('p-2.5 rounded-xl', accents[accent])}>
          {React.cloneElement(icon, { size: 17 })}
        </div>
        {trend && (
          <div className={cn('absolute right-0 flex items-center gap-0.5 text-xs font-semibold', trend === 'up' ? 'text-emerald-600' : 'text-red-500')}>
            {trend === 'up'
              ? <ArrowUpRight   className="w-3.5 h-3.5" />
              : <ArrowDownRight className="w-3.5 h-3.5" />}
            {trend === 'up' ? '+12%' : '-2%'}
          </div>
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-800 leading-none">{value}</p>
        <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold mt-1.5">{label}</p>
        {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── SVG Charts ────────────────────────────────────────────────────────────────

function LineChart({ values, labels, color, yMin, yMax, unit }) {
  const W = 400, H = 130, pL = 36, pB = 26, pT = 12, pR = 8;
  const dW = W - pL - pR, dH = H - pT - pB;
  const n = values.length, range = yMax - yMin || 1;
  const pts = values.map((v, i) => [pL + (i / (n - 1)) * dW, pT + (1 - (v - yMin) / range) * dH]);
  const polyline = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = [`${pL},${H - pB}`, ...pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`), `${W - pR},${H - pB}`].join(' ');
  const gid = `g${color.replace('#', '')}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0,.25,.5,.75,1].map((t, i) => {
        const y = pT + t * dH;
        const v = yMax - t * range;
        return <g key={i}>
          <line x1={pL} y1={y} x2={W - pR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
          <text x={pL - 4} y={y + 3.5} textAnchor="end" fontSize="8" fill="#94a3b8">{v.toFixed(0)}{unit}</text>
        </g>;
      })}
      {labels.map((l, i) => (
        <text key={i} x={pts[i][0]} y={H - pB + 14} textAnchor="middle" fontSize="8" fill="#94a3b8">{l}</text>
      ))}
      <polygon points={area} fill={`url(#${gid})`} />
      <polyline points={polyline} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" fill={color} stroke="white" strokeWidth="1.5" />)}
    </svg>
  );
}

function BarChart({ values, labels, color }) {
  const W = 400, H = 130, pL = 36, pB = 26, pT = 12, pR = 8;
  const dW = W - pL - pR, dH = H - pT - pB;
  const n = values.length, maxV = Math.max(...values, 1);
  const slotW = dW / n, barW = slotW * 0.6;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {[0,.5,1].map((t, i) => {
        const y = pT + (1 - t) * dH;
        return <g key={i}>
          <line x1={pL} y1={y} x2={W - pR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
          <text x={pL - 4} y={y + 3.5} textAnchor="end" fontSize="8" fill="#94a3b8">{(t * maxV).toFixed(0)}mm</text>
        </g>;
      })}
      {values.map((v, i) => {
        const x = pL + i * slotW + (slotW - barW) / 2;
        const barH = (v / maxV) * dH;
        const y = pT + dH - barH;
        return <g key={i}>
          {v > 0
            ? <rect x={x} y={y} width={barW} height={barH} rx="3" fill={color} opacity="0.85" />
            : <rect x={x} y={pT + dH - 2} width={barW} height={2} rx="1" fill="#e2e8f0" />}
          <text x={x + barW / 2} y={H - pB + 14} textAnchor="middle" fontSize="8" fill="#94a3b8">{labels[i]}</text>
        </g>;
      })}
    </svg>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

function SidebarItem({ item, active, onNavigate }) {
  const Icon = item.icon;
  const on = active === item.id;
  return (
    <button
      onClick={() => onNavigate(item.id)}
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-100 group relative',
        on
          ? 'bg-[#1B4332]/8 text-[#1B4332] font-semibold'
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
      )}
    >
      {on && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 bg-[#1B4332] rounded-full" />}
      <Icon className={cn('w-4 h-4 shrink-0', on ? 'text-[#1B4332]' : 'text-slate-400 group-hover:text-slate-600')} />
      <span>{item.label}</span>
    </button>
  );
}

function Sidebar({ active, onNavigate, nodes }) {
  const topItems  = NAV.filter(i => !i.group);
  const online    = nodes.filter(n => n.status === 'online').length;
  const hasAlerts = nodes.some(n => n.alerts?.length > 0);

  return (
    <aside className="w-56 shrink-0 bg-white border-r border-slate-200 flex flex-col overflow-y-auto">
      {/* Section header */}
      <div className="px-4 pt-5 pb-3">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Menu</p>
      </div>

      <nav className="flex-1 px-3 space-y-0.5">
        {topItems.map(item => <SidebarItem key={item.id} item={item} active={active} onNavigate={onNavigate} />)}

        {GROUPS.map(group => {
          const items = NAV.filter(i => i.group === group);
          if (!items.length) return null;
          return (
            <div key={group} className="pt-5">
              <p className="px-3 mb-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{group}</p>
              {items.map(item => <SidebarItem key={item.id} item={item} active={active} onNavigate={onNavigate} />)}
            </div>
          );
        })}
      </nav>

      {/* System status footer */}
      <div className="border-t border-slate-100 px-4 py-4 space-y-2">
        <div className="flex items-center gap-2">
          <span className={cn('w-2 h-2 rounded-full shrink-0', hasAlerts ? 'bg-amber-400' : 'bg-emerald-400')} />
          <span className="text-xs text-slate-500 font-medium">
            {hasAlerts ? 'Alerts active' : 'All systems normal'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Cpu className="w-3 h-3" />
          <span>{online}/{nodes.length} nodes online</span>
        </div>
      </div>
    </aside>
  );
}

// ── Page shell ────────────────────────────────────────────────────────────────

function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Card({ children, className, noPad }) {
  return (
    <div className={cn('bg-white rounded-xl border border-slate-200 shadow-sm', !noPad && 'p-5', className)}>
      {children}
    </div>
  );
}

function TableHeader({ children }) {
  return (
    <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
      {children}
    </div>
  );
}

function Th({ children, className }) {
  return <th className={cn('px-5 py-3 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap', className)}>{children}</th>;
}

function Td({ children, className }) {
  return <td className={cn('px-5 py-3.5 text-sm text-slate-700', className)}>{children}</td>;
}

function ActionBtn({ children, onClick, variant = 'default' }) {
  const styles = {
    default: 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50',
    primary: 'bg-[#1B4332] border-transparent text-white hover:bg-[#1B4332]/90 shadow-sm shadow-[#1B4332]/20',
  };
  return (
    <button onClick={onClick}
      className={cn('flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors', styles[variant])}>
      {children}
    </button>
  );
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────────

function DashboardSection({ nodes, announcements, crops }) {
  const online  = nodes.filter(n => n.status === 'online').length;
  const offline = nodes.filter(n => n.status === 'offline').length;
  const allAlerts = nodes.flatMap(n => (n.alerts ?? []).map(a => ({ ...a, nodeId: n.id, nodeName: n.name })));

  return (
    <div className="p-6 space-y-5 min-w-0">
      <PageHeader
        title="Dashboard"
        subtitle="Farm operations overview · Mashonaland East"
        action={
          <div className="flex items-center gap-2">
            <ActionBtn onClick={() => toast.success('Report generated (demo)')}><Download className="w-3.5 h-3.5" /> Export Report</ActionBtn>
          </div>
        }
      />

      {/* KPI row — 4 columns */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard label="Registered Farmers" value="1,240"              sub="+12 this month"           icon={<Users />}    accent="emerald" trend="up" />
        <KpiCard label="Land Managed"        value="5,600 Ha"           sub="Across 4 districts"        icon={<MapPin />}   accent="blue" />
        <KpiCard label="Active Nodes"        value={`${online} / ${nodes.length}`} sub={`${offline} offline`} icon={<Cpu />}     accent="violet" trend={offline > 0 ? 'down' : 'up'} />
        <KpiCard label="Yield Forecast"      value="12.5k T"            sub="2024/25 season"            icon={<TrendingUp />} accent="amber" trend="up" />
      </div>

      {/* Main content — 2/3 + 1/3 */}
      <div className="grid grid-cols-3 gap-4">

        {/* Network overview table (2/3) */}
        <Card noPad className="col-span-2 overflow-hidden">
          <TableHeader>
            <span className="text-sm font-semibold text-slate-700">Network Overview</span>
            <StatusBadge status={offline > 0 ? 'warning' : 'online'} />
          </TableHeader>
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <Th>Node</Th>
                <Th>Plot / Variety</Th>
                <Th>Status</Th>
                <Th>Temp</Th>
                <Th>pH</Th>
                <Th>Moisture</Th>
                <Th>Battery</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {nodes.map(node => (
                <tr key={node.id} className="hover:bg-slate-50/60 transition-colors">
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                        style={{ backgroundColor: { online: '#22c55e', warning: '#f59e0b', offline: '#ef4444' }[node.status] }}>
                        {node.id.slice(-2)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 text-xs">{node.id}</p>
                        <p className="text-[11px] text-slate-400">{node.name}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <p className="font-medium text-slate-700 text-xs">Plot {node.plot}</p>
                    <p className="text-[11px] text-slate-400">{node.crop}</p>
                  </Td>
                  <Td><StatusBadge status={node.status} /></Td>
                  <Td>
                    <div className="flex items-center gap-1">
                      <Thermometer className="w-3 h-3 text-orange-400 shrink-0" />
                      <span className="font-semibold text-xs">{node.readings?.temperature}°C</span>
                    </div>
                  </Td>
                  <Td>
                    <span className={cn('font-bold text-xs', 
                      (node.readings?.soil_ph < 5.5 || node.readings?.soil_ph > 7.5) ? 'text-red-500' : 'text-slate-600'
                    )}>
                      {node.readings?.soil_ph ?? '7.0'}
                    </span>
                  </Td>
                  <Td><MoistureBar value={node.readings?.soil_moisture ?? 0} /></Td>
                  <Td><BatteryBars level={node.battery} /></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* Right column (1/3) */}
        <div className="space-y-4">
          {/* Active alerts */}
          <div className="bg-[#1B4332] rounded-xl p-4 text-white space-y-2.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-semibold">Active Alerts</span>
              <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold">{allAlerts.length}</span>
            </div>
            {allAlerts.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-white/60 bg-white/10 rounded-lg px-3 py-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                All nodes nominal
              </div>
            ) : allAlerts.map((a, i) => (
              <div key={i} className="flex items-start gap-2.5 bg-white/10 rounded-lg px-3 py-2.5">
                <AlertTriangle className={cn('w-3.5 h-3.5 mt-0.5 shrink-0', a.type === 'error' ? 'text-red-400' : 'text-amber-400')} />
                <div className="min-w-0">
                  <p className="text-xs font-medium leading-snug">{a.message}</p>
                  <p className="text-[10px] text-white/40 mt-0.5">{a.nodeId}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Recent broadcasts */}
          <Card className="space-y-1">
            <p className="text-sm font-semibold text-slate-700 mb-3">Recent Broadcasts</p>
            {announcements.slice(0, 3).map((ann, i) => (
              <div key={i} className="flex items-start gap-2.5 py-2.5 border-b border-slate-50 last:border-0">
                <div className="p-1.5 bg-[#1B4332]/8 text-[#1B4332] rounded-lg shrink-0 mt-0.5">
                  <Bell className="w-3 h-3" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{ann.title}</p>
                  <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{ann.content}</p>
                </div>
              </div>
            ))}
          </Card>

          <Card className="space-y-2">
            <p className="text-sm font-semibold text-slate-700 mb-3">Maize Varieties</p>
            {[
              { crop: 'SC403 (Early)',    pct: 50, color: 'bg-emerald-500' },
              { crop: 'SC719 (Late)',     pct: 21, color: 'bg-amber-500'   },
              { crop: 'Pannar 53',        pct: 26, color: 'bg-violet-500'  },
              { crop: 'ZM521 (Drought)',  pct: 17, color: 'bg-orange-500'  },
            ].map(({ crop, pct, color }) => (
              <div key={crop} className="flex items-center gap-2.5">
                <span className="text-xs text-slate-500 w-24 truncate shrink-0">{crop}</span>
                <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
                </div>
                <span className="text-[11px] font-semibold text-slate-400 w-8 text-right shrink-0">{pct}%</span>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

// ── SENSOR NODES ──────────────────────────────────────────────────────────────

function NodesSection({ nodes }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => nodes.filter(n => {
    const q = search.toLowerCase();
    return (n.id.toLowerCase().includes(q) || n.name.toLowerCase().includes(q) || n.crop.toLowerCase().includes(q))
      && (filter === 'all' || n.status === filter);
  }), [nodes, search, filter]);

  const counts = {
    total:   nodes.length,
    online:  nodes.filter(n => n.status === 'online').length,
    warning: nodes.filter(n => n.status === 'warning').length,
    offline: nodes.filter(n => n.status === 'offline').length,
  };

  return (
    <div className="p-6 space-y-5">
      <PageHeader
        title="Sensor Nodes"
        subtitle={`${counts.total} nodes across ${[...new Set(nodes.map(n => n.plot))].length} plots`}
        action={<ActionBtn variant="primary" onClick={() => toast('Add node form — coming soon')}><Plus className="w-3.5 h-3.5" /> Add Node</ActionBtn>}
      />

      {/* Stat pills */}
      <div className="flex items-center gap-2">
        {[
          { label: 'Total',   count: counts.total,   cls: 'bg-white border-slate-200 text-slate-700' },
          { label: 'Online',  count: counts.online,  cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
          { label: 'Warning', count: counts.warning, cls: 'bg-amber-50 border-amber-200 text-amber-700' },
          { label: 'Offline', count: counts.offline, cls: 'bg-red-50 border-red-200 text-red-700' },
        ].map(({ label, count, cls }) => (
          <div key={label} className={cn('px-3.5 py-1.5 rounded-lg border text-xs font-semibold', cls)}>
            {count} {label}
          </div>
        ))}
      </div>

      <Card noPad className="overflow-hidden">
        {/* Toolbar */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-3 bg-white">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search nodes…"
              className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition-all w-52" />
          </div>
          <select value={filter} onChange={e => setFilter(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-slate-50 text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition-all font-medium">
            <option value="all">All Status</option>
            <option value="online">Online</option>
            <option value="warning">Warning</option>
            <option value="offline">Offline</option>
          </select>
          <div className="ml-auto">
            <ActionBtn onClick={() => toast.success('Exported')}><Download className="w-3.5 h-3.5" /> Export</ActionBtn>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <Th>Node</Th>
                <Th>Plot / Variety</Th>
                <Th>Status</Th>
                <Th>Temperature</Th>
                <Th>pH Level</Th>
                <Th>Humidity</Th>
                <Th>Soil Moisture</Th>
                <Th>Battery</Th>
                <Th>Signal</Th>
                <Th>Alerts</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="px-5 py-16 text-center text-sm text-slate-400">No nodes match your search.</td></tr>
              )}
              {filtered.map(node => (
                <tr key={node.id} className="hover:bg-slate-50/60 transition-colors">
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg text-white text-xs font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: { online: '#22c55e', warning: '#f59e0b', offline: '#ef4444' }[node.status] }}>
                        {node.id.slice(-2)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800">{node.id}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{node.name}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <p className="font-medium text-slate-700">Plot {node.plot}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{node.crop}</p>
                  </Td>
                  <Td><StatusBadge status={node.status} /></Td>
                  <Td>
                    <div className="flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span className="font-semibold">{node.readings?.temperature}°C</span>
                    </div>
                  </Td>
                  <Td>
                    <span className={cn('font-bold', 
                      (node.readings?.soil_ph < 5.5 || node.readings?.soil_ph > 7.5) ? 'text-red-500' : 'text-slate-700'
                    )}>
                      {node.readings?.soil_ph ?? '7.0'}
                    </span>
                  </Td>
                  <Td className="font-semibold">{node.readings?.humidity}%</Td>
                  <Td><MoistureBar value={node.readings?.soil_moisture ?? 0} /></Td>
                  <Td><BatteryBars level={node.battery} /></Td>
                  <Td><SignalBars  level={node.signal}  /></Td>
                  <Td>
                    {(node.alerts?.length ?? 0) > 0 ? (
                      <span className="inline-flex items-center gap-1 bg-red-50 border border-red-200 text-red-600 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                        <AlertTriangle className="w-3 h-3" />{node.alerts.length}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-600 text-[11px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />Clear
                      </span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <span className="text-xs text-slate-400">Showing {filtered.length} of {nodes.length} nodes</span>
          <span className="text-xs text-slate-400">Auto-refreshes every 30 s</span>
        </div>
      </Card>
    </div>
  );
}

// ── FARMERS ───────────────────────────────────────────────────────────────────

function FarmersSection() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() =>
    DEMO_FARMERS.filter(f =>
      (f.name.toLowerCase().includes(search.toLowerCase()) || f.district.toLowerCase().includes(search.toLowerCase()))
      && (filter === 'all' || f.status === filter)
    ), [search, filter]);

  return (
    <div className="p-6 space-y-5">
      <PageHeader
        title="Farmers"
        subtitle={`${DEMO_FARMERS.length} registered farmers across Zimbabwe`}
        action={<ActionBtn variant="primary" onClick={() => toast('Add farmer form — coming soon')}><Plus className="w-3.5 h-3.5" /> Add Farmer</ActionBtn>}
      />

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { l: 'Registered', v: DEMO_FARMERS.length,                                      accent: 'blue' },
          { l: 'Active',     v: DEMO_FARMERS.filter(f => f.status === 'active').length,    accent: 'emerald' },
          { l: 'Inactive',   v: DEMO_FARMERS.filter(f => f.status === 'inactive').length,  accent: 'rose' },
          { l: 'Total Land', v: `${DEMO_FARMERS.reduce((s, f) => s + parseFloat(f.land), 0).toFixed(1)} Ha`, accent: 'amber' },
        ].map(({ l, v, accent }) => (
          <KpiCard key={l} label={l} value={v} icon={<Users />} accent={accent} />
        ))}
      </div>

      <Card noPad className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or district…"
              className="pl-8 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition-all w-64" />
          </div>
          <select value={filter} onChange={e => setFilter(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-slate-50 text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 transition-all font-medium">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <div className="ml-auto">
            <ActionBtn onClick={() => toast.success('Exported')}><Download className="w-3.5 h-3.5" /> Export</ActionBtn>
          </div>
        </div>

        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <Th>Farmer</Th>
              <Th>District</Th>
              <Th>Plots</Th>
              <Th>Land (Ha)</Th>
              <Th>Maize Varieties</Th>
              <Th>Status</Th>
              <Th></Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(f => (
              <tr key={f.id} className="hover:bg-slate-50/60 transition-colors">
                <Td>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#1B4332]/10 text-[#1B4332] flex items-center justify-center text-xs font-bold shrink-0">
                      {f.name.split(' ').map(w => w[0]).join('')}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{f.name}</p>
                      <p className="text-xs text-slate-400">{f.id}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {f.district}
                  </div>
                </Td>
                <Td className="font-semibold">{f.plots}</Td>
                <Td className="font-semibold">{f.land}</Td>
                <Td>
                  <div className="flex gap-1.5 flex-wrap">
                    {f.crops.map(c => (
                      <span key={c} className="px-2 py-0.5 bg-[#1B4332]/8 text-[#1B4332] text-[11px] font-semibold rounded-full border border-[#1B4332]/15">{c}</span>
                    ))}
                  </div>
                </Td>
                <Td><StatusBadge status={f.status} /></Td>
                <Td>
                  <button onClick={() => toast(`Viewing ${f.name} (demo)`)}
                    className="text-[11px] font-semibold text-[#1B4332] hover:underline">View</button>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
          <span className="text-xs text-slate-400">Showing {filtered.length} of {DEMO_FARMERS.length} farmers</span>
        </div>
      </Card>
    </div>
  );
}

// ── CROPS ─────────────────────────────────────────────────────────────────────

function CropsSection({ crops }) {
  return (
    <div className="p-6 space-y-5">
      <PageHeader
        title="Maize Plots"
        subtitle={`${crops.length} registered maize plots`}
        action={<ActionBtn variant="primary" onClick={() => toast('Add plot — use the farmer app')}><Plus className="w-3.5 h-3.5" /> Register Plot</ActionBtn>}
      />
      <Card noPad className="overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <Th>#</Th>
              <Th>Maize Variety</Th>
              <Th>Plot</Th>
              <Th>Sensor</Th>
              <Th>Size (Ha)</Th>
              <Th>Planted</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {crops.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-16 text-center text-sm text-slate-400">No maize plots registered yet.</td></tr>
            )}
            {crops.map((c, i) => (
              <tr key={c.id ?? i} className="hover:bg-slate-50/60 transition-colors">
                <Td className="text-slate-400 tabular-nums w-10">{i + 1}</Td>
                <Td>
                  <p className="font-semibold text-slate-800">{c.type}</p>
                  <p className="text-xs text-slate-400">{c.variety}</p>
                </Td>
                <Td>
                  <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-full">Plot {c.plot}</span>
                </Td>
                <Td className="font-mono text-xs text-slate-500">{c.sensor_id ?? c.sensorId}</Td>
                <Td className="font-semibold">{c.size} Ha</Td>
                <Td className="text-slate-500">{c.planted_date ?? c.plantedDate}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ── BROADCAST ─────────────────────────────────────────────────────────────────

function BroadcastSection({ announcements, news }) {
  const [annTitle, setAnnTitle]   = useState('');
  const [annContent, setAnnContent] = useState('');
  const [wxTitle, setWxTitle]     = useState('');
  const [wxContent, setWxContent] = useState('');
  const [sending, setSending]     = useState(false);

  const inputCls = 'w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition-all placeholder:text-slate-400';

  const sendAnnouncement = async (e) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return toast.error('Fill in both fields');
    setSending(true);
    const res = await api.postAnnouncement({ title: annTitle, content: annContent });
    setSending(false);
    if (res) { toast.success('Announcement sent to all farmers'); setAnnTitle(''); setAnnContent(''); }
    else toast.error('Failed — check XAMPP is running');
  };

  const sendWeather = async (e) => {
    e.preventDefault();
    if (!wxTitle.trim() || !wxContent.trim()) return toast.error('Fill in both fields');
    const res = await api.postWeather({ title: wxTitle, content: wxContent });
    if (res) { toast.success('Weather alert posted'); setWxTitle(''); setWxContent(''); }
    else toast.error('Failed — check XAMPP is running');
  };

  const all = [...announcements.map(a => ({ ...a, kind: 'ann' })), ...news.map(n => ({ ...n, kind: 'wx' }))];

  return (
    <div className="p-6 space-y-5">
      <PageHeader title="Broadcast" subtitle="Send announcements and weather alerts to all registered farmers" />

      <div className="grid grid-cols-3 gap-5">
        {/* Forms col (2/3) */}
        <div className="col-span-2 space-y-4">
          {/* Announcement */}
          <Card>
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-[#1B4332]/8 text-[#1B4332] rounded-xl"><Bell className="w-4.5 h-4.5" /></div>
              <div>
                <h2 className="font-semibold text-slate-800">New Announcement</h2>
                <p className="text-xs text-slate-400">Broadcast to all 1,240 registered farmers</p>
              </div>
            </div>
            <form onSubmit={sendAnnouncement} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Title</label>
                <input value={annTitle} onChange={e => setAnnTitle(e.target.value)} className={inputCls} placeholder="Announcement title" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">Message</label>
                <textarea value={annContent} onChange={e => setAnnContent(e.target.value)}
                  className={cn(inputCls, 'h-28 resize-none')} placeholder="Message content…" />
              </div>
              <button type="submit" disabled={sending}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#1B4332] text-white text-sm font-semibold rounded-lg hover:bg-[#1B4332]/90 disabled:opacity-60 transition-colors shadow-sm shadow-[#1B4332]/20">
                <Send className="w-3.5 h-3.5" />
                {sending ? 'Sending…' : 'Send Announcement'}
              </button>
            </form>
          </Card>

          {/* Weather alert */}
          <Card className="bg-amber-50 border-amber-200">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-amber-200 text-amber-800 rounded-xl"><CloudRain className="w-4.5 h-4.5" /></div>
              <div>
                <h2 className="font-semibold text-amber-900">Post Weather Alert</h2>
                <p className="text-xs text-amber-600">Forecast or severe weather warning</p>
              </div>
            </div>
            <form onSubmit={sendWeather} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-amber-700 uppercase tracking-wider mb-1.5">Region / Event</label>
                <input value={wxTitle} onChange={e => setWxTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-amber-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all placeholder:text-amber-400"
                  placeholder="e.g. Mashonaland East – Heavy Rain" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-amber-700 uppercase tracking-wider mb-1.5">Forecast Details</label>
                <textarea value={wxContent} onChange={e => setWxContent(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-amber-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all h-24 resize-none placeholder:text-amber-400"
                  placeholder="Forecast details…" />
              </div>
              <button type="submit" className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 text-white text-sm font-semibold rounded-lg hover:bg-amber-700 transition-colors">
                <CloudRain className="w-3.5 h-3.5" /> Post Weather Report
              </button>
            </form>
          </Card>
        </div>

        {/* History col (1/3) */}
        <Card className="h-fit space-y-1">
          <p className="text-sm font-semibold text-slate-700 mb-3">Broadcast History</p>
          {all.length === 0 && <p className="text-sm text-slate-400">No broadcasts yet.</p>}
          {all.map((item, i) => (
            <div key={i} className="flex items-start gap-2.5 py-3 border-b border-slate-50 last:border-0">
              <div className={cn('p-1.5 rounded-lg shrink-0 mt-0.5', item.kind === 'ann' ? 'bg-[#1B4332]/8 text-[#1B4332]' : 'bg-amber-100 text-amber-700')}>
                {item.kind === 'ann' ? <Bell className="w-3 h-3" /> : <CloudRain className="w-3 h-3" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{item.title}</p>
                <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">{item.content}</p>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ── ANALYTICS ─────────────────────────────────────────────────────────────────

function AnalyticsSection() {
  const [period, setPeriod] = useState('7D');

  const summaryCards = [
    { label: 'Avg Temperature', value: '28.4°C', sub: '↑ +1.2° vs last week', color: 'text-orange-600',  bg: 'bg-orange-50',  icon: <Thermometer className="w-4 h-4" /> },
    { label: 'Avg Soil Moisture',value: '41%',    sub: '↑ +3% vs last week',  color: 'text-blue-600',    bg: 'bg-blue-50',    icon: <Droplets    className="w-4 h-4" /> },
    { label: 'Total Rainfall',   value: '24mm',   sub: 'This week',           color: 'text-indigo-600',  bg: 'bg-indigo-50',  icon: <CloudRain   className="w-4 h-4" /> },
    { label: 'Crop Health Score',value: '82/100', sub: 'Good condition',      color: 'text-emerald-600', bg: 'bg-emerald-50', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <div className="p-6 space-y-5">
      <PageHeader
        title="Analytics"
        subtitle="Farm performance metrics and environmental trends"
        action={
          <div className="flex items-center gap-2">
            <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
              {['7D','30D','3M'].map(p => (
                <button key={p} onClick={() => setPeriod(p)}
                  className={cn('px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    period === p ? 'bg-[#1B4332] text-white' : 'text-slate-500 hover:bg-slate-50')}>
                  {p}
                </button>
              ))}
            </div>
            <ActionBtn onClick={() => toast.success('Exporting…')}><Download className="w-3.5 h-3.5" /> Export</ActionBtn>
          </div>
        }
      />

      {/* Summary row */}
      <div className="grid grid-cols-4 gap-4">
        {summaryCards.map(({ label, value, sub, color, bg, icon }) => (
          <Card key={label} className="flex items-start gap-3">
            <div className={cn('p-2.5 rounded-xl shrink-0', bg, color)}>{icon}</div>
            <div>
              <p className="text-xl font-bold text-slate-800">{value}</p>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">{label}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Charts 2×2 */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Temperature (°C)</h3>
            <div className="flex items-center gap-1.5"><div className="w-3 h-0.5 rounded bg-orange-500" /><span className="text-xs text-slate-400">Daily avg</span></div>
          </div>
          <LineChart values={ANALYTICS_DATA.temperature} labels={ANALYTICS_DATA.labels} color="#f97316" yMin={24} yMax={33} unit="°" />
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Soil Moisture (%)</h3>
            <div className="flex items-center gap-1.5"><div className="w-3 h-0.5 rounded bg-blue-500" /><span className="text-xs text-slate-400">Avg across plots</span></div>
          </div>
          <LineChart values={ANALYTICS_DATA.soilMoisture} labels={ANALYTICS_DATA.labels} color="#3b82f6" yMin={30} yMax={50} unit="%" />
        </Card>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Rainfall (mm)</h3>
            <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-indigo-500 opacity-85" /><span className="text-xs text-slate-400">Daily total</span></div>
          </div>
          <BarChart values={ANALYTICS_DATA.rainfall} labels={ANALYTICS_DATA.labels} color="#6366f1" />
        </Card>
        <Card>
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Variety Distribution</h3>
          <div className="space-y-3">
            {[
              { crop: 'Maize (SC403)', ha: 3.5, pct: 50, color: 'bg-emerald-500' },
              { crop: 'Tobacco',       ha: 1.5, pct: 21, color: 'bg-amber-500'   },
              { crop: 'Millet',        ha: 1.8, pct: 26, color: 'bg-violet-500'  },
              { crop: 'Sorghum',       ha: 1.2, pct: 17, color: 'bg-orange-500'  },
            ].map(({ crop, ha, pct, color }) => (
              <div key={crop} className="flex items-center gap-3">
                <span className="text-xs text-slate-600 font-medium w-28 truncate">{crop}</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={cn('h-full rounded-full', color)} style={{ width: `${pct}%` }} />
                </div>
                <span className="text-xs font-semibold text-slate-500 w-10 text-right">{ha} Ha</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── SETTINGS ──────────────────────────────────────────────────────────────────

function SettingsSection() {
  const [vals, setVals] = useState({ soilLow: 20, soilHigh: 80, tempHigh: 35, humLow: 40, humHigh: 85 });
  const set = (k, v) => setVals(p => ({ ...p, [k]: Number(v) }));

  const thresholds = [
    { key: 'soilLow',  label: 'Soil Moisture Min',  unit: '%',  desc: 'Triggers irrigation alert' },
    { key: 'soilHigh', label: 'Soil Moisture Max',  unit: '%',  desc: 'Triggers drainage alert' },
    { key: 'tempHigh', label: 'Temperature Max',     unit: '°C', desc: 'Triggers heat stress alert' },
    { key: 'humLow',   label: 'Humidity Min',        unit: '%',  desc: 'Triggers dryness warning' },
    { key: 'humHigh',  label: 'Humidity Max',        unit: '%',  desc: 'Triggers fungal risk alert' },
  ];

  const notifications = [
    { label: 'SMS Alerts',          desc: 'Text message to registered farmers',  on: true },
    { label: 'In-App Push',         desc: 'Push via mobile companion app',       on: true },
    { label: 'Email Reports',       desc: 'Weekly agronomic summary',            on: false },
    { label: 'WhatsApp Broadcast',  desc: 'Via registered broadcast list',       on: false },
  ];

  return (
    <div className="p-6 space-y-5">
      <PageHeader title="Settings" subtitle="System configuration, alert thresholds, and notification preferences" />

      <div className="grid grid-cols-3 gap-5">
        {/* Thresholds (2/3) */}
        <div className="col-span-2 space-y-4">
          <Card>
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl"><Zap className="w-4 h-4" /></div>
              <div>
                <h2 className="font-semibold text-slate-800">Alert Thresholds</h2>
                <p className="text-xs text-slate-400">Triggers for automated node notifications</p>
              </div>
            </div>
            <div className="space-y-0 divide-y divide-slate-50">
              {thresholds.map(({ key, label, unit, desc }) => (
                <div key={key} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-slate-700">{label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input type="number" value={vals[key]} onChange={e => set(key, e.target.value)}
                      className="w-20 px-3 py-1.5 text-sm text-center border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20 focus:border-[#1B4332] transition-all font-semibold" />
                    <span className="text-xs text-slate-400 w-6 font-medium">{unit}</span>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => toast.success('Thresholds saved')}
              className="mt-5 px-5 py-2.5 bg-[#1B4332] text-white text-sm font-semibold rounded-lg hover:bg-[#1B4332]/90 transition-colors shadow-sm shadow-[#1B4332]/20">
              Save Thresholds
            </button>
          </Card>

          {/* Danger zone */}
          <div className="bg-red-50 rounded-xl border border-red-200 p-5">
            <h3 className="text-sm font-semibold text-red-700 mb-3">Danger Zone</h3>
            <div className="flex gap-3">
              <button onClick={() => toast.error('Disabled in demo mode')}
                className="px-4 py-2 border border-red-300 text-red-600 text-sm font-semibold rounded-lg hover:bg-red-100 transition-colors">
                Reset Node Data
              </button>
              <button onClick={() => toast.error('Disabled in demo mode')}
                className="px-4 py-2 border border-red-300 text-red-600 text-sm font-semibold rounded-lg hover:bg-red-100 transition-colors">
                Clear Farmer Registry
              </button>
            </div>
          </div>
        </div>

        {/* Notifications (1/3) */}
        <Card className="h-fit">
          <h2 className="font-semibold text-slate-800 mb-4">Notification Channels</h2>
          <div className="space-y-0 divide-y divide-slate-50">
            {notifications.map(({ label, desc, on }) => (
              <div key={label} className="flex items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-700">{label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                </div>
                <button onClick={() => toast.success(`${label} toggled (demo)`)}
                  className={cn('w-10 h-5.5 rounded-full relative shrink-0 transition-colors', on ? 'bg-[#1B4332]' : 'bg-slate-200')}
                  style={{ minWidth: 40, height: 22 }}>
                  <div className={cn('absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all', on ? 'left-[22px]' : 'left-0.5')} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── Main AdminView ────────────────────────────────────────────────────────────

export default function AdminView({ nodes, crops, announcements, news, session }) {
  const [active, setActive] = useState('dashboard');

  return (
    <div className="flex h-full">
      <Sidebar active={active} onNavigate={setActive} nodes={nodes} />

      <main className="flex-1 overflow-y-auto bg-slate-50 min-w-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            {active === 'dashboard' && <DashboardSection nodes={nodes} announcements={announcements} crops={crops} />}
            {active === 'nodes'     && <NodesSection     nodes={nodes} />}
            {active === 'farmers'   && <FarmersSection />}
            {active === 'crops'     && <CropsSection     crops={crops} />}
            {active === 'broadcast' && <BroadcastSection announcements={announcements} news={news} />}
            {active === 'analytics' && <AnalyticsSection />}
            {active === 'settings'  && <SettingsSection />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
