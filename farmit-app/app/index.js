/**
 * FarmIT Zimbabwe – Mobile App (Expo SDK 54)
 * Firebase removed. Uses XAMPP PHP API + AsyncStorage cache.
 * Update API_BASE to your machine's LAN IP for physical device testing.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView,
  SafeAreaView, StatusBar, ActivityIndicator, Dimensions,
  TextInput, Modal, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import Svg, { Rect, Circle, Line, Text as SvgText, G } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LayoutDashboard, Map, User, Plus, ShieldCheck,
  Thermometer, Droplets, Wind, CloudRain, Cpu,
  AlertTriangle, Bell, Battery, Wifi, RefreshCw,
  X, Send, MapPin, Leaf, ChevronRight, Sparkles,
} from 'lucide-react-native';
import { format } from 'date-fns';

const { width: SW } = Dimensions.get('window');

// ── Palette ───────────────────────────────────────────────────────────────────
const C = {
  primary: '#1B4332', accent: '#22C55E',
  bg: '#F8FAFC', white: '#FFFFFF', border: '#E2E8F0',
  slate100: '#F1F5F9', slate200: '#E2E8F0',
  slate400: '#94A3B8', slate500: '#64748B',
  slate700: '#334155', slate800: '#1E293B',
  red50: '#FEF2F2',   red500: '#EF4444',
  amber50: '#FFFBEB', amber500: '#F59E0B',
  emerald50: '#ECFDF5',
  blue50: '#EFF6FF',  blue500: '#3B82F6',
  orange50: '#FFF7ED', orange500: '#F97316',
  violet50: '#F5F3FF', violet500: '#8B5CF6',
};

const NODE_COLOR = { online: '#22c55e', warning: '#f59e0b', offline: '#ef4444' };

// ── API client ────────────────────────────────────────────────────────────────
// iOS Simulator → http://localhost/FarmIT/api
// Android Emulator → http://10.0.2.2/FarmIT/api
// Physical device → change to your machine's LAN IP
const API_BASE = 'http://192.168.1.100/FarmIT/api';

async function apiFetch(path, opts = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...opts.headers },
      ...opts,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn('[FarmIT]', path, e.message);
    return null;
  }
}

const api = {
  getAnnouncements: () => apiFetch('/announcements'),
  postAnnouncement: b => apiFetch('/announcements', { method: 'POST', body: JSON.stringify(b) }),
  getCrops:         () => apiFetch('/crops'),
  postCrop:         b => apiFetch('/crops',         { method: 'POST', body: JSON.stringify(b) }),
  getNodes:         () => apiFetch('/nodes'),
  getWeather:       () => apiFetch('/weather'),
};

// ── Demo / seed data (shown when API offline) ─────────────────────────────────
const DEMO_NODES = [
  { id: 'NODE_01', name: 'Plot A – Node 1', x: 70,  y: 48,  plot: 'A', crop: 'Maize SC403',      status: 'online',  battery: 4, signal: 4, readings: { temperature: 28.4, humidity: 72, soil_moisture: 35, rain_status: 'Clear'   }, alerts: [] },
  { id: 'NODE_02', name: 'Plot A – Node 2', x: 130, y: 100, plot: 'A', crop: 'Maize SC403',      status: 'warning', battery: 3, signal: 3, readings: { temperature: 29.1, humidity: 68, soil_moisture: 17, rain_status: 'Clear'   }, alerts: [{ type: 'warning', message: 'Soil moisture below threshold (17%)' }] },
  { id: 'NODE_03', name: 'Plot B – Node 1', x: 310, y: 65,  plot: 'B', crop: 'Maize SC719',      status: 'online',  battery: 5, signal: 5, readings: { temperature: 27.2, humidity: 78, soil_moisture: 48, rain_status: 'Drizzle' }, alerts: [] },
  { id: 'NODE_04', name: 'Plot C – Node 1', x: 310, y: 235, plot: 'C', crop: 'Maize Pannar 53',  status: 'offline', battery: 1, signal: 1, readings: { temperature: 26.8, humidity: 65, soil_moisture: 28, rain_status: 'Clear'   }, alerts: [{ type: 'error', message: 'Node offline – 4 hours' }, { type: 'error', message: 'Battery critical (8%)' }] },
  { id: 'NODE_05', name: 'Plot D – Node 1', x: 80,  y: 235, plot: 'D', crop: 'Maize ZM521',     status: 'online',  battery: 2, signal: 2, readings: { temperature: 31.5, humidity: 58, soil_moisture: 41, rain_status: 'Clear'   }, alerts: [{ type: 'warning', message: 'Temperature elevated (31.5°C)' }] },
];

const DEMO_ANN = [
  { id: 'a1', title: 'GMB Maize Procurement Drive',       content: 'GMB is now accepting early maize deliveries at all provincial depots. Prices reviewed upward for 2024/25 harvest.',  created_at: '2024-12-01T08:00:00Z' },
  { id: 'a2', title: 'Maize Fertilizer Subsidy',          content: 'AGRITEX offices are processing Ammonium Nitrate subsidy applications specifically for maize farmers.',                  created_at: '2024-11-28T09:30:00Z' },
];

const DEMO_CROPS = [
  { id: 'C1', type: 'Maize',   variety: 'SC403',     planted_date: '2024-10-15', sensor_id: 'NODE_01', plot: 'A', size: '2.0' },
  { id: 'C2', type: 'Maize',   variety: 'SC719',     planted_date: '2024-09-20', sensor_id: 'NODE_03', plot: 'B', size: '1.5' },
  { id: 'C3', type: 'Maize',   variety: 'Pannar 53', planted_date: '2024-11-01', sensor_id: 'NODE_04', plot: 'C', size: '1.8' },
  { id: 'C4', type: 'Maize',   variety: 'ZM521',     planted_date: '2024-11-10', sensor_id: 'NODE_05', plot: 'D', size: '1.2' },
];

// ── Root App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState('home');
  const [nodes, setNodes] = useState(DEMO_NODES);
  const [announcements, setAnn] = useState(DEMO_ANN);
  const [crops, setCrops] = useState(DEMO_CROPS);
  const [syncing, setSyncing] = useState(false);

  const sync = useCallback(async (silent = false) => {
    if (!silent) setSyncing(true);
    const [a, c] = await Promise.all([api.getAnnouncements(), api.getCrops()]);
    if (a?.length) { setAnn(a); AsyncStorage.setItem('ann', JSON.stringify(a)).catch(() => {}); }
    if (c?.length) setCrops(c);
    if (!silent) setSyncing(false);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem('ann').then(v => { if (v) try { setAnn(JSON.parse(v)); } catch {} });
    sync(true);
    const id = setInterval(() => sync(true), 30_000);
    return () => clearInterval(id);
  }, [sync]);

  const reading = (nodes.find(n => n.status === 'online') ?? DEMO_NODES[0]).readings;

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>FarmIT Zimbabwe</Text>
          <Text style={s.headerSub}>{format(new Date(), 'EEEE, d MMMM yyyy')}</Text>
        </View>
        <TouchableOpacity onPress={() => sync(false)} style={s.headerBtn} disabled={syncing}>
          {syncing ? <ActivityIndicator size="small" color={C.primary} /> : <RefreshCw size={17} color={C.primary} />}
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>
        {tab === 'home'    && <HomeTab    reading={reading} nodes={nodes} announcements={announcements} />}
        {tab === 'map'     && <MapTab     nodes={nodes} />}
        {tab === 'profile' && <ProfileTab crops={crops}  nodes={nodes} />}
        {tab === 'add'     && <AddTab     onDone={c => setCrops(p => [c, ...p])} />}
        {tab === 'admin'   && <AdminTab   nodes={nodes}  announcements={announcements} />}
      </View>

      <BottomNav active={tab} onChange={setTab} />
    </SafeAreaView>
  );
}

// ── Bottom Nav ────────────────────────────────────────────────────────────────
function BottomNav({ active, onChange }) {
  const items = [
    { id: 'home',    Icon: LayoutDashboard, label: 'Home' },
    { id: 'map',     Icon: Map,             label: 'Map' },
    { id: 'add',     Icon: Plus,            label: '',    fab: true },
    { id: 'profile', Icon: User,            label: 'Profile' },
    { id: 'admin',   Icon: ShieldCheck,     label: 'Admin' },
  ];
  return (
    <View style={s.nav}>
      {items.map(({ id, Icon, label, fab }) => {
        const on = active === id;
        if (fab) return (
          <TouchableOpacity key={id} onPress={() => onChange(id)} style={s.navFab}>
            <Icon size={24} color={C.white} />
          </TouchableOpacity>
        );
        return (
          <TouchableOpacity key={id} onPress={() => onChange(id)} style={s.navItem}>
            <Icon size={21} color={on ? C.primary : C.slate400} />
            <Text style={[s.navLabel, on && { color: C.primary }]}>{label}</Text>
            {on && <View style={s.navDot} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── Home Tab ──────────────────────────────────────────────────────────────────
function HomeTab({ reading, nodes, announcements }) {
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState(null);
  const online  = nodes.filter(n => n.status === 'online').length;
  const warning = nodes.filter(n => n.status === 'warning').length;
  const offline = nodes.filter(n => n.status === 'offline').length;

  const handleAI = () => {
    setAiLoading(true);
    setTimeout(() => {
      setAiReport({
        conditions: `Soil moisture ${reading.soil_moisture < 20 ? 'critically low' : 'adequate'} (${reading.soil_moisture}%). Temp ${reading.temperature}°C.`,
        risks: reading.soil_moisture < 20 ? 'Immediate irrigation required. Grey Leaf Spot risk moderate.' : 'Conditions nominal. Monitor overnight temperature drops.',
        advice: 'Apply top-dress fertilizer (AN) in 48 h before predicted rain. Check NODE_04 battery.',
      });
      setAiLoading(false);
      setShowAI(true);
    }, 1500);
  };

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.pad} showsVerticalScrollIndicator={false}>
      <Text style={[s.pageTitle, { textAlign: 'center' }]}>Hello, Farmer</Text>
      <Text style={[s.pageSub, { textAlign: 'center' }]}>Zimbabwe's fields at a glance</Text>

      <View style={s.grid2}>
        <ReadingCard label="Temperature"   value={`${reading.temperature}°C`}    icon={<Thermometer size={17} color={C.orange500} />} bg={C.orange50} warn={reading.temperature > 35} />
        <ReadingCard label="Soil pH"      value={`${reading.soil_ph ?? '7.0'}`}  icon={<Leaf        size={17} color={C.accent}      />} bg={C.emerald50} warn={reading.soil_ph < 5.5 || reading.soil_ph > 7.5} />
        <ReadingCard label="Soil Moisture" value={`${reading.soil_moisture}%`}   icon={<Droplets    size={17} color={C.blue500}   />} bg={C.blue50}   warn={reading.soil_moisture < 20} />
        <ReadingCard label="Rain Status"   value={reading.rain_status || 'Clear'} icon={<CloudRain   size={17} color={C.slate500}  />} bg={C.slate100} />
      </View>

      <View style={[s.chipRow, { justifyContent: 'center' }]}>
        <Chip label={`${online} Online`} color={C.accent} bg={C.emerald50} />
        {warning > 0 && <Chip label={`${warning} Warning`} color={C.amber500} bg={C.amber50} />}
        {offline > 0 && <Chip label={`${offline} Offline`} color={C.red500}   bg={C.red50}   />}
      </View>

      <TouchableOpacity onPress={handleAI} disabled={aiLoading} style={[s.aiBanner, { flexDirection: 'column', textAlign: 'center' }]}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 }}>
            <Sparkles size={12} color="rgba(255,255,255,0.85)" />
            <Text style={s.aiTag}>AI Agronomist</Text>
          </View>
          <Text style={[s.aiBannerTitle, { textAlign: 'center' }]}>Get Smart Advisory</Text>
          <Text style={[s.aiBannerSub, { textAlign: 'center' }]}>Powered by farm sensor data</Text>
        </View>
        <View style={[s.aiFab, { marginTop: 16 }]}>
          {aiLoading ? <ActivityIndicator color={C.white} size="small" /> : <ChevronRight size={22} color={C.white} />}
        </View>
      </TouchableOpacity>

      <Text style={[s.sectionTitle, { textAlign: 'center' }]}>Announcements</Text>
      {announcements.map((a, i) => (
        <View key={a.id ?? i} style={[s.annCard, { flexDirection: 'column', alignItems: 'center', textAlign: 'center' }]}>
          <View style={[s.annIcon, { marginBottom: 10 }]}><Bell size={15} color={C.primary} /></View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[s.annTitle, { textAlign: 'center' }]}>{a.title}</Text>
            <Text style={[s.annBody, { textAlign: 'center' }]} numberOfLines={3}>{a.content}</Text>
          </View>
        </View>
      ))}

      <Modal visible={showAI} transparent animationType="slide" onRequestClose={() => setShowAI(false)}>
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.handle} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={s.sheetTitle}>AI Advisory Report</Text>
              <TouchableOpacity onPress={() => setShowAI(false)} style={s.closeBtn}>
                <X size={17} color={C.slate500} />
              </TouchableOpacity>
            </View>
            {[
              { label: 'Current Conditions', icon: <Droplets size={15} color={C.blue500} />,   text: aiReport?.conditions },
              { label: 'Risk Assessment',    icon: <AlertTriangle size={15} color={C.amber500} />, text: aiReport?.risks },
              { label: 'Agronomist Advice',  icon: <Sparkles size={15} color={C.accent} />,    text: aiReport?.advice },
            ].map(({ label, icon, text }) => (
              <View key={label} style={s.aiItem}>
                <View style={s.aiItemIcon}>{icon}</View>
                <View style={{ flex: 1 }}>
                  <Text style={s.aiItemLabel}>{label}</Text>
                  <Text style={s.aiItemText}>{text}</Text>
                </View>
              </View>
            ))}
            <TouchableOpacity onPress={() => setShowAI(false)} style={s.primaryBtn}>
              <Text style={s.primaryBtnText}>Acknowledge Report</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ── Map Tab ───────────────────────────────────────────────────────────────────
const MAP_W = SW - 32;
const MAP_H = MAP_W * 0.75;

function MapTab({ nodes }) {
  const [sel, setSel] = useState(null);
  const toggle = node => setSel(prev => prev?.id === node.id ? null : node);

  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.pad} showsVerticalScrollIndicator={false}>
      <Text style={s.pageTitle}>Field Map</Text>
      <Text style={s.pageSub}>Tap a node to view readings</Text>

      <View style={s.mapCard}>
        <Svg width={MAP_W - 16} height={MAP_H} viewBox="0 0 400 300">
          {/* Plot fills */}
          <Rect x={2}   y={2}   width={176} height={126} fill="#dcfce7" stroke="#16a34a" strokeWidth={1.5} rx={6} />
          <Rect x={222} y={2}   width={176} height={126} fill="#fef3c7" stroke="#d97706" strokeWidth={1.5} rx={6} />
          <Rect x={222} y={172} width={176} height={126} fill="#ede9fe" stroke="#7c3aed" strokeWidth={1.5} rx={6} />
          <Rect x={2}   y={172} width={176} height={126} fill="#ffedd5" stroke="#ea580c" strokeWidth={1.5} rx={6} />
          {/* Plot labels */}
          <SvgText x={12}  y={22}  fontSize={9} fill="#166534" fontWeight="600">Plot A · Maize SC403</SvgText>
          <SvgText x={232} y={22}  fontSize={9} fill="#92400e" fontWeight="600">Plot B · Maize SC719</SvgText>
          <SvgText x={232} y={192} fontSize={9} fill="#4c1d95" fontWeight="600">Plot C · Maize Pannar</SvgText>
          <SvgText x={12}  y={192} fontSize={9} fill="#7c2d12" fontWeight="600">Plot D · Maize ZM521</SvgText>
          {/* Roads */}
          <Rect x={178} y={0}   width={44}  height={300} fill="#cbd5e1" />
          <Rect x={0}   y={128} width={400} height={44}  fill="#cbd5e1" />
          <Rect x={178} y={128} width={44}  height={44}  fill="#94a3b8" />
          {/* Gateway */}
          <Circle cx={200} cy={150} r={14} fill="none" stroke="#1B4332" strokeWidth={1.5} strokeOpacity={0.35} />
          <Circle cx={200} cy={150} r={10} fill="#1B4332" />
          <SvgText x={200} y={154} fontSize={7} fill="white" textAnchor="middle" fontWeight="bold">GW</SvgText>
          {/* Nodes */}
          {nodes.map(n => (
            <G key={n.id} onPress={() => toggle(n)}>
              <Line x1={200} y1={150} x2={n.x} y2={n.y} stroke={NODE_COLOR[n.status]} strokeWidth={1} strokeDasharray="4 3" strokeOpacity={0.55} />
              <Circle cx={n.x} cy={n.y} r={13} fill={NODE_COLOR[n.status]} opacity={sel?.id === n.id ? 0.35 : 0.18} />
              <Circle cx={n.x} cy={n.y} r={8}  fill={NODE_COLOR[n.status]} stroke="white" strokeWidth={2} />
              <SvgText x={n.x} y={n.y - 14} fontSize={7} fill={C.slate700} textAnchor="middle" fontWeight="600">
                {n.id.replace('NODE_', 'N')}
              </SvgText>
            </G>
          ))}
        </Svg>
      </View>

      {/* Node chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 2 }}>
          {nodes.map(n => {
            const on = sel?.id === n.id;
            return (
              <TouchableOpacity key={n.id} onPress={() => toggle(n)}
                style={[s.nodeChip, { borderColor: NODE_COLOR[n.status] + (on ? 'ff' : '60'), backgroundColor: on ? NODE_COLOR[n.status] + '18' : C.white }]}>
                <View style={[s.nodeChipDot, { backgroundColor: NODE_COLOR[n.status] }]} />
                <Text style={[s.nodeChipText, { color: on ? NODE_COLOR[n.status] : C.slate700 }]}>{n.id}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {sel && <NodeDetail node={sel} onClose={() => setSel(null)} />}
    </ScrollView>
  );
}

function NodeDetail({ node, onClose }) {
  const r = node.readings ?? {};
  const sm = Math.min(r.soil_moisture ?? 0, 100);
  const smColor = sm < 20 ? C.red500 : sm < 40 ? C.amber500 : C.accent;

  return (
    <View style={s.nodeCard}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={[s.nodeDot, { backgroundColor: NODE_COLOR[node.status] }]} />
            <Text style={s.nodeTitle}>{node.id}</Text>
            <View style={[s.pill, { backgroundColor: NODE_COLOR[node.status] + '20', borderColor: NODE_COLOR[node.status] + '50' }]}>
              <Text style={[s.pillText, { color: NODE_COLOR[node.status] }]}>{node.status}</Text>
            </View>
          </View>
          <Text style={s.nodeSub}>{node.name} · Plot {node.plot} · {node.crop}</Text>
        </View>
        <TouchableOpacity onPress={onClose} style={s.closeBtn}><X size={16} color={C.slate500} /></TouchableOpacity>
      </View>

      <View style={s.grid2}>
        <MiniCard label="Temperature"   value={`${r.temperature}°C`}    icon={<Thermometer size={13} color={C.orange500} />} />
        <MiniCard label="Soil pH"       value={`${r.soil_ph ?? '7.0'}`}  icon={<Leaf        size={13} color={C.accent}      />} warn={r.soil_ph < 5.5 || r.soil_ph > 7.5} />
        <MiniCard label="Soil Moisture" value={`${r.soil_moisture}%`}   icon={<Droplets    size={13} color={C.blue500}   />} warn={r.soil_moisture < 20} />
        <MiniCard label="Rain"          value={r.rain_status || 'Clear'} icon={<CloudRain   size={13} color={C.slate500}  />} />
      </View>

      <View style={{ marginTop: 10, gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 11, color: C.slate500 }}>Soil Moisture</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: smColor }}>{sm}%</Text>
        </View>
        <View style={s.barTrack}>
          <View style={[s.barFill, { width: `${sm}%`, backgroundColor: smColor }]} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 20, marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <Battery size={13} color={C.slate400} />
          <BatteryBars level={node.battery} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <Wifi size={13} color={C.slate400} />
          <SignalBars level={node.signal} />
        </View>
      </View>

      {node.alerts?.length > 0 && (
        <View style={{ marginTop: 12, gap: 6 }}>
          {node.alerts.map((a, i) => {
            const err = a.type === 'error';
            return (
              <View key={i} style={[s.alertRow, { backgroundColor: err ? C.red50 : C.amber50, borderLeftColor: err ? C.red500 : C.amber500 }]}>
                <AlertTriangle size={12} color={err ? C.red500 : C.amber500} />
                <Text style={[s.alertText, { color: err ? C.red500 : C.amber500 }]}>{a.message}</Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ── Profile Tab ───────────────────────────────────────────────────────────────
function ProfileTab({ crops, nodes }) {
  return (
    <ScrollView style={s.scroll} contentContainerStyle={s.pad} showsVerticalScrollIndicator={false}>
      <Text style={s.pageTitle}>My Profile</Text>

      <View style={s.profileCard}>
        <View style={s.avatar}><Text style={s.avatarText}>TM</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.profileName}>Takoda Mhere</Text>
          <Text style={s.profileMeta}>F001 · Marondera District</Text>
          <View style={[s.pill, { backgroundColor: C.emerald50, borderColor: '#a7f3d0', alignSelf: 'flex-start', marginTop: 6 }]}>
            <Text style={[s.pillText, { color: C.accent }]}>Active Farmer</Text>
          </View>
        </View>
      </View>

      <View style={s.grid3}>
        {[{ l: 'Plots', v: '4' }, { l: 'Land', v: '6.5 Ha' }, { l: 'Nodes', v: `${nodes.length}` }].map(({ l, v }) => (
          <View key={l} style={s.statBox}>
            <Text style={s.statVal}>{v}</Text>
            <Text style={s.statLbl}>{l}</Text>
          </View>
        ))}
      </View>

      <Text style={s.sectionTitle}>Maize Plots</Text>
      {crops.map((c, i) => (
        <View key={c.id ?? i} style={s.cropRow}>
          <View style={s.cropIcon}><Leaf size={15} color={C.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.cropName}>{c.type} – {c.variety}</Text>
            <Text style={s.cropMeta}>Plot {c.plot} · {c.size} Ha · {c.sensor_id}</Text>
          </View>
          <Text style={{ fontSize: 11, color: C.slate400 }}>{c.planted_date}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

// ── Add Tab ───────────────────────────────────────────────────────────────────
function AddTab({ onDone }) {
  const [type, setType]       = useState('Maize');
  const [variety, setVariety] = useState('');
  const [plot, setPlot]       = useState('A');
  const [size, setSize]       = useState('');
  const [nodeId, setNodeId]   = useState('NODE_01');
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);

  const submit = async () => {
    if (!type.trim() || !variety.trim()) return Alert.alert('Missing fields', 'Enter crop type and variety.');
    setLoading(true);
    const body = { type, variety, plot, size, plantedDate: format(new Date(), 'yyyy-MM-dd'), sensorId: nodeId };
    const res  = await api.postCrop(body);
    setLoading(false);
    if (!res) Alert.alert('Saved locally', 'Server unreachable – crop saved for later sync.');
    onDone({ ...body, id: res?.id ?? Date.now(), planted_date: body.plantedDate, sensor_id: nodeId });
    setType(''); setVariety(''); setSize('');
    setDone(true); setTimeout(() => setDone(false), 3000);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.scroll} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <Text style={s.pageTitle}>Register Maize Plot</Text>
        <Text style={s.pageSub}>Add a new maize plot to your farm</Text>
        {done && <View style={s.successBanner}><Text style={{ fontSize: 13, fontWeight: '700', color: C.accent }}>Maize plot registered successfully</Text></View>}

        <View style={s.formCard}>
          <FF label="Crop Type" placeholder="Maize"  value={type}    onChange={setType} />
          <FF label="Maize Variety"   placeholder="e.g. SC403"  value={variety} onChange={setVariety} />
          <FF label="Size (Ha)" placeholder="e.g. 2.0"    value={size}    onChange={setSize} keyboard="decimal-pad" />

          <Text style={s.formLabel}>Plot</Text>
          <View style={s.segRow}>
            {['A','B','C','D'].map(p => (
              <TouchableOpacity key={p} onPress={() => setPlot(p)} style={[s.seg, plot === p && s.segOn]}>
                <Text style={[s.segText, plot === p && s.segTextOn]}>Plot {p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={s.formLabel}>Sensor Node</Text>
          <View style={s.segRow}>
            {DEMO_NODES.map(n => (
              <TouchableOpacity key={n.id} onPress={() => setNodeId(n.id)} style={[s.seg, nodeId === n.id && s.segOn]}>
                <Text style={[s.segText, nodeId === n.id && s.segTextOn]}>{n.id.replace('NODE_','N')}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={submit} disabled={loading} style={s.primaryBtn}>
            {loading ? <ActivityIndicator color={C.white} /> : <Text style={s.primaryBtnText}>Register Maize Plot</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FF({ label, placeholder, value, onChange, keyboard }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.formLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder}
        keyboardType={keyboard ?? 'default'} placeholderTextColor={C.slate400} style={s.input} />
    </View>
  );
}

// ── Admin Tab ─────────────────────────────────────────────────────────────────
function AdminTab({ nodes, announcements }) {
  const [title, setTitle]     = useState('');
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const online = nodes.filter(n => n.status === 'online').length;

  const send = async () => {
    if (!title.trim() || !content.trim()) return Alert.alert('Missing fields', 'Fill in title and content.');
    setSending(true);
    const res = await api.postAnnouncement({ title, content });
    setSending(false);
    if (res) { Alert.alert('Sent', 'Announcement posted.'); setTitle(''); setContent(''); }
    else Alert.alert('Error', 'Could not reach server. Check XAMPP is running.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={s.scroll} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <Text style={s.pageTitle}>Admin Panel</Text>

        <View style={s.grid2}>
          {[
            { l: 'Active Nodes',   v: `${online}/${nodes.length}`, c: C.accent },
            { l: 'Total Farmers',  v: '1,240',                     c: C.blue500 },
            { l: 'Land Managed',   v: '5,600 Ha',                  c: C.violet500 },
            { l: 'Yield Forecast', v: '12.5k T',                   c: C.orange500 },
          ].map(({ l, v, c }) => (
            <View key={l} style={s.kpiBox}>
              <Text style={[s.kpiVal, { color: c }]}>{v}</Text>
              <Text style={s.kpiLbl}>{l}</Text>
            </View>
          ))}
        </View>

        <Text style={s.sectionTitle}>Node Monitoring</Text>
        {nodes.map(n => (
          <View key={n.id} style={s.nodeRow}>
            <View style={[s.nodeRowIcon, { backgroundColor: NODE_COLOR[n.status] + '20' }]}>
              <Cpu size={15} color={NODE_COLOR[n.status]} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: C.slate800 }}>{n.id}</Text>
              <Text style={{ fontSize: 11, color: C.slate400 }}>{n.name}</Text>
            </View>
            <View style={[s.pill, { backgroundColor: NODE_COLOR[n.status] + '20', borderColor: NODE_COLOR[n.status] + '50' }]}>
              <Text style={[s.pillText, { color: NODE_COLOR[n.status] }]}>{n.status}</Text>
            </View>
          </View>
        ))}

        <Text style={[s.sectionTitle, { marginTop: 8 }]}>Broadcast Announcement</Text>
        <View style={s.formCard}>
          <FF label="Title" placeholder="Announcement title" value={title} onChange={setTitle} />
          <View style={{ marginBottom: 14 }}>
            <Text style={s.formLabel}>Message</Text>
            <TextInput value={content} onChangeText={setContent} placeholder="Announcement content..."
              placeholderTextColor={C.slate400} multiline numberOfLines={4}
              style={[s.input, { height: 90, textAlignVertical: 'top' }]} />
          </View>
          <TouchableOpacity onPress={send} disabled={sending} style={s.primaryBtn}>
            {sending ? <ActivityIndicator color={C.white} /> : (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Send size={15} color={C.white} />
                <Text style={s.primaryBtnText}>Send to All Farmers</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <Text style={s.sectionTitle}>Recent Broadcasts</Text>
        {announcements.map((a, i) => (
          <View key={a.id ?? i} style={s.annCard}>
            <View style={s.annIcon}><Bell size={15} color={C.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.annTitle}>{a.title}</Text>
              <Text style={s.annBody} numberOfLines={2}>{a.content}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ── Shared atoms ──────────────────────────────────────────────────────────────
function ReadingCard({ label, value, icon, bg, warn }) {
  return (
    <View style={[s.readCard, warn && { borderColor: C.red500 + '60', backgroundColor: C.red50 }]}>
      <View style={[s.readIcon, { backgroundColor: bg, alignSelf: 'center' }]}>{icon}</View>
      <Text style={[s.readLabel, { textAlign: 'center' }]}>{label}</Text>
      <Text style={[s.readValue, { textAlign: 'center' }, warn && { color: C.red500 }]}>{value}</Text>
    </View>
  );
}

function MiniCard({ label, value, icon, warn }) {
  return (
    <View style={[s.miniCard, { alignItems: 'center' }, warn && { borderColor: C.red500 + '50', backgroundColor: C.red50 }]}>
      {icon}
      <Text style={[{ fontSize: 9, fontWeight: '700', color: warn ? C.red500 : C.slate400, textTransform: 'uppercase', textAlign: 'center' }]}>{label}</Text>
      <Text style={[{ fontSize: 15, fontWeight: '800', color: warn ? C.red500 : C.slate800, textAlign: 'center' }]}>{value}</Text>
    </View>
  );
}

function Chip({ label, color, bg }) {
  return (
    <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: bg, borderWidth: 1, borderColor: color + '50' }}>
      <Text style={{ fontSize: 12, fontWeight: '600', color }}>{label}</Text>
    </View>
  );
}

function BatteryBars({ level }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
      {[1,2,3,4,5].map(i => (
        <View key={i} style={{ width: 4, height: 4 + i * 2, borderRadius: 2, backgroundColor: i <= level ? (level <= 1 ? C.red500 : level <= 2 ? C.amber500 : C.accent) : C.border }} />
      ))}
    </View>
  );
}

function SignalBars({ level }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
      {[1,2,3,4,5].map(i => (
        <View key={i} style={{ width: 4, height: 4 + i * 2, borderRadius: 2, backgroundColor: i <= level ? C.blue500 : C.border }} />
      ))}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:      { flex: 1, backgroundColor: C.bg },
  scroll:    { flex: 1 },
  pad:       { padding: 16, paddingBottom: 32 },
  header:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 13, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.border },
  headerTitle: { fontSize: 19, fontWeight: '800', color: C.primary, letterSpacing: -0.3 },
  headerSub:   { fontSize: 11, color: C.slate400, marginTop: 1 },
  headerBtn:   { width: 36, height: 36, borderRadius: 10, backgroundColor: C.slate100, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },

  pageTitle: { fontSize: 23, fontWeight: '800', color: C.slate800, letterSpacing: -0.4 },
  pageSub:   { fontSize: 13, color: C.slate400, marginTop: 2, marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: C.slate800, marginBottom: 10 },

  grid2:  { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  grid3:  { flexDirection: 'row', gap: 10, marginBottom: 16 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },

  readCard:  { flex: 1, minWidth: '46%', backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 13, gap: 5, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, elevation: 2 },
  readIcon:  { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  readLabel: { fontSize: 10, fontWeight: '700', color: C.slate400, textTransform: 'uppercase', letterSpacing: 0.4 },
  readValue: { fontSize: 20, fontWeight: '800', color: C.slate800 },

  miniCard: { flex: 1, minWidth: '46%', backgroundColor: C.white, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 11, gap: 3 },

  aiBanner:    { backgroundColor: C.primary, borderRadius: 20, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, shadowColor: C.primary, shadowOpacity: 0.28, shadowRadius: 12, elevation: 6 },
  aiTag:       { fontSize: 9, color: 'rgba(255,255,255,0.8)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  aiBannerTitle: { fontSize: 18, fontWeight: '800', color: C.white },
  aiBannerSub:   { fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  aiFab:       { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

  annCard: { flexDirection: 'row', gap: 12, backgroundColor: C.white, borderRadius: 14, borderWidth: 1, borderColor: C.border, padding: 13, marginBottom: 8, alignItems: 'flex-start' },
  annIcon: { width: 34, height: 34, borderRadius: 9, backgroundColor: C.slate100, alignItems: 'center', justifyContent: 'center' },
  annTitle: { fontSize: 13, fontWeight: '700', color: C.slate800, marginBottom: 2 },
  annBody:  { fontSize: 12, color: C.slate500, lineHeight: 17 },

  mapCard: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 8, marginBottom: 12, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 3 },
  nodeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5 },
  nodeChipDot: { width: 7, height: 7, borderRadius: 4 },
  nodeChipText: { fontSize: 11, fontWeight: '600' },

  nodeCard: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 15, marginTop: 4, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, elevation: 4 },
  nodeDot:  { width: 9, height: 9, borderRadius: 5, marginTop: 3 },
  nodeTitle: { fontSize: 15, fontWeight: '800', color: C.slate800 },
  nodeSub:   { fontSize: 11, color: C.slate400, marginTop: 2 },

  barTrack: { height: 6, backgroundColor: C.slate100, borderRadius: 3, overflow: 'hidden' },
  barFill:  { height: '100%', borderRadius: 3 },

  alertRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 8, borderLeftWidth: 3 },
  alertText: { fontSize: 12, fontWeight: '600', flex: 1 },

  pill:     { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  pillText: { fontSize: 10, fontWeight: '600' },

  profileCard: { flexDirection: 'row', gap: 14, backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 15, marginBottom: 14 },
  avatar:      { width: 52, height: 52, borderRadius: 26, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText:  { fontSize: 17, fontWeight: '800', color: C.white },
  profileName: { fontSize: 17, fontWeight: '800', color: C.slate800 },
  profileMeta: { fontSize: 11, color: C.slate400, marginTop: 2 },

  statBox: { flex: 1, backgroundColor: C.white, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 12, alignItems: 'center' },
  statVal: { fontSize: 20, fontWeight: '800', color: C.slate800 },
  statLbl: { fontSize: 9, fontWeight: '600', color: C.slate400, textTransform: 'uppercase', marginTop: 2 },

  cropRow:  { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.white, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 13, marginBottom: 8 },
  cropIcon: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#dcfce7', alignItems: 'center', justifyContent: 'center' },
  cropName: { fontSize: 13, fontWeight: '700', color: C.slate800 },
  cropMeta: { fontSize: 11, color: C.slate400, marginTop: 1 },

  formCard:  { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 16, marginBottom: 16 },
  formLabel: { fontSize: 11, fontWeight: '700', color: C.slate700, marginBottom: 6 },
  input:     { backgroundColor: C.slate100, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: C.slate800 },
  segRow:    { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  seg:       { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 10, backgroundColor: C.slate100, borderWidth: 1, borderColor: C.border },
  segOn:     { backgroundColor: C.primary, borderColor: C.primary },
  segText:   { fontSize: 11, fontWeight: '600', color: C.slate500 },
  segTextOn: { color: C.white },

  primaryBtn:     { backgroundColor: C.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', shadowColor: C.primary, shadowOpacity: 0.22, shadowRadius: 8, elevation: 4 },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: C.white },

  successBanner: { backgroundColor: C.emerald50, borderRadius: 12, borderWidth: 1, borderColor: '#a7f3d0', padding: 11, marginBottom: 14, alignItems: 'center' },

  kpiBox: { flex: 1, minWidth: '46%', backgroundColor: C.white, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 13, alignItems: 'center' },
  kpiVal: { fontSize: 19, fontWeight: '800', marginBottom: 2, textAlign: 'center' },
  kpiLbl: { fontSize: 9, fontWeight: '600', color: C.slate400, textTransform: 'uppercase', textAlign: 'center' },

  nodeRow:     { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.white, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 13, marginBottom: 8 },
  nodeRowIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },

  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet:   { backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, gap: 14 },
  handle:  { width: 36, height: 4, backgroundColor: C.border, borderRadius: 2, alignSelf: 'center' },
  sheetTitle: { fontSize: 19, fontWeight: '800', color: C.primary },
  closeBtn:   { width: 32, height: 32, borderRadius: 9, backgroundColor: C.slate100, alignItems: 'center', justifyContent: 'center' },
  aiItem:     { flexDirection: 'row', gap: 12, backgroundColor: C.slate100, borderRadius: 13, padding: 13, alignItems: 'flex-start' },
  aiItemIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  aiItemLabel: { fontSize: 9, fontWeight: '700', color: C.slate400, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 3 },
  aiItemText:  { fontSize: 12, color: C.slate700, lineHeight: 17 },

  nav:     { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.border, paddingVertical: 8, paddingHorizontal: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 8 },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: 4, gap: 2 },
  navLabel: { fontSize: 10, fontWeight: '600', color: C.slate400 },
  navDot:   { width: 4, height: 4, borderRadius: 2, backgroundColor: C.primary },
  navFab:   { width: 50, height: 50, borderRadius: 15, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 6, shadowColor: C.primary, shadowOpacity: 0.3, shadowRadius: 10, elevation: 7 },
});
