/**
 * FarmIT Zimbabwe – shared data constants and demo seed data.
 * Firebase has been removed. Data is fetched from the XAMPP PHP API.
 */

// ── API base URL ──────────────────────────────────────────────────────────────
// Web (Vite dev server talks to XAMPP on the same machine):
export const API_BASE = 'http://localhost/FarmIT/api';

export const APP_ID = 'farmit-zw-2024';

// ── Demo / seed data (shown while API loads or when offline) ─────────────────

// SVG viewBox: 0 0 400 300  |  roads: x=180-220 (V), y=130-170 (H)
// Plot A: 0,0 → 178,128  |  Plot B: 222,0 → 178,128
// Plot C: 222,172 → 178,128 | Plot D: 0,172 → 178,128
export const DEMO_FARM_NODES = [
  {
    id: 'NODE_01', name: 'Plot A – Node 1',
    x: 70, y: 48, plot: 'A', crop: 'Maize SC403',
    status: 'online', battery: 4, signal: 4,
    readings: { temperature: 28.4, humidity: 72, soil_moisture: 35, rain_status: 'Clear' },
    alerts: [],
  },
  {
    id: 'NODE_02', name: 'Plot A – Node 2',
    x: 130, y: 100, plot: 'A', crop: 'Maize SC403',
    status: 'warning', battery: 3, signal: 3,
    readings: { temperature: 29.1, humidity: 68, soil_moisture: 17, rain_status: 'Clear' },
    alerts: [{ type: 'warning', message: 'Soil moisture below threshold (17%)' }],
  },
  {
    id: 'NODE_03', name: 'Plot B – Node 1',
    x: 310, y: 65, plot: 'B', crop: 'Tobacco Kutsaga E',
    status: 'online', battery: 5, signal: 5,
    readings: { temperature: 27.2, humidity: 78, soil_moisture: 48, rain_status: 'Drizzle' },
    alerts: [],
  },
  {
    id: 'NODE_04', name: 'Plot C – Node 1',
    x: 310, y: 235, plot: 'C', crop: 'Millet Okashana',
    status: 'offline', battery: 1, signal: 1,
    readings: { temperature: 26.8, humidity: 65, soil_moisture: 28, rain_status: 'Clear' },
    alerts: [
      { type: 'error', message: 'Node offline – 4 hours' },
      { type: 'error', message: 'Battery critical (8%)' },
    ],
  },
  {
    id: 'NODE_05', name: 'Plot D – Node 1',
    x: 80, y: 235, plot: 'D', crop: 'Sorghum SV1',
    status: 'online', battery: 2, signal: 2,
    readings: { temperature: 31.5, humidity: 58, soil_moisture: 41, rain_status: 'Clear' },
    alerts: [{ type: 'warning', message: 'Temperature elevated (31.5°C)' }],
  },
];

export const DEMO_READINGS = [
  { id: 'r1', temperature: 28, humidity: 72, soil_moisture: 35, rain_status: 'Clear', thing_id: 'NODE_01' },
];

export const DEMO_CROPS = [
  { id: 'C1', type: 'Maize',   variety: 'SC403',      plantedDate: '2024-10-15', sensorId: 'NODE_01', plot: 'A', size: '2.0' },
  { id: 'C2', type: 'Tobacco', variety: 'Kutsaga E',  plantedDate: '2024-09-20', sensorId: 'NODE_03', plot: 'B', size: '1.5' },
  { id: 'C3', type: 'Millet',  variety: 'Okashana',   plantedDate: '2024-11-01', sensorId: 'NODE_04', plot: 'C', size: '1.8' },
  { id: 'C4', type: 'Sorghum', variety: 'SV1',        plantedDate: '2024-11-10', sensorId: 'NODE_05', plot: 'D', size: '1.2' },
];

export const DEMO_ANNOUNCEMENTS = [
  { id: 'a1', title: 'GMB Procurement Drive',     content: 'GMB is now accepting early crop deliveries at all provincial depots. Prices reviewed upward for 2024/25.', created_at: '2024-12-01T08:00:00Z' },
  { id: 'a2', title: 'Fertilizer Subsidy Available', content: 'AGRITEX offices are processing subsidy applications. Bring your farming registration card.',           created_at: '2024-11-28T09:30:00Z' },
];

export const DEMO_NEWS = [
  { id: 'n1', title: 'Rainfall Alert – Mashonaland East', content: 'Moderate to heavy rains expected Thursday through Saturday. Secure grain stores and prepare drainage channels.', created_at: '2024-12-02T06:00:00Z' },
];

export const DEMO_FARMERS = [
  { id: 'F001', name: 'Takoda Mhere',  district: 'Marondera', plots: 3, land: '4.5', status: 'active',   crops: ['Maize', 'Sorghum'] },
  { id: 'F002', name: 'Rudo Chimbi',   district: 'Mutare',    plots: 2, land: '2.8', status: 'active',   crops: ['Tobacco'] },
  { id: 'F003', name: 'Blessing Moyo', district: 'Gweru',     plots: 4, land: '6.1', status: 'active',   crops: ['Millet', 'Sorghum'] },
  { id: 'F004', name: 'Farai Ncube',   district: 'Bulawayo',  plots: 1, land: '1.2', status: 'inactive', crops: ['Maize'] },
  { id: 'F005', name: 'Chenai Dube',   district: 'Chinhoyi',  plots: 2, land: '3.0', status: 'active',   crops: ['Maize'] },
  { id: 'F006', name: 'Simba Mutasa',  district: 'Harare',    plots: 5, land: '8.4', status: 'active',   crops: ['Tobacco', 'Maize'] },
];

export const ANALYTICS_DATA = {
  labels:       ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  temperature:  [26, 28, 31, 29, 27, 30, 28],
  soilMoisture: [42, 38, 35, 40, 45, 43, 41],
  rainfall:     [0,  0,  12,  4,  0,  0,  8],
};
