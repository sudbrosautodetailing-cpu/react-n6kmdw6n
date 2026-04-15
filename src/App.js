import React, { useState, useEffect, useCallback } from "react";

const SUPABASE_URL = "https://zcwmvtnpgwcsgvwralpj.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpjd212dG5wZ3djc2d2d3JhbHBqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxOTkxMjEsImV4cCI6MjA5MTc3NTEyMX0.GqHr3uwdbJECm_dPyiPumiWagsQFyP4qJZKkfC2t1nE";
const ADMIN_PASSWORD = "sudbros2026";

const sb = {
  async query(table, opts = {}) {
    let url = `${SUPABASE_URL}/rest/v1/${table}?`;
    if (opts.select) url += `select=${opts.select}&`;
    if (opts.filter) url += `${opts.filter}&`;
    if (opts.order) url += `order=${opts.order}&`;
    const r = await fetch(url, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
    return r.json();
  },
  async insert(table, data) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(data)
    });
    return r.json();
  },
  async update(table, id, data) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, {
      method: "PATCH",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    return r.ok;
  },
  async delete(table, id) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    return r.ok;
  }
};

function parsePrice(t) {
  if (!t) return 0;
  for (const p of [/\$(\d+(?:\.\d{2})?)/, /starts?\s+(?:at\s+)?\$?(\d+)/i, /(\d+(?:\.\d{2})?)\s*dollars?/i]) {
    const m = t.match(p); if (m) return parseFloat(m[1]);
  }
  return 0;
}
function parseVehicle(title, notes) {
  return ((title || "") + " " + (notes || "")).toUpperCase().includes("TRUCK") ? "TRUCK" : "VAN";
}
function getMapsUrl(a) { return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(a)}`; }
const uid = () => "x" + Date.now() + Math.random().toString(36).slice(2, 6);
function formatDateLocal(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function todayStr() { return formatDateLocal(new Date()); }

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800&family=Barlow:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #070809; --s1: #0d1014; --s2: #131820; --s3: #1a2030; --b1: #1e2535; --b2: #28334d;
    --accent: #00d4ff; --adim: rgba(0,212,255,0.08); --green: #00e896; --gdim: rgba(0,232,150,0.08);
    --red: #ff3d57; --rdim: rgba(255,61,87,0.08); --yellow: #ffb800; --ydim: rgba(255,184,0,0.08);
    --orange: #ff7043; --text: #dde3f0; --t2: #8896b0; --muted: #4a566e;
    --truck: #ff7043; --van: #00d4ff;
    --fh: 'Barlow Condensed', sans-serif; --fb: 'Barlow', sans-serif; --r: 12px; --rl: 16px;
  }
  html { font-size: 16px; }
  body { background: var(--bg); color: var(--text); font-family: var(--fb); -webkit-font-smoothing: antialiased; }
  ::-webkit-scrollbar { width: 3px; } ::-webkit-scrollbar-thumb { background: var(--b2); border-radius: 3px; }

  .app { display: flex; flex-direction: column; min-height: 100vh; }
  @media (min-width: 768px) { .app { flex-direction: row; height: 100vh; overflow: hidden; } }

  /* BOTTOM NAV */
  .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; z-index: 50; background: var(--s1); border-top: 1px solid var(--b1); display: flex; padding-bottom: env(safe-area-inset-bottom); }
  @media (min-width: 768px) { .bottom-nav { display: none; } }
  .bnav-btn { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px 4px; background: none; border: none; color: var(--muted); font-family: var(--fb); font-size: 10px; font-weight: 600; cursor: pointer; gap: 3px; position: relative; -webkit-tap-highlight-color: transparent; }
  .bnav-btn.active { color: var(--accent); }
  .bnav-pill { position: absolute; top: 5px; right: calc(50% - 16px); background: var(--yellow); color: #000; border-radius: 20px; padding: 1px 5px; font-size: 9px; font-weight: 800; }

  /* SIDEBAR */
  .sb { display: none; }
  @media (min-width: 768px) { .sb { display: flex; flex-direction: column; width: 220px; min-width: 220px; background: var(--s1); border-right: 1px solid var(--b1); } }
  .sb-logo { padding: 22px 20px 18px; border-bottom: 1px solid var(--b1); }
  .sb-name { font-family: var(--fh); font-size: 28px; font-weight: 800; letter-spacing: 3px; color: var(--accent); line-height: 1; }
  .sb-sub { font-size: 9px; letter-spacing: 3px; color: var(--muted); margin-top: 3px; font-weight: 600; }
  .sb-live { display: flex; align-items: center; gap: 5px; margin-top: 7px; }
  .live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green); animation: blink 2s infinite; }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
  .live-txt { font-size: 9px; color: var(--green); font-weight: 700; letter-spacing: 2px; }
  .sb-sec { font-size: 9px; letter-spacing: 2px; color: var(--muted); padding: 14px 20px 5px; font-weight: 700; }
  .nb { display: flex; align-items: center; gap: 10px; padding: 10px 20px; background: none; border: none; border-left: 2px solid transparent; color: var(--t2); font-family: var(--fb); font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.15s; width: 100%; text-align: left; }
  .nb:hover { color: var(--text); background: var(--s2); }
  .nb.active { color: var(--accent); background: var(--adim); border-left-color: var(--accent); }
  .nb-pill { margin-left: auto; background: var(--yellow); color: #000; border-radius: 20px; padding: 2px 7px; font-size: 11px; font-weight: 800; }
  .sb-sp { flex: 1; }
  .sb-bot { padding: 12px; border-top: 1px solid var(--b1); display: flex; flex-direction: column; gap: 7px; }
  .sw { width: 100%; padding: 9px 12px; background: var(--s2); border: 1px solid var(--b1); border-radius: var(--r); font-family: var(--fb); font-size: 13px; font-weight: 600; color: var(--t2); cursor: pointer; transition: all 0.15s; display: flex; align-items: center; justify-content: center; gap: 7px; }
  .sw:hover { color: var(--text); border-color: var(--b2); }

  .main { flex: 1; display: flex; flex-direction: column; overflow: hidden; min-width: 0; }
  .topbar { height: 58px; background: var(--s1); border-bottom: 1px solid var(--b1); padding: 0 18px; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; }
  .topbar-title { font-family: var(--fh); font-size: 24px; font-weight: 700; letter-spacing: 2px; }
  .topbar-right { display: flex; align-items: center; gap: 8px; }
  .pill { padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 1px; }
  .pill-admin { background: var(--adim); color: var(--accent); border: 1px solid rgba(0,212,255,0.2); }
  .pill-det { background: var(--gdim); color: var(--green); border: 1px solid rgba(0,232,150,0.2); }
  .content { flex: 1; overflow-y: auto; padding: 18px 16px 90px; }
  @media (min-width: 768px) { .content { padding: 24px 28px 24px; } }

  .vtag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 5px; font-size: 11px; font-weight: 800; letter-spacing: 1px; }
  .vtag-truck { background: rgba(255,112,67,0.15); color: var(--truck); border: 1px solid rgba(255,112,67,0.3); }
  .vtag-van { background: rgba(0,212,255,0.12); color: var(--van); border: 1px solid rgba(0,212,255,0.25); }

  .stat-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 10px; margin-bottom: 20px; }
  @media (min-width: 480px) { .stat-grid { grid-template-columns: repeat(3,1fr); } }
  @media (min-width: 900px) { .stat-grid { grid-template-columns: repeat(5,1fr); } }
  .stat { background: var(--s1); border: 1px solid var(--b1); border-radius: var(--rl); padding: 16px; }
  .stat-l { font-size: 10px; letter-spacing: 1.5px; color: var(--muted); font-weight: 700; margin-bottom: 6px; }
  .stat-v { font-family: var(--fh); font-size: 36px; font-weight: 700; line-height: 1; }
  .stat-s { font-size: 12px; color: var(--muted); margin-top: 4px; }

  .card { background: var(--s1); border: 1px solid var(--b1); border-radius: var(--rl); padding: 18px; }
  .card-grid { display: grid; grid-template-columns: 1fr; gap: 14px; }
  @media (min-width: 600px) { .card-grid { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); } }

  .jc { background: var(--s1); border: 1px solid var(--b1); border-radius: var(--rl); padding: 16px; position: relative; overflow: hidden; margin-bottom: 0; }
  .jc-started { border-color: rgba(255,184,0,0.4) !important; }
  .jc-stripe { position: absolute; top: 0; left: 0; right: 0; height: 4px; }
  .jc-stripe-truck { background: linear-gradient(90deg, var(--truck), transparent); }
  .jc-stripe-van { background: linear-gradient(90deg, var(--van), transparent); }
  .jc-stripe-started { background: linear-gradient(90deg, var(--yellow), transparent); }
  .jc-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 10px; margin-top: 6px; }
  .jc-title { font-family: var(--fh); font-weight: 700; font-size: 17px; letter-spacing: 0.5px; line-height: 1.3; flex: 1; }
  .jc-client { font-size: 13px; color: var(--t2); margin-top: 2px; }
  .jc-meta { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
  .jc-row { display: flex; align-items: flex-start; gap: 7px; font-size: 13px; color: var(--t2); }
  .jc-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; }
  .tag { background: var(--s2); border: 1px solid var(--b1); border-radius: 6px; padding: 3px 9px; font-size: 12px; color: var(--t2); }
  .jc-notes { font-size: 12px; color: var(--muted); font-style: italic; margin-bottom: 10px; border-left: 2px solid var(--b2); padding-left: 9px; }
  .jc-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px solid var(--b1); gap: 8px; flex-wrap: wrap; }
  .jc-pay { font-family: var(--fh); font-size: 32px; font-weight: 700; color: var(--green); }
  .jc-pay-zero { color: var(--muted); font-size: 18px; }
  .jc-actions { display: flex; gap: 6px; flex-wrap: wrap; }

  .badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 700; white-space: nowrap; }
  .badge-open { background: var(--gdim); color: var(--green); }
  .badge-pending { background: var(--ydim); color: var(--yellow); }
  .badge-filled { background: var(--adim); color: var(--accent); }
  .badge-started { background: rgba(255,184,0,0.15); color: var(--yellow); border: 1px solid rgba(255,184,0,0.3); }
  .badge-completed { background: rgba(74,86,110,0.2); color: var(--muted); }
  .badge-denied { background: var(--rdim); color: var(--red); }
  .badge-approved { background: var(--adim); color: var(--accent); }
  .bdot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

  .btn { display: inline-flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 9px; font-family: var(--fb); font-size: 14px; font-weight: 600; cursor: pointer; border: none; transition: all 0.15s; white-space: nowrap; -webkit-tap-highlight-color: transparent; }
  .btn-primary { background: var(--accent); color: #000; } .btn-primary:hover { background: #00b8e0; }
  .btn-ghost { background: transparent; color: var(--t2); border: 1px solid var(--b2); } .btn-ghost:hover { color: var(--text); }
  .btn-green { background: var(--gdim); color: var(--green); border: 1px solid rgba(0,232,150,0.25); } .btn-green:hover { background: rgba(0,232,150,0.18); }
  .btn-red { background: var(--rdim); color: var(--red); border: 1px solid rgba(255,61,87,0.25); } .btn-red:hover { background: rgba(255,61,87,0.2); }
  .btn-yellow { background: var(--ydim); color: var(--yellow); border: 1px solid rgba(255,184,0,0.25); } .btn-yellow:hover { background: rgba(255,184,0,0.18); }
  .btn-sm { padding: 7px 13px; font-size: 13px; }
  .btn:disabled { opacity: 0.35; cursor: not-allowed; }

  .sec-hdr { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; flex-wrap: wrap; gap: 10px; }
  .sec-title { font-family: var(--fh); font-size: 22px; font-weight: 700; letter-spacing: 1px; }
  .sec-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .filter-row { display: flex; gap: 7px; margin-bottom: 16px; flex-wrap: wrap; }

  .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.85); backdrop-filter: blur(6px); display: flex; align-items: flex-end; justify-content: center; z-index: 100; }
  @media (min-width: 600px) { .overlay { align-items: center; padding: 20px; } }
  .modal { background: var(--s1); border: 1px solid var(--b2); border-radius: 20px 20px 0 0; padding: 24px; width: 100%; max-height: 92vh; overflow-y: auto; animation: slideUp 0.25s ease; }
  @media (min-width: 600px) { .modal { border-radius: var(--rl); max-width: 500px; animation: mIn 0.2s ease; } }
  @keyframes slideUp { from{transform:translateY(100%)} to{transform:none} }
  @keyframes mIn { from{opacity:0;transform:translateY(8px) scale(0.97)} to{opacity:1;transform:none} }
  .modal-title { font-family: var(--fh); font-size: 24px; font-weight: 700; letter-spacing: 1px; margin-bottom: 18px; }
  .fg { margin-bottom: 14px; }
  .fl { display: block; font-size: 12px; font-weight: 700; letter-spacing: 0.5px; color: var(--t2); margin-bottom: 6px; }
  .fi, .fta { width: 100%; background: var(--s2); border: 1px solid var(--b2); border-radius: 9px; padding: 12px 14px; color: var(--text); font-family: var(--fb); font-size: 16px; transition: border-color 0.15s; }
  .fi:focus, .fta:focus { outline: none; border-color: var(--accent); }
  .fta { resize: vertical; min-height: 80px; }
  .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .modal-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px; }

  .tw { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { text-align: left; padding: 10px 14px; font-size: 10px; letter-spacing: 1.5px; color: var(--muted); font-weight: 700; border-bottom: 1px solid var(--b1); }
  td { padding: 13px 14px; border-bottom: 1px solid var(--b1); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: var(--s2); }

  .tabs { display: flex; gap: 2px; background: var(--s2); border: 1px solid var(--b1); border-radius: var(--r); padding: 3px; margin-bottom: 18px; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .tab { flex-shrink: 0; padding: 9px 14px; border-radius: 9px; border: none; background: none; font-family: var(--fb); font-size: 13px; font-weight: 600; color: var(--muted); cursor: pointer; transition: all 0.15s; white-space: nowrap; }
  .tab.active { background: var(--s1); color: var(--text); box-shadow: 0 1px 4px rgba(0,0,0,0.4); }

  .cal-wrap { background: var(--s1); border: 1px solid var(--b1); border-radius: var(--rl); overflow: hidden; }
  .cal-header { display: grid; grid-template-columns: repeat(7,1fr); border-bottom: 1px solid var(--b1); }
  .cal-day-name { padding: 10px 4px; text-align: center; font-size: 10px; letter-spacing: 1px; color: var(--muted); font-weight: 700; font-family: var(--fh); }
  .cal-grid { display: grid; grid-template-columns: repeat(7,1fr); }
  .cal-cell { min-height: 80px; border-right: 1px solid var(--b1); border-bottom: 1px solid var(--b1); padding: 5px; }
  @media (min-width: 600px) { .cal-cell { min-height: 110px; padding: 7px; } }
  .cal-cell:nth-child(7n) { border-right: none; }
  .cal-cell-today { background: rgba(0,212,255,0.04); }
  .cal-date { font-family: var(--fh); font-size: 13px; font-weight: 700; color: var(--muted); margin-bottom: 3px; display: inline-block; width: 24px; height: 24px; line-height: 24px; text-align: center; border-radius: 50%; }
  .cal-date-today { background: var(--accent); color: #000; }
  .cal-event { border-radius: 5px; padding: 3px 5px; margin-bottom: 2px; cursor: pointer; }
  .cal-event-title { font-size: 9px; font-weight: 700; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (min-width: 600px) { .cal-event-title { font-size: 10px; } }
  .cal-event-sub { font-size: 8px; opacity: 0.8; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (min-width: 600px) { .cal-event-sub { font-size: 9px; } }
  .ev-assigned { background: rgba(0,212,255,0.2); border-left: 3px solid var(--accent); }
  .ev-started { background: rgba(255,184,0,0.2); border-left: 3px solid var(--yellow); }
  .ev-completed { background: rgba(74,86,110,0.15); border-left: 3px solid var(--muted); opacity: 0.5; }
  .ev-open-truck { background: rgba(255,112,67,0.15); border-left: 3px solid var(--truck); }
  .ev-open-van { background: rgba(0,212,255,0.1); border-left: 3px solid rgba(0,212,255,0.5); }
  .ev-my-pending { background: rgba(255,184,0,0.08); border-left: 3px solid rgba(255,184,0,0.3); opacity: 0.6; }
  .ev-my-approved { background: rgba(0,232,150,0.18); border-left: 3px solid var(--green); }
  .cal-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .cal-month { font-family: var(--fh); font-size: 24px; font-weight: 700; letter-spacing: 1px; }

  .popup { position: fixed; z-index: 200; background: var(--s1); border: 1px solid var(--b2); border-radius: var(--rl); padding: 18px; width: 310px; box-shadow: 0 16px 48px rgba(0,0,0,0.7); animation: mIn 0.15s ease; }
  .popup-title { font-family: var(--fh); font-size: 17px; font-weight: 700; margin-bottom: 10px; line-height: 1.3; }
  .popup-row { display: flex; align-items: flex-start; gap: 7px; font-size: 13px; color: var(--t2); margin-bottom: 6px; }
  .popup-section { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--b1); }
  .popup-sec-title { font-size: 10px; letter-spacing: 2px; color: var(--muted); font-weight: 700; margin-bottom: 7px; }
  .popup-person { display: flex; align-items: center; justify-content: space-between; padding: 7px 10px; border-radius: 8px; margin-bottom: 5px; }
  .popup-person-approved { background: var(--adim); border: 1px solid rgba(0,212,255,0.2); }
  .popup-person-pending { background: rgba(74,86,110,0.12); border: 1px solid var(--b1); }
  .popup-person-name { font-size: 13px; font-weight: 600; }

  .req { background: var(--s2); border: 1px solid var(--b1); border-radius: var(--r); padding: 13px; margin-top: 8px; display: flex; align-items: flex-start; gap: 10px; }
  .req-info { flex: 1; min-width: 0; }
  .req-name { font-weight: 600; font-size: 14px; }
  .req-meta { font-size: 12px; color: var(--muted); margin-top: 2px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .req-msg { font-size: 12px; color: var(--t2); font-style: italic; margin-top: 6px; border-left: 2px solid var(--b2); padding-left: 8px; }
  .req-actions { display: flex; gap: 6px; flex-shrink: 0; flex-wrap: wrap; }

  .d-header { background: linear-gradient(135deg,#0a1420,#0f1c2e); border: 1px solid rgba(0,212,255,0.1); border-radius: var(--rl); padding: 18px 20px; margin-bottom: 18px; display: flex; align-items: center; gap: 14px; }
  .avatar { width: 46px; height: 46px; border-radius: 50%; background: rgba(0,212,255,0.1); border: 2px solid rgba(0,212,255,0.3); display: flex; align-items: center; justify-content: center; font-family: var(--fh); font-size: 20px; font-weight: 700; color: var(--accent); flex-shrink: 0; }
  .d-name { font-weight: 600; font-size: 17px; }
  .d-meta { font-size: 13px; color: var(--t2); margin-top: 2px; }

  .det-btn { display: flex; align-items: center; gap: 14px; width: 100%; background: var(--s2); border: 1px solid var(--b1); border-radius: var(--r); padding: 14px 16px; margin-bottom: 9px; cursor: pointer; transition: all 0.15s; -webkit-tap-highlight-color: transparent; }
  .det-btn:hover, .det-btn:active { border-color: var(--accent); }
  .db-name { font-weight: 600; color: var(--text); font-size: 16px; text-align: left; }
  .db-meta { font-size: 12px; color: var(--muted); text-align: left; margin-top: 2px; }

  .det-card { background: var(--s2); border: 1px solid var(--b1); border-radius: var(--rl); padding: 16px; display: flex; align-items: center; gap: 14px; margin-bottom: 10px; }
  .det-card-info { flex: 1; }
  .det-card-name { font-weight: 700; font-size: 15px; }
  .det-card-sub { font-size: 12px; color: var(--t2); margin-top: 3px; }
  .det-card-actions { display: flex; gap: 7px; flex-shrink: 0; }

  .notif { background: var(--ydim); border: 1px solid rgba(255,184,0,0.2); border-radius: 9px; padding: 12px 16px; font-size: 13px; color: var(--yellow); margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }

  .toast { position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%); z-index: 300; background: var(--s2); border: 1px solid var(--b2); border-left: 3px solid var(--green); border-radius: 12px; padding: 12px 20px; font-size: 14px; font-weight: 600; box-shadow: 0 8px 32px rgba(0,0,0,0.5); white-space: nowrap; animation: tIn 0.2s ease; }
  @media (min-width: 768px) { .toast { bottom: 24px; left: auto; right: 24px; transform: none; } }
  @keyframes tIn { from{opacity:0;transform:translateX(-50%) translateY(6px)} to{opacity:1;transform:translateX(-50%)} }
  @media (min-width: 768px) { @keyframes tIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} } }

  .loading { display: flex; align-items: center; justify-content: center; height: 200px; gap: 12px; color: var(--muted); font-size: 14px; }
  .spinner { width: 20px; height: 20px; border: 2px solid var(--b2); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.7s linear infinite; }
  @keyframes spin { to{transform:rotate(360deg)} }
  .empty { text-align: center; padding: 60px 20px; }
  .ei { font-size: 40px; opacity: 0.25; margin-bottom: 10px; }
  .et { font-size: 14px; color: var(--muted); }
  .map-link { display: inline-flex; align-items: center; gap: 6px; padding: 7px 13px; border-radius: 9px; font-size: 13px; font-weight: 700; background: rgba(255,112,67,0.12); color: var(--orange); border: 1px solid rgba(255,112,67,0.25); text-decoration: none; }
  .act-item { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--b1); }
  .act-item:last-child { border-bottom: none; }
  .act-av { width: 32px; height: 32px; border-radius: 50%; background: var(--s3); border: 1px solid var(--b2); display: flex; align-items: center; justify-content: center; font-family: var(--fh); font-size: 14px; font-weight: 700; color: var(--accent); flex-shrink: 0; }

  .login-screen { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: var(--bg); padding: 20px; }
  .login-box { width: 100%; max-width: 380px; }
  .login-logo { text-align: center; margin-bottom: 36px; }
  .login-logo-text { font-family: var(--fh); font-size: 56px; font-weight: 800; letter-spacing: 5px; color: var(--accent); line-height: 1; }
  .login-logo-sub { font-size: 11px; letter-spacing: 4px; color: var(--muted); margin-top: 4px; font-weight: 700; }
  .login-card { background: var(--s1); border: 1px solid var(--b1); border-radius: 20px; padding: 32px; }
  .login-title { font-family: var(--fh); font-size: 22px; font-weight: 700; letter-spacing: 1px; margin-bottom: 22px; color: var(--t2); }
  .login-err { background: var(--rdim); border: 1px solid rgba(255,61,87,0.25); border-radius: 9px; padding: 10px 14px; font-size: 13px; color: var(--red); margin-bottom: 16px; text-align: center; }
  .login-input { width: 100%; background: var(--s2); border: 1px solid var(--b2); border-radius: 10px; padding: 14px 16px; color: var(--text); font-family: var(--fb); font-size: 18px; transition: border-color 0.15s; letter-spacing: 3px; margin-bottom: 16px; }
  .login-input:focus { outline: none; border-color: var(--accent); }
  .login-btn { width: 100%; padding: 14px; background: var(--accent); color: #000; border: none; border-radius: 10px; font-family: var(--fh); font-size: 20px; font-weight: 700; letter-spacing: 2px; cursor: pointer; }
  .login-hint { text-align: center; margin-top: 14px; font-size: 12px; color: var(--muted); }
  .det-login-wrap { max-width: 400px; margin: 0 auto; padding: 20px 16px 100px; }

  .flex{display:flex} .flex-col{display:flex;flex-direction:column}
  .gap6{gap:6px} .gap8{gap:8px} .gap12{gap:12px} .gap16{gap:16px}
  .items-center{align-items:center} .justify-between{justify-content:space-between}
  .ml-auto{margin-left:auto} .w100{width:100%}
  .mb8{margin-bottom:8px} .mb12{margin-bottom:12px} .mb16{margin-bottom:16px} .mb20{margin-bottom:20px}
  .mt6{margin-top:6px} .mt8{margin-top:8px} .mt12{margin-top:12px}
  .t-muted{color:var(--muted)} .t-sm{font-size:13px} .fw6{font-weight:600}
  .fh{font-family:var(--fh);font-weight:700}
  .c-green{color:var(--green)} .c-accent{color:var(--accent)} .c-yellow{color:var(--yellow)} .c-red{color:var(--red)} .c-orange{color:var(--orange)}
`;

const I = ({ n, s = 16 }) => {
  const d = {
    grid:"M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
    list:"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    users:"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    check:"M20 6L9 17l-5-5", x:"M18 6L6 18M6 6l12 12", plus:"M12 5v14M5 12h14",
    clock:"M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zM12 6v6l4 2",
    map:"M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    nav:"M3 11l19-9-9 19-2-8-8-2z",
    cal:"M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM16 2v4M8 2v4M3 10h18",
    trending:"M23 6l-9.5 9.5-5-5L1 18M17 6h6v6",
    refresh:"M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
    logout:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    tool:"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
    bell:"M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
    play:"M5 3l14 9-14 9V3z",
    inbox:"M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
    lock:"M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4",
    edit:"M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
    trash:"M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6",
    chevl:"M15 18l-6-6 6-6", chevr:"M9 18l6-6-6-6",
    unlink:"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:s,height:s,flexShrink:0}}><path d={d[n]||""}/></svg>;
};

function Badge({status}) {
  const map={open:["open","Open"],pending:["pending","Pending"],filled:["filled","Assigned"],started:["started","In Progress"],completed:["completed","Completed"],denied:["denied","Denied"],approved:["approved","Approved"]};
  const [cls,label]=map[status]||["open",status];
  return <span className={`badge badge-${cls}`}><span className="bdot"/>{label}</span>;
}
function VTag({vehicle}) {
  const v=(vehicle||"VAN").toUpperCase();
  return <span className={`vtag vtag-${v.toLowerCase()}`}>{v}</span>;
}
function Toast({msg,onDone}) {
  useEffect(()=>{const t=setTimeout(onDone,3000);return()=>clearTimeout(t);},[]);
  return <div className="toast">✓ {msg}</div>;
}

// ─── SHARED CALENDAR ─────────────────────────────────────────────────────────
function SharedCalendar({jobs,requests,isAdmin,myDetailerId,onApprove,onDeny}) {
  const today=new Date();
  const [year,setYear]=useState(today.getFullYear());
  const [month,setMonth]=useState(today.getMonth());
  const [popup,setPopup]=useState(null);
  const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const firstDay=new Date(year,month,1);
  const lastDay=new Date(year,month+1,0);
  const pad=firstDay.getDay();
  const cells=Array.from({length:Math.ceil((pad+lastDay.getDate())/7)*7},(_,i)=>{const n=i-pad+1;return(n>=1&&n<=lastDay.getDate())?new Date(year,month,n):null;});
  const jobsForDay=date=>{if(!date)return[];const ds=formatDateLocal(date);return jobs.filter(j=>j.date===ds);};
  const getEventStyle=job=>{
    if(job.status==="completed")return{cls:"ev-completed",label:null};
    if(job.status==="started")return{cls:"ev-started",label:job.assigned_to||"Active"};
    if(job.status==="filled")return{cls:"ev-assigned",label:job.assigned_to};
    const v=parseVehicle(job.title,job.notes);
    const cls=v==="TRUCK"?"ev-open-truck":"ev-open-van";
    if(myDetailerId){const myReq=requests.find(r=>r.job_id===job.id&&r.detailer_id===myDetailerId);if(myReq&&myReq.status==="pending")return{cls:"ev-my-pending",label:"Pending"};}
    return{cls,label:null};
  };
  const getRequesters=jobId=>requests.filter(r=>r.job_id===jobId&&(r.status==="pending"||r.status==="approved"));
  const prevMonth=()=>month===0?[setMonth(11),setYear(y=>y-1)]:setMonth(m=>m-1);
  const nextMonth=()=>month===11?[setMonth(0),setYear(y=>y+1)]:setMonth(m=>m+1);
  const handleClick=(e,job)=>{e.stopPropagation();const rect=e.currentTarget.getBoundingClientRect();setPopup({job,x:Math.min(rect.left,window.innerWidth-320),y:Math.min(rect.bottom+6,window.innerHeight-340)});};
  return (
    <div onClick={()=>setPopup(null)}>
      <div className="cal-nav">
        <button className="btn btn-ghost btn-sm" onClick={prevMonth}><I n="chevl" s={16}/></button>
        <div className="cal-month">{MONTHS[month]} {year}</div>
        <button className="btn btn-ghost btn-sm" onClick={nextMonth}><I n="chevr" s={16}/></button>
      </div>
      <div className="flex gap8 mb16" style={{flexWrap:"wrap"}}>
        <div className="flex items-center gap6 t-sm t-muted"><div style={{width:12,height:12,borderRadius:3,background:"rgba(0,212,255,0.2)",borderLeft:"3px solid var(--accent)"}}/>Assigned</div>
        <div className="flex items-center gap6 t-sm t-muted"><div style={{width:12,height:12,borderRadius:3,background:"rgba(255,184,0,0.2)",borderLeft:"3px solid var(--yellow)"}}/>In Progress</div>
        <div className="flex items-center gap6 t-sm t-muted"><div style={{width:12,height:12,borderRadius:3,background:"rgba(255,112,67,0.15)",borderLeft:"3px solid var(--truck)"}}/>Open (Truck)</div>
        <div className="flex items-center gap6 t-sm t-muted"><div style={{width:12,height:12,borderRadius:3,background:"rgba(0,212,255,0.1)",borderLeft:"3px solid rgba(0,212,255,0.5)"}}/>Open (Van)</div>
      </div>
      <div className="cal-wrap">
        <div className="cal-header">{DAYS.map(d=><div key={d} className="cal-day-name">{d}</div>)}</div>
        <div className="cal-grid">
          {cells.map((date,i)=>{
            if(!date)return<div key={i} className="cal-cell" style={{opacity:0.2}}/>;
            const isToday=formatDateLocal(date)===todayStr();
            const dayJobs=jobsForDay(date);
            return(
              <div key={i} className={`cal-cell ${isToday?"cal-cell-today":""}`}>
                <div className={`cal-date ${isToday?"cal-date-today":""}`}>{date.getDate()}</div>
                {dayJobs.map(job=>{
                  const{cls,label}=getEventStyle(job);
                  const p=job.pay||parsePrice(job.title);
                  const reqs=getRequesters(job.id);
                  return(
                    <div key={job.id} className={`cal-event ${cls}`} onClick={e=>handleClick(e,job)}>
                      <div className="cal-event-title">{job.title.replace(/\$\d+/g,"").replace(/[-–]/g,"").trim().slice(0,18)}</div>
                      <div className="cal-event-sub">
                        {job.time}{p>0?` · $${p}`:""}
                        {label&&<span style={{color:"var(--accent)",fontWeight:700}}> · {label}</span>}
                        {isAdmin&&!job.assigned_to&&reqs.length>0&&<span style={{color:"var(--yellow)",fontWeight:700}}> · {reqs.length}req</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {popup&&(()=>{
        const job=popup.job;
        const p=job.pay||parsePrice(job.title);
        const v=parseVehicle(job.title,job.notes);
        const allReqs=requests.filter(r=>r.job_id===job.id);
        return(
          <div className="popup" style={{top:popup.y,left:popup.x}} onClick={e=>e.stopPropagation()}>
            <div className="flex justify-between items-center mb8">
              <div className="flex gap6 items-center"><VTag vehicle={v}/><Badge status={job.status}/></div>
              <button className="btn btn-ghost btn-sm" style={{padding:"3px 7px"}} onClick={()=>setPopup(null)}><I n="x" s={14}/></button>
            </div>
            <div className="popup-title">{job.title}</div>
            <div className="popup-row"><I n="map" s={13}/>{job.address}</div>
            <div className="popup-row"><I n="clock" s={13}/>{job.date} @ {job.time}</div>
            {p>0&&<div style={{fontFamily:"var(--fh)",fontSize:24,color:"var(--green)",marginTop:4}}>${p}</div>}
            {job.address&&job.address!=="See GHL for address"&&(<a href={getMapsUrl(job.address)} target="_blank" rel="noreferrer" className="map-link mt8" style={{display:"inline-flex",marginTop:10}}><I n="nav" s={13}/>Directions</a>)}
            {allReqs.length>0&&(
              <div className="popup-section">
                <div className="popup-sec-title">PEOPLE</div>
                {allReqs.map(req=>(
                  <div key={req.id} className={`popup-person ${req.status==="approved"?"popup-person-approved":"popup-person-pending"}`}>
                    <div>
                      <div className="popup-person-name">{req.detailer_name}</div>
                      <div style={{fontSize:11,color:req.status==="approved"?"var(--accent)":req.status==="denied"?"var(--red)":"var(--yellow)"}}>
                        {req.status==="approved"?"✓ Assigned":req.status==="denied"?"✗ Declined":"⏳ Requested"}
                      </div>
                    </div>
                    {isAdmin&&req.status==="pending"&&onApprove&&(
                      <div className="flex gap6">
                        <button className="btn btn-green btn-sm" onClick={()=>{onApprove(req);setPopup(null);}}><I n="check" s={12}/>OK</button>
                        <button className="btn btn-red btn-sm" onClick={()=>{onDeny(req);setPopup(null);}}><I n="x" s={12}/></button>
                      </div>
                    )}
                    {isAdmin&&req.status==="approved"&&<Badge status="approved"/>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

// ─── MY JOBS CALENDAR ────────────────────────────────────────────────────────
function MyJobsCalendar({jobs,requests,myDetailerId}) {
  const myReqs=requests.filter(r=>r.detailer_id===myDetailerId);
  const approvedIds=new Set(myReqs.filter(r=>r.status==="approved").map(r=>r.job_id));
  const pendingIds=new Set(myReqs.filter(r=>r.status==="pending").map(r=>r.job_id));
  const myJobs=jobs.filter(j=>approvedIds.has(j.id)||pendingIds.has(j.id));
  const today=new Date();
  const [year,setYear]=useState(today.getFullYear());
  const [month,setMonth]=useState(today.getMonth());
  const [popup,setPopup]=useState(null);
  const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const firstDay=new Date(year,month,1);
  const lastDay=new Date(year,month+1,0);
  const pad=firstDay.getDay();
  const cells=Array.from({length:Math.ceil((pad+lastDay.getDate())/7)*7},(_,i)=>{const n=i-pad+1;return(n>=1&&n<=lastDay.getDate())?new Date(year,month,n):null;});
  const jobsForDay=date=>{if(!date)return[];const ds=formatDateLocal(date);return myJobs.filter(j=>j.date===ds);};
  const getCls=job=>{if(approvedIds.has(job.id)){if(job.status==="started")return"ev-started";if(job.status==="completed")return"ev-completed";return"ev-my-approved";}return"ev-my-pending";};
  const prevMonth=()=>month===0?[setMonth(11),setYear(y=>y-1)]:setMonth(m=>m-1);
  const nextMonth=()=>month===11?[setMonth(0),setYear(y=>y+1)]:setMonth(m=>m+1);
  const handleClick=(e,job)=>{e.stopPropagation();const rect=e.currentTarget.getBoundingClientRect();setPopup({job,x:Math.min(rect.left,window.innerWidth-320),y:Math.min(rect.bottom+6,window.innerHeight-280)});};
  return (
    <div onClick={()=>setPopup(null)}>
      <div className="cal-nav">
        <button className="btn btn-ghost btn-sm" onClick={prevMonth}><I n="chevl" s={16}/></button>
        <div className="cal-month">{MONTHS[month]} {year}</div>
        <button className="btn btn-ghost btn-sm" onClick={nextMonth}><I n="chevr" s={16}/></button>
      </div>
      <div className="flex gap8 mb16" style={{flexWrap:"wrap"}}>
        <div className="flex items-center gap6 t-sm t-muted"><div style={{width:12,height:12,borderRadius:3,background:"rgba(0,232,150,0.18)",borderLeft:"3px solid var(--green)"}}/>Confirmed</div>
        <div className="flex items-center gap6 t-sm t-muted"><div style={{width:12,height:12,borderRadius:3,background:"rgba(255,184,0,0.08)",borderLeft:"3px solid rgba(255,184,0,0.3)",opacity:0.6}}/>Pending approval</div>
      </div>
      <div className="cal-wrap">
        <div className="cal-header">{DAYS.map(d=><div key={d} className="cal-day-name">{d}</div>)}</div>
        <div className="cal-grid">
          {cells.map((date,i)=>{
            if(!date)return<div key={i} className="cal-cell" style={{opacity:0.2}}/>;
            const isToday=formatDateLocal(date)===todayStr();
            const dayJobs=jobsForDay(date);
            return(
              <div key={i} className={`cal-cell ${isToday?"cal-cell-today":""}`}>
                <div className={`cal-date ${isToday?"cal-date-today":""}`}>{date.getDate()}</div>
                {dayJobs.map(job=>{
                  const p=job.pay||parsePrice(job.title);
                  const isPending=pendingIds.has(job.id)&&!approvedIds.has(job.id);
                  return(
                    <div key={job.id} className={`cal-event ${getCls(job)}`} onClick={e=>handleClick(e,job)}>
                      <div className="cal-event-title">{job.title.replace(/\$\d+/g,"").trim().slice(0,18)}</div>
                      <div className="cal-event-sub">{job.time}{p>0?` · $${p}`:""}  {isPending?"· Waiting":""}</div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {popup&&(()=>{
        const job=popup.job;const p=job.pay||parsePrice(job.title);const isPending=pendingIds.has(job.id)&&!approvedIds.has(job.id);
        return(
          <div className="popup" style={{top:popup.y,left:popup.x}} onClick={e=>e.stopPropagation()}>
            <div className="flex justify-between items-center mb8"><Badge status={isPending?"pending":job.status}/><button className="btn btn-ghost btn-sm" style={{padding:"3px 7px"}} onClick={()=>setPopup(null)}><I n="x" s={14}/></button></div>
            <div className="popup-title">{job.title}</div>
            <div className="popup-row"><I n="map" s={13}/>{job.address}</div>
            <div className="popup-row"><I n="clock" s={13}/>{job.date} @ {job.time}</div>
            {p>0&&<div style={{fontFamily:"var(--fh)",fontSize:24,color:"var(--green)",marginTop:4}}>${p}</div>}
            {isPending&&<div style={{marginTop:10,padding:"10px 12px",background:"var(--ydim)",borderRadius:9,fontSize:13,color:"var(--yellow)"}}>⏳ Waiting for admin approval</div>}
            {!isPending&&job.address&&job.address!=="See GHL for address"&&(<a href={getMapsUrl(job.address)} target="_blank" rel="noreferrer" className="map-link mt8" style={{display:"inline-flex",marginTop:10}}><I n="nav" s={13}/>Directions</a>)}
          </div>
        );
      })()}
    </div>
  );
}

// ─── ADMIN LOGIN ─────────────────────────────────────────────────────────────
function AdminLogin({onSuccess}) {
  const [pw,setPw]=useState(""); const [err,setErr]=useState(false);
  const submit=()=>{if(pw===ADMIN_PASSWORD)onSuccess();else{setErr(true);setPw("");setTimeout(()=>setErr(false),2000);}};
  return(
    <div className="login-screen">
      <div className="login-box">
        <div className="login-logo"><div className="login-logo-text">SUDBROS</div><div className="login-logo-sub">DISPATCH PLATFORM</div></div>
        <div className="login-card">
          <div className="login-title">ADMIN ACCESS</div>
          {err&&<div className="login-err">Incorrect password.</div>}
          <input className="login-input" type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="Password" autoFocus/>
          <button className="login-btn" onClick={submit}>ENTER</button>
          <div className="login-hint">SudBros admin only</div>
        </div>
      </div>
    </div>
  );
}

// ─── JOB CARD ────────────────────────────────────────────────────────────────
function JobCard({job,footer,showMap=false}) {
  const price=job.pay||parsePrice(job.title);
  const vehicle=parseVehicle(job.title,job.notes);
  const isStarted=job.status==="started";
  const sc=isStarted?"jc-stripe-started":vehicle==="TRUCK"?"jc-stripe-truck":"jc-stripe-van";
  return(
    <div className={`jc ${isStarted?"jc-started":""}`}>
      <div className={`jc-stripe ${sc}`}/>
      <div className="jc-header">
        <div style={{flex:1}}>
          <div className="jc-title">{job.title}</div>
          {job.client&&job.client!==job.title&&<div className="jc-client">{job.client}</div>}
        </div>
        <div className="flex flex-col gap6 items-center" style={{flexShrink:0}}><Badge status={job.status}/><VTag vehicle={vehicle}/></div>
      </div>
      <div className="jc-meta">
        <div className="jc-row"><I n="map" s={14}/>{job.address}</div>
        <div className="jc-row"><I n="clock" s={14}/>{job.date} @ {job.time}{job.duration?` · ${job.duration}`:""}</div>
        {job.assigned_to&&<div className="jc-row"><I n="users" s={14}/>Assigned: <span style={{color:"var(--accent)"}}>{job.assigned_to}</span></div>}
      </div>
      {job.equipment?.length>0&&<div className="jc-tags">{job.equipment.filter(e=>e!=="TRUCK"&&e!=="VAN").map(e=><span key={e} className="tag">{e}</span>)}</div>}
      {job.notes&&<div className="jc-notes">{job.notes}</div>}
      <div className="jc-footer">
        <div>{price>0?<span className="jc-pay">${price}</span>:<span className="jc-pay jc-pay-zero">TBD</span>}</div>
        <div className="jc-actions">
          {showMap&&job.address&&job.address!=="See GHL for address"&&(<a href={getMapsUrl(job.address)} target="_blank" rel="noreferrer" className="map-link"><I n="nav" s={14}/>Directions</a>)}
          {footer}
        </div>
      </div>
    </div>
  );
}

// ─── ADD JOB MODAL ───────────────────────────────────────────────────────────
function AddJobModal({onClose,onAdd}) {
  const [f,setF]=useState({title:"",client:"",address:"",date:"",time:"9:00 AM",pay:"",duration:"",equipment:"",notes:""});
  const set=(k,v)=>setF(p=>({...p,[k]:v}));
  const [saving,setSaving]=useState(false);
  const submit=async()=>{
    if(!f.title||!f.date)return;setSaving(true);
    const job={id:uid(),title:f.title,client:f.client||f.title,address:f.address,date:f.date,time:f.time,pay:Number(f.pay)||parsePrice(f.title),duration:f.duration,equipment:f.equipment.split(",").map(s=>s.trim()).filter(Boolean),notes:f.notes,status:"open",assigned_to:null,created_at:Date.now()};
    await sb.insert("jobs",job);onAdd(job);onClose();
  };
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-title">Post New Job</div>
        <div className="fg"><label className="fl">Job Title</label><input className="fi" value={f.title} onChange={e=>set("title",e.target.value)} placeholder="Full Detail $185 – 2022 Honda Civic"/></div>
        <div className="form-row">
          <div className="fg"><label className="fl">Client</label><input className="fi" value={f.client} onChange={e=>set("client",e.target.value)} placeholder="John Doe"/></div>
          <div className="fg"><label className="fl">Pay ($)</label><input className="fi" type="number" value={f.pay} onChange={e=>set("pay",e.target.value)} placeholder="Auto from title"/></div>
        </div>
        <div className="fg"><label className="fl">Address</label><input className="fi" value={f.address} onChange={e=>set("address",e.target.value)} placeholder="1234 Main St, Bellevue WA"/></div>
        <div className="form-row">
          <div className="fg"><label className="fl">Date</label><input className="fi" type="date" value={f.date} onChange={e=>set("date",e.target.value)}/></div>
          <div className="fg"><label className="fl">Time</label><input className="fi" value={f.time} onChange={e=>set("time",e.target.value)} placeholder="9:00 AM"/></div>
        </div>
        <div className="form-row">
          <div className="fg"><label className="fl">Duration</label><input className="fi" value={f.duration} onChange={e=>set("duration",e.target.value)} placeholder="3–4 hrs"/></div>
          <div className="fg"><label className="fl">Equipment</label><input className="fi" value={f.equipment} onChange={e=>set("equipment",e.target.value)} placeholder="Foam cannon, DA polisher"/></div>
        </div>
        <div className="fg"><label className="fl">Notes</label><textarea className="fta" value={f.notes} onChange={e=>set("notes",e.target.value)} placeholder="Special instructions..."/></div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>{saving?"Posting...":"Post Job"}</button>
        </div>
      </div>
    </div>
  );
}

// ─── DETAILER MODAL ──────────────────────────────────────────────────────────
function DetailerModal({detailer,onClose,onSave}) {
  const isNew=!detailer;
  const [f,setF]=useState({name:detailer?.name||"",phone:detailer?.phone||"",email:detailer?.email||""});
  const set=(k,v)=>setF(p=>({...p,[k]:v}));
  const [saving,setSaving]=useState(false);
  const submit=async()=>{
    if(!f.name)return;setSaving(true);
    const data={...f,id:detailer?.id||uid(),jobs_completed:0,status:"active",joined_at:Date.now()};
    if(isNew)await sb.insert("detailers",data);else await sb.update("detailers",detailer.id,{name:f.name,phone:f.phone,email:f.email});
    onSave(data,isNew);onClose();
  };
  return(
    <div className="overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-title">{isNew?"Add Detailer":"Edit Detailer"}</div>
        <div className="fg"><label className="fl">Full Name</label><input className="fi" value={f.name} onChange={e=>set("name",e.target.value)} placeholder="Truman K." autoFocus/></div>
        <div className="fg"><label className="fl">Phone</label><input className="fi" value={f.phone} onChange={e=>set("phone",e.target.value)} placeholder="206-555-0101"/></div>
        <div className="fg"><label className="fl">Email</label><input className="fi" value={f.email} onChange={e=>set("email",e.target.value)} placeholder="truman@example.com"/></div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving}>{saving?"Saving...":isNew?"Add Detailer":"Save Changes"}</button>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN JOBS ──────────────────────────────────────────────────────────────
function AdminJobs({jobs,requests,onAddJob,onJobUpdate,onReqUpdate,toast}) {
  const [filter,setFilter]=useState("all");
  const [showAdd,setShowAdd]=useState(false);
  const pending=requests.filter(r=>r.status==="pending").length;
  const filtered=filter==="all"?jobs:jobs.filter(j=>j.status===filter);

  const approve=async req=>{
    await sb.update("requests",req.id,{status:"approved"});
    await sb.update("jobs",req.job_id,{status:"filled",assigned_to:req.detailer_name});
    const others=requests.filter(r=>r.job_id===req.job_id&&r.id!==req.id&&r.status==="pending");
    for(const r of others)await sb.update("requests",r.id,{status:"denied"});
    onReqUpdate(req.id,"approved");onJobUpdate(req.job_id,{status:"filled",assigned_to:req.detailer_name});
    others.forEach(r=>onReqUpdate(r.id,"denied"));
    toast("Approved — "+req.detailer_name+(others.length>0?`. ${others.length} others denied.`:""));
  };
  const deny=async req=>{await sb.update("requests",req.id,{status:"denied"});onReqUpdate(req.id,"denied");toast("Request denied.");};
  const complete=async job=>{await sb.update("jobs",job.id,{status:"completed"});onJobUpdate(job.id,{status:"completed"});toast("Job complete!");};
  const unassign=async job=>{
    await sb.update("jobs",job.id,{status:"open",assigned_to:null});
    const approvedReq=requests.find(r=>r.job_id===job.id&&r.status==="approved");
    if(approvedReq)await sb.update("requests",approvedReq.id,{status:"denied"});
    onJobUpdate(job.id,{status:"open",assigned_to:null});
    if(approvedReq)onReqUpdate(approvedReq.id,"denied");
    toast("Job unassigned — back up for grabs.");
  };

  return(
    <div>
      {pending>0&&<div className="notif"><I n="bell" s={15}/>{pending} pending request{pending>1?"s":""} need approval.</div>}
      <div className="sec-hdr">
        <div><div className="sec-title">Job Board</div><div className="sec-sub">{jobs.length} total jobs</div></div>
        <button className="btn btn-primary" onClick={()=>setShowAdd(true)}><I n="plus" s={15}/>Post Job</button>
      </div>
      <div className="filter-row">
        {["all","open","pending","filled","started","completed"].map(f=>(
          <button key={f} className={`btn btn-sm ${filter===f?"btn-primary":"btn-ghost"}`} onClick={()=>setFilter(f)}>
            {f.charAt(0).toUpperCase()+f.slice(1)}{f==="pending"&&pending>0?` (${pending})`:""}
          </button>
        ))}
      </div>
      {filtered.length===0?<div className="empty"><div className="ei">📋</div><div className="et">No jobs here.</div></div>:
        <div className="card-grid">
          {filtered.map(job=>{
            const reqs=requests.filter(r=>r.job_id===job.id);
            return(
              <div key={job.id}>
                <JobCard job={job} showMap footer={
                  (job.status==="filled"||job.status==="started")?(
                    <div className="flex gap6">
                      <button className="btn btn-sm btn-green" onClick={()=>complete(job)}><I n="check" s={13}/>Complete</button>
                      <button className="btn btn-sm btn-red" onClick={()=>unassign(job)}><I n="unlink" s={13}/>Unassign</button>
                    </div>
                  ):null
                }/>
                {reqs.map(req=>(
                  <div key={req.id} className="req">
                    <div className="req-info">
                      <div className="req-name">{req.detailer_name}</div>
                      <div className="req-meta">{new Date(req.created_at).toLocaleDateString()} <Badge status={req.status}/></div>
                      {req.message&&<div className="req-msg">{req.message}</div>}
                    </div>
                    {req.status==="pending"&&(
                      <div className="req-actions">
                        <button className="btn btn-sm btn-green" onClick={()=>approve(req)}><I n="check" s={13}/>Approve</button>
                        <button className="btn btn-sm btn-red" onClick={()=>deny(req)}><I n="x" s={13}/></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      }
      {showAdd&&<AddJobModal onClose={()=>setShowAdd(false)} onAdd={j=>{onAddJob(j);toast("Job posted!");}}/>}
    </div>
  );
}

// ─── ADMIN DASHBOARD ─────────────────────────────────────────────────────────
function AdminDashboard({jobs,requests,detailers}) {
  const open=jobs.filter(j=>j.status==="open").length;
  const filled=jobs.filter(j=>j.status==="filled").length;
  const started=jobs.filter(j=>j.status==="started").length;
  const completed=jobs.filter(j=>j.status==="completed").length;
  const revenue=jobs.filter(j=>j.status==="completed").reduce((a,j)=>a+(j.pay||parsePrice(j.title)),0);
  const startedJobs=jobs.filter(j=>j.status==="started");
  return(
    <div>
      <div className="stat-grid">
        <div className="stat"><div className="stat-l">OPEN</div><div className="stat-v c-green">{open}</div><div className="stat-s">Available</div></div>
        <div className="stat"><div className="stat-l">ASSIGNED</div><div className="stat-v c-accent">{filled}</div><div className="stat-s">Confirmed</div></div>
        <div className="stat"><div className="stat-l">IN PROGRESS</div><div className="stat-v c-yellow">{started}</div><div className="stat-s">Active now</div></div>
        <div className="stat"><div className="stat-l">COMPLETED</div><div className="stat-v">{completed}</div><div className="stat-s">All time</div></div>
        <div className="stat"><div className="stat-l">REVENUE</div><div className="stat-v c-green">${revenue.toLocaleString()}</div><div className="stat-s">Completed</div></div>
      </div>
      {startedJobs.length>0&&(
        <div className="mb20">
          <div className="sec-title mb12" style={{fontSize:18}}>🔴 Live Now</div>
          {startedJobs.map(job=>{
            const p=job.pay||parsePrice(job.title);
            return(
              <div key={job.id} style={{background:"var(--s2)",border:"1px solid rgba(255,184,0,0.3)",borderRadius:"var(--rl)",padding:16,marginBottom:10,display:"flex",alignItems:"center",gap:14}}>
                <div style={{width:40,height:40,borderRadius:"50%",background:"var(--ydim)",border:"2px solid rgba(255,184,0,0.4)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>🚗</div>
                <div style={{flex:1}}>
                  <div className="fw6" style={{fontSize:15}}>{job.title}</div>
                  <div className="t-sm t-muted">{job.assigned_to} · {job.time}</div>
                  <div className="t-sm t-muted">{job.address}</div>
                  {p>0&&<div className="fh c-green mt6" style={{fontSize:18}}>${p}</div>}
                </div>
                <div style={{width:10,height:10,borderRadius:"50%",background:"var(--yellow)",animation:"blink 1s infinite"}}/>
              </div>
            );
          })}
        </div>
      )}
      <div className="flex gap12" style={{flexWrap:"wrap"}}>
        <div className="card" style={{flex:1,minWidth:240}}>
          <div className="sec-title mb12" style={{fontSize:16}}>Recent Activity</div>
          {requests.length===0?<div className="t-muted t-sm">No requests yet.</div>:
            requests.slice().sort((a,b)=>b.created_at-a.created_at).slice(0,6).map(r=>{
              const job=jobs.find(j=>j.id===r.job_id);
              return(
                <div key={r.id} className="act-item">
                  <div className="act-av">{r.detailer_name?.charAt(0)}</div>
                  <div style={{flex:1,fontSize:13}}><span className="fw6">{r.detailer_name}</span> requested <span className="c-accent">{job?.title?.slice(0,24)||"a job"}</span></div>
                  <Badge status={r.status}/>
                </div>
              );
            })}
        </div>
        <div className="card" style={{minWidth:180}}>
          <div className="sec-title mb12" style={{fontSize:16}}>Stats</div>
          <div className="flex-col gap8">
            <div className="flex justify-between t-sm"><span className="t-muted">Detailers</span><span>{detailers.length}</span></div>
            <div className="flex justify-between t-sm"><span className="t-muted">Pending</span><span className="c-yellow">{requests.filter(r=>r.status==="pending").length}</span></div>
            <div className="flex justify-between t-sm"><span className="t-muted">Avg pay</span><span className="c-green">${jobs.length?Math.round(jobs.reduce((a,j)=>a+(j.pay||parsePrice(j.title)),0)/jobs.length):0}</span></div>
            <div className="flex justify-between t-sm"><span className="t-muted">Truck</span><span className="c-orange">{jobs.filter(j=>parseVehicle(j.title,j.notes)==="TRUCK").length}</span></div>
            <div className="flex justify-between t-sm"><span className="t-muted">Van</span><span className="c-accent">{jobs.filter(j=>parseVehicle(j.title,j.notes)==="VAN").length}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ADMIN DETAILERS ─────────────────────────────────────────────────────────
function AdminDetailers({detailers,setDetailers,requests,toast}) {
  const [editModal,setEditModal]=useState(null);
  const [confirmDelete,setConfirmDelete]=useState(null);
  const handleSave=async(data,isNew)=>{
    if(isNew)setDetailers(p=>[...p,data]);else setDetailers(p=>p.map(d=>d.id===data.id?{...d,...data}:d));
    toast(isNew?"Detailer added!":"Detailer updated!");
  };
  const handleDelete=async d=>{
    await sb.delete("detailers",d.id);setDetailers(p=>p.filter(x=>x.id!==d.id));setConfirmDelete(null);toast(d.name+" removed.");
  };
  return(
    <div>
      <div className="sec-hdr">
        <div><div className="sec-title">Detailer Roster</div><div className="sec-sub">{detailers.length} registered</div></div>
        <button className="btn btn-primary" onClick={()=>setEditModal(false)}><I n="plus" s={15}/>Add Detailer</button>
      </div>
      {detailers.map(d=>{
        const done=requests.filter(r=>r.detailer_id===d.id&&r.status==="approved").length;
        return(
          <div key={d.id} className="det-card">
            <div className="avatar">{d.name.charAt(0)}</div>
            <div className="det-card-info">
              <div className="det-card-name">{d.name}</div>
              <div className="det-card-sub">{d.email||"No email"}</div>
              <div className="det-card-sub">{d.phone||"No phone"}</div>
              <div className="t-sm t-muted mt6">{done} jobs · {requests.filter(r=>r.detailer_id===d.id).length} requests</div>
            </div>
            <div className="det-card-actions">
              <button className="btn btn-ghost btn-sm" onClick={()=>setEditModal(d)}><I n="edit" s={14}/></button>
              <button className="btn btn-red btn-sm" onClick={()=>setConfirmDelete(d)}><I n="trash" s={14}/></button>
            </div>
          </div>
        );
      })}
      {editModal!==null&&<DetailerModal detailer={editModal||null} onClose={()=>setEditModal(null)} onSave={handleSave}/>}
      {confirmDelete&&(
        <div className="overlay" onClick={()=>setConfirmDelete(null)}>
          <div className="modal" style={{maxWidth:360}} onClick={e=>e.stopPropagation()}>
            <div className="modal-title">Remove Detailer?</div>
            <p style={{fontSize:14,color:"var(--t2)",marginBottom:18}}>Remove <strong>{confirmDelete.name}</strong> from the roster?</p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={()=>setConfirmDelete(null)}>Cancel</button>
              <button className="btn btn-red" onClick={()=>handleDelete(confirmDelete)}>Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── DETAILER PORTAL ─────────────────────────────────────────────────────────
function DetailerPortal({jobs,requests,detailers,onRequest,onReqUpdate,onJobUpdate,toast}) {
  const [did,setDid]=useState(null);
  const [tab,setTab]=useState("available");
  const [reqModal,setReqModal]=useState(null);
  const [msg,setMsg]=useState("");
  const [saving,setSaving]=useState(false);

  if(!did) return(
    <div className="det-login-wrap">
      <div style={{textAlign:"center",marginBottom:28}}>
        <div style={{fontFamily:"var(--fh)",fontSize:42,fontWeight:800,letterSpacing:4,color:"var(--green)"}}>SUDBROS</div>
        <div style={{fontSize:12,color:"var(--muted)",marginTop:4,letterSpacing:2}}>DETAILER PORTAL</div>
      </div>
      <div className="card">
        <div className="fl mb12" style={{fontSize:14}}>Select your profile</div>
        {detailers.map(d=>(
          <button key={d.id} className="det-btn" onClick={()=>setDid(d.id)}>
            <div className="avatar">{d.name.charAt(0)}</div>
            <div><div className="db-name">{d.name}</div><div className="db-meta">{requests.filter(r=>r.detailer_id===d.id&&r.status==="approved").length} jobs completed</div></div>
          </button>
        ))}
      </div>
    </div>
  );

  const me=detailers.find(d=>d.id===did);
  const myReqs=requests.filter(r=>r.detailer_id===did);
  const myApproved=myReqs.filter(r=>r.status==="approved");
  const myPending=myReqs.filter(r=>r.status==="pending");
  const available=jobs.filter(j=>j.status==="open");
  const myJobs=jobs.filter(j=>myApproved.some(r=>r.job_id===j.id)||j.assigned_to===me?.name);
  const hasReq=jid=>myReqs.find(r=>r.job_id===jid);

  const submitReq=async job=>{
    setSaving(true);
    const req={id:uid(),job_id:job.id,detailer_id:did,detailer_name:me.name,status:"pending",message:msg,created_at:Date.now()};
    await sb.insert("requests",req);onRequest(req);setSaving(false);setReqModal(null);setMsg("");toast("Request sent!");
  };
  const startJob=async job=>{await sb.update("jobs",job.id,{status:"started"});onJobUpdate(job.id,{status:"started"});toast("Job started! 💪");};
  const completeJob=async job=>{await sb.update("jobs",job.id,{status:"completed"});onJobUpdate(job.id,{status:"completed"});toast("Job completed! Great work.");};
  const removeMyself=async job=>{
    await sb.update("jobs",job.id,{status:"open",assigned_to:null});
    const myReq=myReqs.find(r=>r.job_id===job.id&&r.status==="approved");
    if(myReq)await sb.update("requests",myReq.id,{status:"denied"});
    onJobUpdate(job.id,{status:"open",assigned_to:null});
    if(myReq)onReqUpdate(myReq.id,"denied");
    toast("Removed — job is back up for grabs.");
  };

  return(
    <div>
      <div className="d-header">
        <div className="avatar">{me?.name.charAt(0)}</div>
        <div><div className="d-name">{me?.name}</div><div className="d-meta">{myApproved.length} jobs completed</div></div>
        <div className="ml-auto flex gap8 items-center">
          {myPending.length>0&&<span className="badge badge-pending"><span className="bdot"/>{myPending.length} pending</span>}
          <button className="btn btn-ghost btn-sm" onClick={()=>setDid(null)}><I n="logout" s={14}/>Switch</button>
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab==="available"?"active":""}`} onClick={()=>setTab("available")}>Available ({available.length})</button>
        <button className={`tab ${tab==="mine"?"active":""}`} onClick={()=>setTab("mine")}>My Jobs ({myJobs.length})</button>
        <button className={`tab ${tab==="mycal"?"active":""}`} onClick={()=>setTab("mycal")}>My Calendar</button>
        <button className={`tab ${tab==="teamcal"?"active":""}`} onClick={()=>setTab("teamcal")}>Team Calendar</button>
        <button className={`tab ${tab==="history"?"active":""}`} onClick={()=>setTab("history")}>History</button>
      </div>

      {tab==="available"&&(
        available.length===0?<div className="empty"><div className="ei">🔍</div><div className="et">No open jobs right now.</div></div>:
        <div className="card-grid">
          {available.map(job=>{const req=hasReq(job.id);return<JobCard key={job.id} job={job} showMap footer={req?<Badge status={req.status}/>:<button className="btn btn-primary btn-sm" onClick={()=>setReqModal(job)}><I n="plus" s={14}/>Request</button>}/>;
          })}
        </div>
      )}

      {tab==="mine"&&(
        myJobs.length===0?<div className="empty"><div className="ei">🚗</div><div className="et">No assigned jobs yet.</div></div>:
        <div className="card-grid">
          {myJobs.map(job=>(
            <JobCard key={job.id} job={job} showMap footer={
              <div className="flex gap6" style={{flexWrap:"wrap"}}>
                {(job.status==="filled"||job.status==="assigned")&&<><button className="btn btn-yellow btn-sm" onClick={()=>startJob(job)}><I n="play" s={13}/>Start</button><button className="btn btn-red btn-sm" onClick={()=>removeMyself(job)}><I n="unlink" s={13}/>Remove Me</button></>}
                {job.status==="started"&&<><button className="btn btn-green btn-sm" onClick={()=>completeJob(job)}><I n="check" s={13}/>Done</button><button className="btn btn-red btn-sm" onClick={()=>removeMyself(job)}><I n="unlink" s={13}/>Remove Me</button></>}
                {job.status==="completed"&&<Badge status="completed"/>}
              </div>
            }/>
          ))}
        </div>
      )}

      {tab==="mycal"&&<MyJobsCalendar jobs={jobs} requests={requests} myDetailerId={did}/>}
      {tab==="teamcal"&&<SharedCalendar jobs={jobs} requests={requests} isAdmin={false} myDetailerId={did}/>}

      {tab==="history"&&(
        myReqs.length===0?<div className="empty"><div className="ei">📬</div><div className="et">No requests yet.</div></div>:
        <div className="card"><div className="tw"><table>
          <thead><tr><th>Job</th><th>Date</th><th>Pay</th><th>Status</th></tr></thead>
          <tbody>
            {myReqs.slice().sort((a,b)=>b.created_at-a.created_at).map(r=>{
              const job=jobs.find(j=>j.id===r.job_id);const p=job?(job.pay||parsePrice(job.title)):0;
              return(<tr key={r.id}><td><div className="fw6" style={{fontSize:13}}>{job?.title?.slice(0,30)||"Unknown"}</div><div className="t-sm t-muted">{job?.date}</div></td><td className="t-muted t-sm">{new Date(r.created_at).toLocaleDateString()}</td><td>{p>0?<span className="fh c-green" style={{fontSize:18}}>${p}</span>:<span className="t-muted">TBD</span>}</td><td><Badge status={r.status}/></td></tr>);
            })}
          </tbody>
        </table></div></div>
      )}

      {reqModal&&(
        <div className="overlay" onClick={e=>e.target===e.currentTarget&&setReqModal(null)}>
          <div className="modal">
            <div className="modal-title">Request This Job</div>
            <div className="card mb12" style={{background:"var(--s2)"}}>
              <div className="fw6 mb8" style={{fontSize:15}}>{reqModal.title}</div>
              <div className="t-sm t-muted">{reqModal.date} @ {reqModal.time}</div>
              <div className="t-sm t-muted mt6">{reqModal.address}</div>
              {reqModal.address&&reqModal.address!=="See GHL for address"&&(<a href={getMapsUrl(reqModal.address)} target="_blank" rel="noreferrer" className="map-link mt8" style={{display:"inline-flex",marginTop:10}}><I n="nav" s={14}/>Preview Route</a>)}
              <div className="fh c-green mt8" style={{fontSize:26}}>${reqModal.pay||parsePrice(reqModal.title)||"TBD"}</div>
            </div>
            <div className="fg"><label className="fl">Message (optional)</label><textarea className="fta" value={msg} onChange={e=>setMsg(e.target.value)} placeholder="I'm available and have all equipment..."/></div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={()=>setReqModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={()=>submitReq(reqModal)} disabled={saving}>{saving?"Sending...":"Send Request"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ROOT ────────────────────────────────────────────────────────────────────
export default function App() {
  const [view,setView]=useState(()=>{ try{return sessionStorage.getItem("sb_view")||"portal-select";}catch{return"portal-select";} });
  const [adminTab,setAdminTab]=useState(()=>{ try{return sessionStorage.getItem("sb_tab")||"dashboard";}catch{return"dashboard";} });
  const [jobs,setJobs]=useState([]);
  const [requests,setRequests]=useState([]);
  const [detailers,setDetailers]=useState([]);
  const [loading,setLoading]=useState(true);
  const [toast,setToast]=useState(null);

  const changeView=v=>{ try{sessionStorage.setItem("sb_view",v);}catch{} setView(v); };
  const changeTab=t=>{ try{sessionStorage.setItem("sb_tab",t);}catch{} setAdminTab(t); };

  const load=useCallback(async()=>{
    setLoading(true);
    const [j,r,d]=await Promise.all([sb.query("jobs",{select:"*",order:"created_at.desc"}),sb.query("requests",{select:"*",order:"created_at.desc"}),sb.query("detailers",{select:"*",order:"name.asc"})]);
    if(Array.isArray(j))setJobs(j);if(Array.isArray(r))setRequests(r);if(Array.isArray(d))setDetailers(d);
    setLoading(false);
  },[]);

  useEffect(()=>{load();},[load]);
  useEffect(()=>{
    const t=setInterval(async()=>{
      const [j,r,d]=await Promise.all([sb.query("jobs",{select:"*",order:"created_at.desc"}),sb.query("requests",{select:"*",order:"created_at.desc"}),sb.query("detailers",{select:"*",order:"name.asc"})]);
      if(Array.isArray(j))setJobs(j);if(Array.isArray(r))setRequests(r);if(Array.isArray(d))setDetailers(d);
    },30000);
    return()=>clearInterval(t);
  },[]);

  const showToast=msg=>setToast(msg);
  const addJob=j=>setJobs(p=>[j,...p]);
  const updateJob=(id,patch)=>setJobs(p=>p.map(j=>j.id===id?{...j,...patch}:j));
  const addReq=r=>setRequests(p=>[r,...p]);
  const updateReq=(id,status)=>setRequests(p=>p.map(r=>r.id===id?{...r,status}:r));

  const approve=async req=>{
    await sb.update("requests",req.id,{status:"approved"});await sb.update("jobs",req.job_id,{status:"filled",assigned_to:req.detailer_name});
    const others=requests.filter(r=>r.job_id===req.job_id&&r.id!==req.id&&r.status==="pending");
    for(const r of others)await sb.update("requests",r.id,{status:"denied"});
    updateReq(req.id,"approved");updateJob(req.job_id,{status:"filled",assigned_to:req.detailer_name});others.forEach(r=>updateReq(r.id,"denied"));
    showToast("Approved — "+req.detailer_name);
  };
  const deny=async req=>{await sb.update("requests",req.id,{status:"denied"});updateReq(req.id,"denied");showToast("Request denied.");};

  const pendingCount=requests.filter(r=>r.status==="pending").length;
  const startedCount=jobs.filter(j=>j.status==="started").length;

  if(view==="portal-select") return(
    <><style>{css}</style>
    <div className="login-screen">
      <div style={{textAlign:"center"}}>
        <div style={{fontFamily:"var(--fh)",fontSize:60,fontWeight:800,letterSpacing:5,color:"var(--accent)"}}>SUDBROS</div>
        <div style={{fontSize:11,letterSpacing:4,color:"var(--muted)",marginTop:4,fontWeight:700}}>DISPATCH PLATFORM</div>
        <div style={{display:"flex",gap:16,marginTop:48,justifyContent:"center",flexWrap:"wrap"}}>
          <button className="btn btn-primary" style={{padding:"18px 36px",fontSize:17,borderRadius:12,fontFamily:"var(--fh)",letterSpacing:2,fontWeight:700}} onClick={()=>changeView("admin-login")}><I n="lock" s={18}/>ADMIN</button>
          <button className="btn btn-ghost" style={{padding:"18px 36px",fontSize:17,borderRadius:12,fontFamily:"var(--fh)",letterSpacing:2,fontWeight:700,borderColor:"var(--green)",color:"var(--green)"}} onClick={()=>{load();changeView("detailer");}}><I n="tool" s={18}/>DETAILER</button>
        </div>
      </div>
    </div></>
  );

  if(view==="admin-login") return(<><style>{css}</style><AdminLogin onSuccess={()=>{load();changeView("admin");}}/></>);

  const isAdmin=view==="admin";
  const tabConfig=[
    {id:"dashboard",icon:"trending",label:"Dashboard",badge:startedCount>0?`${startedCount}`:null},
    {id:"jobs",icon:"list",label:"Jobs",badge:pendingCount>0?`${pendingCount}`:null},
    {id:"calendar",icon:"cal",label:"Calendar",badge:null},
    {id:"detailers",icon:"users",label:"Crew",badge:null},
  ];
  const tabTitles={dashboard:"Dashboard",jobs:"Job Board",calendar:"Team Calendar",detailers:"Detailers"};

  return(
    <><style>{css}</style>
    <div className="app">
      <aside className="sb">
        <div className="sb-logo"><div className="sb-name">SUDBROS</div><div className="sb-sub">{isAdmin?"DISPATCH PLATFORM":"DETAILER PORTAL"}</div><div className="sb-live"><div className="live-dot"/><div className="live-txt">LIVE</div></div></div>
        {isAdmin?(
          <>{tabConfig.map(t=>(<button key={t.id} className={`nb ${adminTab===t.id?"active":""}`} onClick={()=>changeTab(t.id)}><I n={t.icon} s={16}/>{t.label}{t.badge&&<span className="nb-pill">{t.badge}</span>}</button>))}</>
        ):(
          <><div className="sb-sec">DETAILER</div><button className="nb active"><I n="inbox" s={16}/>Jobs</button></>
        )}
        <div className="sb-sp"/>
        <div className="sb-bot">
          <button className="sw" onClick={()=>changeView("portal-select")}><I n="logout" s={15}/>Portal Select</button>
          <button className="sw" onClick={load}><I n="refresh" s={15}/>Refresh</button>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div className="topbar-title">{isAdmin?tabTitles[adminTab]:"Jobs"}</div>
          <div className="topbar-right">
            <span className={`pill ${isAdmin?"pill-admin":"pill-det"}`}>{isAdmin?"Admin":"Detailer"}</span>
            <button className="sw" style={{padding:"6px 10px",width:"auto"}} onClick={load}><I n="refresh" s={14}/></button>
          </div>
        </div>
        <div className="content">
          {loading?<div className="loading"><div className="spinner"/>Loading...</div>:
            isAdmin?<>
              {adminTab==="dashboard"&&<AdminDashboard jobs={jobs} requests={requests} detailers={detailers}/>}
              {adminTab==="jobs"&&<AdminJobs jobs={jobs} requests={requests} onAddJob={addJob} onJobUpdate={updateJob} onReqUpdate={updateReq} toast={showToast}/>}
              {adminTab==="calendar"&&<SharedCalendar jobs={jobs} requests={requests} isAdmin={true} onApprove={approve} onDeny={deny}/>}
              {adminTab==="detailers"&&<AdminDetailers detailers={detailers} setDetailers={setDetailers} requests={requests} toast={showToast}/>}
            </>:
            <DetailerPortal jobs={jobs} requests={requests} detailers={detailers} onRequest={addReq} onReqUpdate={updateReq} onJobUpdate={updateJob} toast={showToast}/>
          }
        </div>
      </div>

      {isAdmin&&(
        <nav className="bottom-nav">
          {tabConfig.map(t=>(
            <button key={t.id} className={`bnav-btn ${adminTab===t.id?"active":""}`} onClick={()=>changeTab(t.id)}>
              {t.badge&&<span className="bnav-pill">{t.badge}</span>}
              <I n={t.icon} s={22}/>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}
      {!isAdmin&&(
        <nav className="bottom-nav">
          <button className="bnav-btn" onClick={()=>changeView("portal-select")}><I n="logout" s={22}/><span>Exit</span></button>
          <button className="bnav-btn" onClick={load}><I n="refresh" s={22}/><span>Refresh</span></button>
        </nav>
      )}
    </div>
    {toast&&<Toast msg={toast} onDone={()=>setToast(null)}/>}
    </>
  );
}