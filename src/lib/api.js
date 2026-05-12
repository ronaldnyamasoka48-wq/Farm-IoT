/**
 * FarmIT Zimbabwe – API client for the XAMPP PHP backend.
 * All fetch calls go here so swapping the backend only changes this file.
 */

import { API_BASE } from './data';

async function request(path, options = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...options.headers },
      ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    // Silently return null so callers fall back to demo data
    console.warn(`[FarmIT API] ${options.method ?? 'GET'} ${path} failed:`, err.message);
    return null;
  }
}

export const api = {
  // ── Readings ────────────────────────────────────────────────────────────────
  getReadings:  (limit = 20)  => request(`/readings?limit=${limit}`),
  postReading:  (body)        => request('/readings',      { method: 'POST', body: JSON.stringify(body) }),

  // ── Crops ───────────────────────────────────────────────────────────────────
  getCrops:     ()            => request('/crops'),
  postCrop:     (body)        => request('/crops',         { method: 'POST', body: JSON.stringify(body) }),

  // ── Announcements ───────────────────────────────────────────────────────────
  getAnnouncements: ()        => request('/announcements'),
  postAnnouncement: (body)    => request('/announcements', { method: 'POST', body: JSON.stringify(body) }),

  // ── Weather news ────────────────────────────────────────────────────────────
  getWeather:   ()            => request('/weather'),
  postWeather:  (body)        => request('/weather',       { method: 'POST', body: JSON.stringify(body) }),

  // ── Nodes ───────────────────────────────────────────────────────────────────
  getNodes:     ()            => request('/nodes'),
  upsertNode:   (body)        => request('/nodes',         { method: 'POST', body: JSON.stringify(body) }),

  // ── Auth ─────────────────────────────────────────────────────────────────────
  login:        (body)        => request('/auth',          { method: 'POST', body: JSON.stringify(body) }),

  // ── Farmers ──────────────────────────────────────────────────────────────────
  getFarmers:   ()            => request('/farmers'),
  postFarmer:   (body)        => request('/farmers',       { method: 'POST', body: JSON.stringify(body) }),
};
