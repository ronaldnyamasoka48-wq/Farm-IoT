import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Thermometer, Droplets, Wind, CloudRain,
  Battery, Wifi, AlertTriangle, CheckCircle2, X, Leaf
} from 'lucide-react';
import { cn } from '../lib/utils';

const STATUS_COLOR = { online: '#22c55e', warning: '#f59e0b', offline: '#ef4444' };
const STATUS_RING  = { online: '#bbf7d0', warning: '#fde68a', offline: '#fecaca' };

const PLOT = {
  A: { fill: '#f0fdf4', stroke: '#86efac', label: '#15803d', name: 'Maize SC403 · 2.0 Ha' },
  B: { fill: '#fffbeb', stroke: '#fcd34d', label: '#92400e', name: 'Maize SC719 · 1.5 Ha' },
  C: { fill: '#f5f3ff', stroke: '#c4b5fd', label: '#4c1d95', name: 'Maize Pannar 53 · 1.8 Ha' },
  D: { fill: '#fff7ed', stroke: '#fdba74', label: '#7c2d12', name: 'Maize ZM521 · 1.2 Ha' },
};

function BatteryBars({ level }) {
  return (
    <div className="flex items-end gap-0.5">
      {[1,2,3,4,5].map(i => (
        <div key={i} className={cn('w-1.5 rounded-sm',
          i <= level
            ? level <= 1 ? 'bg-red-500' : level <= 2 ? 'bg-amber-500' : 'bg-emerald-500'
            : 'bg-slate-200'
        )} style={{ height: `${i * 2 + 4}px` }} />
      ))}
    </div>
  );
}

function SignalBars({ level }) {
  return (
    <div className="flex items-end gap-0.5">
      {[1,2,3,4,5].map(i => (
        <div key={i} className={cn('w-1.5 rounded-sm', i <= level ? 'bg-blue-500' : 'bg-slate-200')}
          style={{ height: `${i * 2 + 4}px` }} />
      ))}
    </div>
  );
}

function NodeDetail({ node, onClose }) {
  const r = node.readings;
  const readings = [
    { icon: <Thermometer className="w-4 h-4 text-orange-500" />, label: 'Temperature', value: `${r.temperature}°C`, bg: 'bg-orange-50', warn: r.temperature > 30 },
    { icon: <Leaf className="w-4 h-4 text-emerald-500" />,      label: 'Soil pH',     value: `${r.soil_ph ?? '7.0'}`, bg: 'bg-emerald-50',warn: r.soil_ph < 5.5 || r.soil_ph > 7.5 },
    { icon: <Droplets className="w-4 h-4 text-blue-500" />,     label: 'Soil Moisture',value: `${r.soil_moisture}%`,bg: 'bg-blue-50',   warn: r.soil_moisture < 20 },
    { icon: <CloudRain className="w-4 h-4 text-indigo-500" />,  label: 'Rain Status',  value: r.rain_status,         bg: 'bg-indigo-50', warn: false },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      className="rounded-xl border border-slate-200 shadow-md bg-white overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold"
            style={{ backgroundColor: STATUS_COLOR[node.status] }}>
            {node.id.slice(-2)}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">{node.name}</p>
            <p className="text-xs text-slate-400">{node.id} · Plot {node.plot} · {node.crop}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
          <X className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-4 px-4 py-2 bg-slate-50 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <div className={cn('w-2 h-2 rounded-full', node.status === 'warning' && 'animate-pulse')}
            style={{ backgroundColor: STATUS_COLOR[node.status] }} />
          <span className="text-xs font-semibold capitalize" style={{ color: STATUS_COLOR[node.status] }}>
            {node.status}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Battery className="w-3 h-3 text-slate-400" />
          <BatteryBars level={node.battery} />
        </div>
        <div className="flex items-center gap-1.5">
          <Wifi className="w-3 h-3 text-slate-400" />
          <SignalBars level={node.signal} />
        </div>
        <span className="ml-auto text-[10px] text-slate-400 font-medium">Updated 2 min ago</span>
      </div>

      {/* Readings grid */}
      <div className="grid grid-cols-2 gap-2 p-4">
        {readings.map(({ icon, label, value, bg, warn }) => (
          <div key={label} className={cn('p-3 rounded-xl', bg)}>
            <div className="flex items-center gap-1.5 mb-1.5">
              {icon}
              {warn && <AlertTriangle className="w-3 h-3 text-red-500 ml-auto" />}
            </div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">{label}</p>
            <p className="text-lg font-bold text-slate-800 leading-tight">{value}</p>
          </div>
        ))}
      </div>

      {/* Soil moisture bar */}
      <div className="px-4 pb-3">
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>Soil Moisture Level</span>
          <span className={cn(r.soil_moisture < 20 ? 'text-red-500 font-semibold' : '')}>
            {r.soil_moisture}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all',
              r.soil_moisture < 20 ? 'bg-red-500' : r.soil_moisture < 40 ? 'bg-amber-500' : 'bg-emerald-500'
            )}
            style={{ width: `${Math.min(r.soil_moisture, 100)}%` }}
          />
        </div>
      </div>

      {/* Alerts */}
      <div className="px-4 pb-4 space-y-1.5">
        {node.alerts.length > 0 ? (
          node.alerts.map((alert, i) => (
            <div key={i} className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border-l-4',
              alert.type === 'error'
                ? 'bg-red-50 text-red-700 border-red-500'
                : 'bg-amber-50 text-amber-700 border-amber-500'
            )}>
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {alert.message}
            </div>
          ))
        ) : (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            All systems normal
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function FarmMap({ nodes }) {
  const [selectedId, setSelectedId] = useState(null);
  const selectedNode = nodes.find(n => n.id === selectedId) ?? null;
  const toggle = (id) => setSelectedId(prev => (prev === id ? null : id));

  const totalAlerts = nodes.reduce((s, n) => s + n.alerts.length, 0);
  const onlineCount = nodes.filter(n => n.status === 'online').length;

  return (
    <div className="space-y-3">
      {/* Summary chips */}
      <div className="flex gap-2">
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm p-3 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-slate-700">{onlineCount}/{nodes.length} Online</span>
        </div>
        {totalAlerts > 0 && (
          <div className="flex-1 bg-amber-50 rounded-xl border border-amber-200 p-3 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-xs font-semibold text-amber-700">{totalAlerts} Alert{totalAlerts !== 1 ? 's' : ''}</span>
          </div>
        )}
      </div>

      {/* SVG Map */}
      <div className="rounded-xl border border-slate-200 shadow-sm overflow-hidden bg-white">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Field Sensor Network</h3>
            <p className="text-xs text-slate-400">Tap a node to view live readings</p>
          </div>
          <div className="flex items-center gap-3">
            {Object.entries({ online: '#22c55e', warning: '#f59e0b', offline: '#ef4444' }).map(([k, c]) => (
              <div key={k} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />
                <span className="text-[10px] text-slate-400 font-semibold capitalize hidden sm:block">{k}</span>
              </div>
            ))}
          </div>
        </div>

        <svg viewBox="0 0 400 300" className="w-full" preserveAspectRatio="xMidYMid meet">
          <defs>
            <pattern id="cropRows" patternUnits="userSpaceOnUse" width="12" height="6">
              <line x1="0" y1="3" x2="400" y2="3" stroke="rgba(0,0,0,0.04)" strokeWidth="1" />
            </pattern>
            <filter id="nodeShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.25" />
            </filter>
          </defs>

          {/* Field background */}
          <rect width="400" height="300" fill="#f8fafc" />

          {/* Plot A – top left */}
          <rect x="2" y="2" width="176" height="126" rx="6" fill={PLOT.A.fill} stroke={PLOT.A.stroke} strokeWidth="1.5" />
          <rect x="2" y="2" width="176" height="126" rx="6" fill="url(#cropRows)" />
          <text x="12" y="18" fill={PLOT.A.label} fontSize="9" fontWeight="700" fontFamily="system-ui,sans-serif">PLOT A</text>
          <text x="12" y="29" fill={PLOT.A.label} fontSize="7" fontFamily="system-ui,sans-serif" opacity="0.75">{PLOT.A.name}</text>

          {/* Plot B – top right */}
          <rect x="222" y="2" width="176" height="126" rx="6" fill={PLOT.B.fill} stroke={PLOT.B.stroke} strokeWidth="1.5" />
          <rect x="222" y="2" width="176" height="126" rx="6" fill="url(#cropRows)" />
          <text x="232" y="18" fill={PLOT.B.label} fontSize="9" fontWeight="700" fontFamily="system-ui,sans-serif">PLOT B</text>
          <text x="232" y="29" fill={PLOT.B.label} fontSize="7" fontFamily="system-ui,sans-serif" opacity="0.75">{PLOT.B.name}</text>

          {/* Plot C – bottom right */}
          <rect x="222" y="172" width="176" height="126" rx="6" fill={PLOT.C.fill} stroke={PLOT.C.stroke} strokeWidth="1.5" />
          <rect x="222" y="172" width="176" height="126" rx="6" fill="url(#cropRows)" />
          <text x="232" y="188" fill={PLOT.C.label} fontSize="9" fontWeight="700" fontFamily="system-ui,sans-serif">PLOT C</text>
          <text x="232" y="199" fill={PLOT.C.label} fontSize="7" fontFamily="system-ui,sans-serif" opacity="0.75">{PLOT.C.name}</text>

          {/* Plot D – bottom left */}
          <rect x="2" y="172" width="176" height="126" rx="6" fill={PLOT.D.fill} stroke={PLOT.D.stroke} strokeWidth="1.5" />
          <rect x="2" y="172" width="176" height="126" rx="6" fill="url(#cropRows)" />
          <text x="12" y="188" fill={PLOT.D.label} fontSize="9" fontWeight="700" fontFamily="system-ui,sans-serif">PLOT D</text>
          <text x="12" y="199" fill={PLOT.D.label} fontSize="7" fontFamily="system-ui,sans-serif" opacity="0.75">{PLOT.D.name}</text>

          {/* Roads */}
          <rect x="180" y="0" width="40" height="300" fill="#e2e8f0" />
          <rect x="0" y="130" width="400" height="40" fill="#e2e8f0" />
          <rect x="180" y="130" width="40" height="40" fill="#cbd5e1" />

          {/* Road centre dashes */}
          <line x1="200" y1="2"   x2="200" y2="128" stroke="#94a3b8" strokeWidth="1" strokeDasharray="6,4" opacity="0.5" />
          <line x1="200" y1="172" x2="200" y2="298" stroke="#94a3b8" strokeWidth="1" strokeDasharray="6,4" opacity="0.5" />
          <line x1="2"   y1="150" x2="178" y2="150" stroke="#94a3b8" strokeWidth="1" strokeDasharray="6,4" opacity="0.5" />
          <line x1="222" y1="150" x2="398" y2="150" stroke="#94a3b8" strokeWidth="1" strokeDasharray="6,4" opacity="0.5" />

          {/* Signal lines: gateway → nodes */}
          {nodes.map(node => (
            <line key={`line-${node.id}`}
              x1={200} y1={150} x2={node.x} y2={node.y}
              stroke={STATUS_COLOR[node.status]}
              strokeWidth="0.8" strokeDasharray="3,3" opacity="0.4"
            />
          ))}

          {/* Gateway */}
          <circle cx="200" cy="150" r="11" fill="#1B4332" stroke="white" strokeWidth="2.5" filter="url(#nodeShadow)" />
          <text x="200" y="154" textAnchor="middle" fill="white" fontSize="8" fontWeight="700" fontFamily="system-ui,sans-serif">GW</text>

          {/* Sensor nodes */}
          {nodes.map(node => {
            const sel = selectedId === node.id;
            const c = STATUS_COLOR[node.status];
            const ring = STATUS_RING[node.status];
            return (
              <g key={node.id} onClick={() => toggle(node.id)} style={{ cursor: 'pointer' }}>
                {/* Pulse ring — CSS animate-pulse works on SVG */}
                {node.status !== 'offline' && (
                  <circle cx={node.x} cy={node.y} r="15" fill={ring} className="animate-pulse" />
                )}
                {/* Selection ring */}
                {sel && (
                  <circle cx={node.x} cy={node.y} r="13" fill="none" stroke={c} strokeWidth="2.5" opacity="0.8" />
                )}
                {/* Body */}
                <circle cx={node.x} cy={node.y} r="8" fill={c} stroke="white" strokeWidth="2.5" filter="url(#nodeShadow)" />
                {/* Alert dot */}
                {node.alerts.length > 0 && (
                  <circle cx={node.x + 6} cy={node.y - 6} r="3.5" fill="#f59e0b" stroke="white" strokeWidth="1.5" />
                )}
                {/* Label */}
                <text x={node.x} y={node.y + 21} textAnchor="middle" fill="#475569"
                  fontSize="7.5" fontWeight="600" fontFamily="system-ui,sans-serif">
                  {node.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Node chip row */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {nodes.map(node => (
          <button key={node.id} onClick={() => toggle(node.id)}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all shrink-0',
              selectedId === node.id
                ? 'border-primary bg-primary/5 text-primary shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            )}
          >
            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLOR[node.status] }} />
            {node.id}
            {node.alerts.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] flex items-center justify-center">
                {node.alerts.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Node detail panel */}
      <AnimatePresence>
        {selectedNode && (
          <NodeDetail key={selectedNode.id} node={selectedNode} onClose={() => setSelectedId(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
