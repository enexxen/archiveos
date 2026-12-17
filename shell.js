import { supabase } from './supabase.js';
import { derivarClave, cifrar, descifrar } from './crypto.js';

(() => {
'use strict';

/* ============================================================
   i18n
   ============================================================ */
const I18N = {
  es: {
    appName:'Expedientes', menuHome:'Inicio', menuExp:'Expedientes', menuEmp:'Empleados',
    menuComp:'Empresas', menuReports:'Reportes', menuConfig:'Configuración',
    dashboardTitle:'Panel de Control',
    dashboardSub:'Vista general de tu organización',
    addWidget:'Añadir widget', resetLayout:'Restablecer',
    btnNewEmployee:'Nuevo empleado', btnSearch:'Buscar',
    btnNovelties:'Novedades', btnChecklists:'Checklists', btnReports:'Reportes',
    btnCloseAll:'Cerrar todo',
    grpEmployees:'Empleados', grpTools:'Herramientas', grpWindows:'Ventanas',
    hide:'Ocultar', show:'Mostrar',
    statusReady:'Sistema listo', statusNoCompany:'Sin empresa seleccionada',
    status0Emp:'0 empleados', status0Win:'0 ventanas · 0 minimizadas',
    settingsTheme:'Tema', themeLight:'Claro', themeDark:'Oscuro',
    settingsLang:'Idioma',
    wKPIs:'Indicadores clave', wDocs:'Documentos pendientes', wNovelties:'Novedades del mes',
    wActivity:'Actividad reciente', wShortcuts:'Accesos directos', wClock:'Reloj',
    wCompanies:'Expedientes por empresa', wAntiquity:'Antigüedad promedio',
    wPhysical:'Ocupación física', wFlow:'Ingresos vs retiros', wQuickSearch:'Búsqueda rápida',
    wKPIsDesc:'Empleados activos, retirados y expedientes totales',
    wDocsDesc:'Empleados con documentos pendientes',
    wNoveltiesDesc:'Resumen de novedades este mes',
    wActivityDesc:'Últimos eventos del sistema',
    wShortcutsDesc:'Accesos rápidos',
    wClockDesc:'Fecha y hora actual',
    wCompaniesDesc:'Distribución por empresa',
    wAntiquityDesc:'Años promedio por empresa',
    wPhysicalDesc:'Uso de bodegas, anaqueles y cajas',
    wFlowDesc:'Comparativa de ingresos y retiros',
    wQuickSearchDesc:'Acceso al buscador global',
    kpiActive:'Activos', kpiRetired:'Retirados', kpiCompanies:'Empresas', kpiTotal:'Expedientes',
    activityEmpty:'Sin actividad reciente', pendingEmpty:'Todos al día',
    docs:'docs', yearsShort:'años',
    addWidgetTitle:'Añadir widget',
    closeLabel:'Cerrar', removeLabel:'Quitar',
    confirmReset:'¿Restablecer el layout del dashboard?',
    active:'Activo', retired:'Retirado',
    novedad:'Novedad general', incapacidad:'Incapacidad', vacaciones:'Vacaciones',
    aumento:'Aumento', otrosi:'Otro sí', retiro:'Retiro',
    months:['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],
    monthsLong:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],
    perfIdle:'reposo', perfActive:'activo',
  },
  en: {
    appName:'Records', menuHome:'Home', menuExp:'Records', menuEmp:'Employees',
    menuComp:'Companies', menuReports:'Reports', menuConfig:'Settings',
    dashboardTitle:'Control Panel',
    dashboardSub:'Organization overview',
    addWidget:'Add widget', resetLayout:'Reset',
    btnNewEmployee:'New employee', btnSearch:'Search',
    btnNovelties:'Events', btnChecklists:'Checklists', btnReports:'Reports',
    btnCloseAll:'Close all',
    grpEmployees:'Employees', grpTools:'Tools', grpWindows:'Windows',
    hide:'Hide', show:'Show',
    statusReady:'System ready', statusNoCompany:'No company selected',
    status0Emp:'0 employees', status0Win:'0 windows · 0 minimized',
    settingsTheme:'Theme', themeLight:'Light', themeDark:'Dark',
    settingsLang:'Language',
    wKPIs:'Key metrics', wDocs:'Pending documents', wNovelties:'Monthly events',
    wActivity:'Recent activity', wShortcuts:'Quick actions', wClock:'Clock',
    wCompanies:'Records by company', wAntiquity:'Average seniority',
    wPhysical:'Physical usage', wFlow:'Hires vs exits', wQuickSearch:'Quick search',
    wKPIsDesc:'Active, retired employees and total records',
    wDocsDesc:'Employees with pending documents',
    wNoveltiesDesc:'Monthly event summary',
    wActivityDesc:'Latest system events',
    wShortcutsDesc:'Quick access',
    wClockDesc:'Current date and time',
    wCompaniesDesc:'Distribution by company',
    wAntiquityDesc:'Average years per company',
    wPhysicalDesc:'Warehouse, shelf and box usage',
    wFlowDesc:'Hires vs exits comparison',
    wQuickSearchDesc:'Access global search',
    kpiActive:'Active', kpiRetired:'Retired', kpiCompanies:'Companies', kpiTotal:'Records',
    activityEmpty:'No recent activity', pendingEmpty:'All up to date',
    docs:'docs', yearsShort:'years',
    addWidgetTitle:'Add widget',
    closeLabel:'Close', removeLabel:'Remove',
    confirmReset:'Reset dashboard layout?',
    active:'Active', retired:'Retired',
    novedad:'General event', incapacidad:'Sick leave', vacaciones:'Vacation',
    aumento:'Raise', otrosi:'Addendum', retiro:'Retirement',
    months:['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],
    monthsLong:['January','February','March','April','May','June','July','August','September','October','November','December'],
    perfIdle:'idle', perfActive:'active',
  }
};

let currentLang = localStorage.getItem('docflow-lang') || 'es';
function t(key){
  const dict = I18N[currentLang] || I18N.es;
  return dict[key] !== undefined ? dict[key] : key;
}
function applyI18n(){
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.documentElement.lang = currentLang;
  const langLabel = document.getElementById('lang-label');
  if (langLabel) langLabel.textContent = currentLang.toUpperCase();
  document.querySelectorAll('[data-lang-val]').forEach(b => b.classList.toggle('active', b.dataset.langVal === currentLang));
  updateStatus();
}

/* ============================================================
   Tema
   ============================================================ */
let currentTheme = localStorage.getItem('docflow-theme') || 'light';
function applyTheme(){
  document.documentElement.setAttribute('data-theme', currentTheme);
  const icon = document.getElementById('theme-icon');
  if (icon){
    if (currentTheme === 'dark'){
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    } else {
      icon.innerHTML = '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/>';
    }
  }
  document.querySelectorAll('[data-theme-val]').forEach(b => b.classList.toggle('active', b.dataset.themeVal === currentTheme));
}

/* ============================================================
   Estado global
   ============================================================ */
let sesion = null;
let perfil = null;
let claveCifrado = null;
let dbLocal = null;
let EMPLEADOS = [];
let NOVEDADES = [
  { key:'novedad', label:'Novedad general', labelEn:'General event', sub:'Evento general', enabled:true, builtin:true, icon:'star' },
  { key:'incapacidad', label:'Incapacidad', labelEn:'Sick leave', sub:'Médica / licencia', enabled:true, builtin:true, icon:'heart' },
  { key:'vacaciones', label:'Vacaciones', labelEn:'Vacation', sub:'Periodo vacacional', enabled:true, builtin:true, icon:'sun' },
  { key:'aumento', label:'Aumento', labelEn:'Raise', sub:'Ajuste salarial', enabled:true, builtin:true, icon:'trend' },
  { key:'otrosi', label:'Otro sí', labelEn:'Addendum', sub:'Modificación contrato', enabled:true, builtin:true, icon:'file' },
  { key:'retiro', label:'Retiro', labelEn:'Retirement', sub:'Fin de relación', enabled:true, builtin:true, icon:'logout' },
];
let CHECKLISTS = {
  ingreso: [
    { key:'contrato', label:'Contrato firmado', enabled:true, builtin:true },
    { key:'cedula', label:'Copia de cédula', enabled:true, builtin:true },
    { key:'diploma', label:'Diploma / acta de grado', enabled:true, builtin:true },
    { key:'examenes', label:'Exámenes médicos de ingreso', enabled:true, builtin:true },
    { key:'afiliacion', label:'Afiliación EPS / ARL / Pensión', enabled:true, builtin:true },
    { key:'foto', label:'Fotografía reciente', enabled:true, builtin:true },
  ],
  retiro: [
    { key:'carta', label:'Carta de renuncia / retiro', enabled:true, builtin:true },
    { key:'pazysalvo', label:'Paz y salvo general', enabled:true, builtin:true },
    { key:'liquidacion', label:'Liquidación de prestaciones', enabled:true, builtin:true },
    { key:'certificado', label:'Certificado laboral', enabled:true, builtin:true },
  ]
};

/* ============================================================
   Iconos
   ============================================================ */
const ICONS = {
  star:'<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/></svg>',
  sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/></svg>',
  trend:'<svg viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
  file:'<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  logout:'<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  custom:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
  trash:'<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
  check:'<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
  skip:'<svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  clipboard:'<svg viewBox="0 0 24 24"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>',
  user:'<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  userplus:'<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>',
  settings:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  close:'<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  maximize:'<svg viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>',
  restore:'<svg viewBox="0 0 24 24"><polyline points="9 3 3 3 3 9"/><polyline points="15 21 21 21 21 15"/><line x1="3" y1="3" x2="10" y2="10"/><line x1="21" y1="21" x2="14" y2="14"/></svg>',
  chart:'<svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  pie:'<svg viewBox="0 0 24 24"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>',
  clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  activity:'<svg viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  rocket:'<svg viewBox="0 0 24 24"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91 0z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  box:'<svg viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  flows:'<svg viewBox="0 0 24 24"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>',
  apps:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  calendar:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
};

/* ============================================================
   Utilidades
   ============================================================ */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function formatDate(iso){
  if (!iso) return '—';
  const [y,m,d] = iso.split('-');
  const months = t('months');
  return `${d} ${months[parseInt(m)-1]} ${y}`;
}
function formatDateShort(iso){
  if (!iso) return '—';
  const [y,m,d] = iso.split('-');
  const months = t('months');
  return `${d} ${months[parseInt(m)-1]}`;
}
function showToast(msg, ms=1800){
  const toast = $('#toast');
  toast.textContent = msg; toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), ms);
}
function copyCode(code){
  if (navigator.clipboard) navigator.clipboard.writeText(code).catch(()=>{});
  showToast('Copiado: ' + code);
}
function getNovLabel(n){
  return currentLang === 'en' && n.labelEn ? n.labelEn : n.label;
}

/* ============================================================
   Búsqueda
   ============================================================ */
function norm(s){ return (s||'').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
function levenshtein(a,b){
  a=a||'';b=b||'';if(a===b)return 0;if(!a.length)return b.length;if(!b.length)return a.length;
  const v0=new Array(b.length+1);for(let i=0;i<=b.length;i++)v0[i]=i;
  for(let i=0;i<a.length;i++){const v1=[i+1];for(let j=0;j<b.length;j++){const c=a[i]===b[j]?0:1;v1[j+1]=Math.min(v1[j]+1,v0[j+1]+1,v0[j]+c);}for(let j=0;j<=b.length;j++)v0[j]=v1[j];}
  return v0[b.length];
}
function similarity(a,b){const m=Math.max(a.length,b.length);if(m===0)return 1;return 1-levenshtein(a,b)/m;}
function buildIndex(emp){
  const u = emp.ubicacion || {};
  const codes = Object.values(u).filter(Boolean).map(norm);
  return { emp, fields: {
    nombre: norm(emp.nombres+' '+emp.apellidos),
    nombres: norm(emp.nombres), apellidos: norm(emp.apellidos),
    cedula: norm(emp.cedula), cargo: norm(emp.cargo),
    empresa: norm(emp.empresa), ciudad: norm(emp.ciudad),
    id: norm(emp.id), codigos: codes
  }};
}
let INDEX = [];
function rebuildIndex(){ INDEX = EMPLEADOS.map(buildIndex); }
function scoreEmployee(item, q){
  if (!q) return 0; const f = item.fields; let score = 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (f.cedula === q) score += 1000;
  if (f.id === q) score += 1000;
  if (f.codigos.includes(q)) score += 800;
  if (f.nombre === q) score += 700;
  tokens.forEach(tok => {
    if (f.nombres.includes(tok)) score += 60;
    if (f.apellidos.includes(tok)) score += 60;
    if (f.nombre.startsWith(tok)) score += 40;
    if (f.nombre.includes(tok)) score += 30;
    if (f.cedula.includes(tok)) score += 50;
    if (f.cargo.includes(tok)) score += 25;
    if (f.empresa.includes(tok)) score += 20;
    if (f.ciudad.includes(tok)) score += 15;
    if (f.codigos.some(c => c.includes(tok))) score += 40;
  });
  if (tokens.length === 1 && tokens[0].length >= 2){
    const s1 = similarity(tokens[0], f.nombre); if (s1 > 0.5) score += s1*80;
    const s2 = similarity(tokens[0], f.apellidos); if (s2 > 0.5) score += s2*80;
  }
  return score;
}
function searchEmployees(q){
  if (!q || !q.trim()) return [];
  const nq = norm(q.trim());
  return INDEX.map(it => ({ emp: it.emp, score: scoreEmployee(it, nq) })).filter(r => r.score > 0).sort((a,b)=>b.score-a.score);
}
function didYouMean(q){
  if (!q || q.length < 2) return [];
  const nq = norm(q.trim()); const c = [];
  INDEX.forEach(it => {
    const words = [it.fields.nombres, it.fields.apellidos, ...it.fields.nombre.split(/\s+/)];
    const best = Math.max(...words.map(w => similarity(nq, w)));
    if (best >= 0.55) c.push({ name: it.emp.nombres+' '+it.emp.apellidos, sim: best });
  });
  c.sort((a,b)=>b.sim-a.sim);
  const seen = new Set();
  return c.filter(x => { if (seen.has(x.name)) return false; seen.add(x.name); return true; }).slice(0, 5);
}
function highlight(text, q){
  if (!q) return escapeHtml(text);
  const tok = norm(q).split(/\s+/)[0]; if (!tok) return escapeHtml(text);
  const nT = norm(text); const idx = nT.indexOf(tok);
  if (idx === -1) return escapeHtml(text);
  return escapeHtml(text.slice(0, idx)) + '<mark>' + escapeHtml(text.slice(idx, idx+tok.length)) + '</mark>' + escapeHtml(text.slice(idx+tok.length));
}

/* ============================================================
   Documentos
   ============================================================ */
function collectAllDocuments(emp){
  const ingreso = [];
  CHECKLISTS.ingreso.filter(x => x.enabled).forEach(it => {
    const data = emp.checklistIngreso || {};
    ingreso.push({ name: it.label, status: data[it.key] || 'pending', code: data['_doc_' + it.key] || null });
  });
  const retiro = [];
  CHECKLISTS.retiro.filter(x => x.enabled).forEach(it => {
    const data = emp.checklistRetiro || {};
    retiro.push({ name: it.label, status: data[it.key] || 'pending', code: data['_doc_' + it.key] || null });
  });
  const novedades = [];
  (emp.timeline || []).forEach(t => {
    if (!t.doc) return;
    const already = ingreso.some(x => x.code === t.doc) || retiro.some(x => x.code === t.doc);
    if (already) return;
    if (t.tipo === 'novedad' || t.tipo === 'retiro'){
      novedades.push({ name: t.titulo, status: 'ok', code: t.doc, date: t.fecha });
    }
  });
  return { ingreso, retiro, novedades };
}
function computeDocsStatus(emp){
  const { ingreso, retiro, novedades } = collectAllDocuments(emp);
  const all = [...ingreso, ...retiro, ...novedades];
  const pending = all.filter(d => d.status === 'pending').length;
  const total = all.length;
  return { total, ok: total - pending, pending, complete: total > 0 && pending === 0, all };
}

/* ============================================================
   Caché cifrada IndexedDB
   ============================================================ */
function abrirIndexedDB(){
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('archiveos-shell', 1);
    req.onupgradeneeded = (e) => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('cache')) d.createObjectStore('cache', { keyPath:'id' });
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}
async function cacheSet(id, obj){
  if (!claveCifrado || !dbLocal) return;
  const blob = await cifrar(claveCifrado, obj);
  return new Promise((resolve, reject) => {
    const tx = dbLocal.transaction('cache','readwrite');
    tx.objectStore('cache').put({ id, ...blob });
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}
async function cacheGet(id){
  if (!claveCifrado || !dbLocal) return null;
  const blob = await new Promise((resolve, reject) => {
    const tx = dbLocal.transaction('cache','readonly');
    const req = tx.objectStore('cache').get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = (e) => reject(e.target.error);
  });
  if (!blob) return null;
  try { return await descifrar(claveCifrado, blob); } catch { return null; }
}
async function cacheClear(){
  if (!dbLocal) return;
  return new Promise((resolve, reject) => {
    const tx = dbLocal.transaction('cache','readwrite');
    tx.objectStore('cache').clear();
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
  });
}
async function cargarConfig(){
  const { data, error } = await supabase.from('config').select('*').eq('user_id', sesion.user.id).single();
  if (error && error.code !== 'PGRST116'){ console.error(error); return; }
  if (data){
    if (Array.isArray(data.novedades) && data.novedades.length) NOVEDADES = data.novedades;
    if (data.checklists && Object.keys(data.checklists).length) CHECKLISTS = data.checklists;
  } else {
    // Primera vez: guardar defaults
    await guardarConfig();
  }
}

async function guardarConfig(){
  const payload = {
    user_id: sesion.user.id,
    novedades: NOVEDADES,
    checklists: CHECKLISTS
  };
  const { error } = await supabase.from('config').upsert(payload, { onConflict: 'user_id' });
  if (error){ console.error('Error guardando config:', error); showToast('Error guardando config'); }
}

/* ============================================================
   Carga / guardado de expedientes
   ============================================================ */
async function cargarExpedientes(){
  const cache = await cacheGet('expedientes');
  if (cache){
    EMPLEADOS = cache;
    rebuildIndex();
  }

  const { data, error } = await supabase.from('expedientes').select('*').order('created_at', { ascending: false });
  if (error){ console.error(error); return; }

  if (!data || data.length === 0){
    // Primera vez: sembrar con datos por defecto
    const seed = [
      { id:'EMP-000001', nombres:'María Fernanda', apellidos:'Gómez Rodríguez', cedula:'10245678', cargo:'Jefe de Bodega', empresa:'Éxito', ciudad:'Bogotá', estado:'activo', ingreso:'2018-03-12', telefono:'+57 300 123 4567', email:'maria.gomez@exito.com', ubicacion:{bod:'BOD-00001',ana:'ANA-00012',mod:'MOD-00003',niv:'NIV-00002',caj:'CAJ-00042',car:'CAR-00007',doc:'DOC-00001'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'done',examenes:'done',afiliacion:'skipped',foto:'done'}, checklistRetiro:{}, timeline:[{fecha:'2018-03-12',tipo:'hito',titulo:'Ingreso a la compañía',desc:'Contratada como Auxiliar de Bodega.',doc:'DOC-00001'}] },
      { id:'EMP-000002', nombres:'Carlos Andrés', apellidos:'Martínez López', cedula:'79456123', cargo:'Auxiliar de Bodega', empresa:'Éxito', ciudad:'Medellín', estado:'activo', ingreso:'2020-11-02', telefono:'+57 301 456 7890', email:'carlos.martinez@exito.com', ubicacion:{bod:'BOD-00002',ana:'ANA-00045',mod:'MOD-00001',niv:'NIV-00003',caj:'CAJ-00119',car:'CAR-00012',doc:'DOC-00010'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'pending',examenes:'done',afiliacion:'done',foto:'pending'}, checklistRetiro:{}, timeline:[{fecha:'2020-11-02',tipo:'hito',titulo:'Ingreso',desc:'Auxiliar de Bodega — sede Medellín.',doc:'DOC-00010'}] },
      { id:'EMP-000003', nombres:'José Manuel', apellidos:'Rincón Pérez', cedula:'16345678', cargo:'Operario de Caja', empresa:'Carulla', ciudad:'Cali', estado:'retirado', ingreso:'2015-06-20', retiro:'2023-12-31', telefono:'+57 315 555 1234', email:'jose.rincon@carulla.com', ubicacion:{bod:'BOD-00005',ana:'ANA-00030',mod:'MOD-00002',niv:'NIV-00001',caj:'CAJ-00551',car:'CAR-00022',doc:'DOC-00015'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'done',examenes:'done',afiliacion:'done',foto:'done'}, checklistRetiro:{carta:'done',pazysalvo:'done',liquidacion:'pending',certificado:'pending'}, timeline:[{fecha:'2015-06-20',tipo:'hito',titulo:'Ingreso',desc:'Operario de Caja — Carulla Cali.',doc:'DOC-00015'}] },
      { id:'EMP-000004', nombres:'Ana Lucía', apellidos:'Torres Vega', cedula:'52890431', cargo:'Analista de Talento Humano', empresa:'Éxito', ciudad:'Bogotá', estado:'activo', ingreso:'2019-01-14', telefono:'+57 312 111 2233', email:'ana.torres@exito.com', ubicacion:{bod:'BOD-00001',ana:'ANA-00001',mod:'MOD-00005',niv:'NIV-00001',caj:'CAJ-00001',car:'CAR-00001',doc:'DOC-00023'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'done',examenes:'done',afiliacion:'done',foto:'done'}, checklistRetiro:{}, timeline:[{fecha:'2019-01-14',tipo:'hito',titulo:'Ingreso',desc:'Analista de Talento Humano.',doc:'DOC-00023'}] },
      { id:'EMP-000005', nombres:'Pedro Luis', apellidos:'Hernández Rojas', cedula:'19876543', cargo:'Supervisor de Piso', empresa:'Olímpica', ciudad:'Barranquilla', estado:'activo', ingreso:'2017-05-03', telefono:'+57 300 999 8877', email:'pedro.hernandez@olimpica.com', ubicacion:{bod:'BOD-00008',ana:'ANA-00078',mod:'MOD-00004',niv:'NIV-00002',caj:'CAJ-00342',car:'CAR-00009',doc:'DOC-00030'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'done',examenes:'done',afiliacion:'done',foto:'done'}, checklistRetiro:{}, timeline:[{fecha:'2017-05-03',tipo:'hito',titulo:'Ingreso',desc:'Supervisor de Piso.',doc:'DOC-00030'}] },
      { id:'EMP-000006', nombres:'Mariana', apellidos:'Suárez Peña', cedula:'43987654', cargo:'Auxiliar Administrativa', empresa:'Carulla', ciudad:'Bogotá', estado:'activo', ingreso:'2022-02-08', telefono:'+57 318 444 5566', email:'mariana.suarez@carulla.com', ubicacion:{bod:'BOD-00005',ana:'ANA-00022',mod:'MOD-00001',niv:'NIV-00004',caj:'CAJ-00401',car:'CAR-00015',doc:'DOC-00036'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'pending',examenes:'pending',afiliacion:'done',foto:'done'}, checklistRetiro:{}, timeline:[{fecha:'2022-02-08',tipo:'hito',titulo:'Ingreso',desc:'Auxiliar Administrativa.',doc:'DOC-00036'}] },
      { id:'EMP-000007', nombres:'María José', apellidos:'Vargas Silva', cedula:'10112233', cargo:'Cajera', empresa:'Éxito', ciudad:'Cali', estado:'activo', ingreso:'2021-07-19', telefono:'+57 311 222 3344', email:'maria.vargas@exito.com', ubicacion:{bod:'BOD-00001',ana:'ANA-00055',mod:'MOD-00002',niv:'NIV-00001',caj:'CAJ-00120',car:'CAR-00003',doc:'DOC-00040'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'done',examenes:'done',afiliacion:'done',foto:'done'}, checklistRetiro:{}, timeline:[{fecha:'2021-07-19',tipo:'hito',titulo:'Ingreso',desc:'Cajera — Éxito Cali.',doc:'DOC-00040'}] },
      { id:'EMP-000008', nombres:'Luis Alberto', apellidos:'Gómez Ruiz', cedula:'70889900', cargo:'Conductor Repartidor', empresa:'Olímpica', ciudad:'Cartagena', estado:'retirado', ingreso:'2016-10-12', retiro:'2024-06-30', telefono:'+57 305 777 8899', email:'luis.gomez@olimpica.com', ubicacion:{bod:'BOD-00008',ana:'ANA-00090',mod:'MOD-00003',niv:'NIV-00002',caj:'CAJ-00422',car:'CAR-00018',doc:'DOC-00046'}, checklistIngreso:{contrato:'done',cedula:'done',diploma:'done',examenes:'done',afiliacion:'done',foto:'done'}, checklistRetiro:{carta:'done',pazysalvo:'done',liquidacion:'done',certificado:'done'}, timeline:[{fecha:'2016-10-12',tipo:'hito',titulo:'Ingreso',desc:'Conductor Repartidor.',doc:'DOC-00046'}] }
    ];
    const inserts = seed.map(e => ({ user_id: sesion.user.id, data: e }));
    const { data: seeded } = await supabase.from('expedientes').insert(inserts).select();
    EMPLEADOS = (seeded || []).map(r => r.data);
  } else {
    EMPLEADOS = data.map(r => r.data);
  }
  rebuildIndex();
  await cacheSet('expedientes', EMPLEADOS);
  renderWidgets();
  updateStatus();
}

async function guardarExpediente(emp){
  const { data, error } = await supabase.from('expedientes')
    .insert([{ user_id: sesion.user.id, data: emp }])
    .select().single();
  if (error){ showToast('Error al guardar: ' + error.message); return false; }
  return true;
}
async function eliminarExpedientePorId(id){
  const { data: all } = await supabase.from('expedientes').select('id, data');
  const found = (all || []).find(r => r.data && r.data.id === id);
  if (!found) return false;
  const { error } = await supabase.from('expedientes').delete().eq('id', found.id);
  return !error;
}

/* ============================================================
   Performance manager
   ============================================================ */
const perf = {
  lastActivity: Date.now(),
  idleThreshold: 3000,
  isIdle: false,
  init(){
    const markActive = () => {
      this.lastActivity = Date.now();
      if (this.isIdle) this.setIdle(false);
    };
    ['mousemove','mousedown','keydown','wheel','touchstart','pointerdown'].forEach(evt => {
      document.addEventListener(evt, markActive, { passive: true });
    });
    setInterval(() => this.tick(), 1000);
  },
  tick(){
    const delta = Date.now() - this.lastActivity;
    if (delta > this.idleThreshold && !this.isIdle) this.setIdle(true);
    this.updateIndicator(delta);
  },
  setIdle(idle){ this.isIdle = idle; document.body.classList.toggle('idle', idle); },
  updateIndicator(delta){
    const el = document.getElementById('perf-indicator');
    const text = document.getElementById('perf-text');
    if (!el || !text) return;
    el.classList.remove('idle','medium','low');
    if (document.hidden){ el.classList.add('idle'); text.textContent = 'tab-off'; }
    else if (delta > 10000){ el.classList.add('idle'); text.textContent = t('perfIdle'); }
    else if (delta > 3000){ text.textContent = t('perfIdle'); }
    else { text.textContent = t('perfActive'); }
  }
};

/* ============================================================
   Dashboard widgets
   ============================================================ */
const WIDGET_CATALOG = {
  kpis: { icon:'apps' }, docs: { icon:'clipboard' }, novelties: { icon:'pie' },
  activity: { icon:'activity' }, shortcuts: { icon:'rocket' }, clock: { icon:'clock' },
  companies: { icon:'chart' }, antiquity: { icon:'calendar' }, physical: { icon:'box' },
  flow: { icon:'flows' }, quicksearch: { icon:'search' },
};
const DEFAULT_WIDGETS = ['kpis','docs','novelties','activity','shortcuts','clock'];
let activeWidgets = [];
try {
  const saved = JSON.parse(localStorage.getItem('docflow-widgets') || 'null');
  activeWidgets = Array.isArray(saved) && saved.length ? saved : [...DEFAULT_WIDGETS];
} catch { activeWidgets = [...DEFAULT_WIDGETS]; }
function saveWidgets(){ try { localStorage.setItem('docflow-widgets', JSON.stringify(activeWidgets)); } catch {} }

function renderWidgets(){
  const grid = $('#widgets-grid');
  if (!grid) return;
  grid.innerHTML = activeWidgets.map((key, idx) => renderWidgetByKey(key, idx)).join('');
  bindWidgetEvents();
  updateStatus();
}
function renderWidgetByKey(key, idx){
  const w = WIDGET_CATALOG[key];
  if (!w) return '';
  const title = t('w' + key.charAt(0).toUpperCase() + key.slice(1));
  let body = '';
  try {
    switch (key) {
      case 'kpis': body = renderWidgetKPIs(); break;
      case 'docs': body = renderWidgetDocs(); break;
      case 'novelties': body = renderWidgetNovelties(); break;
      case 'activity': body = renderWidgetActivity(); break;
      case 'shortcuts': body = renderWidgetShortcuts(); break;
      case 'clock': body = renderWidgetClock(); break;
      case 'companies': body = renderWidgetCompanies(); break;
      case 'antiquity': body = renderWidgetAntiquity(); break;
      case 'physical': body = renderWidgetPhysical(); break;
      case 'flow': body = renderWidgetFlow(); break;
      case 'quicksearch': body = renderWidgetQuickSearch(); break;
    }
  } catch { body = '<div style="padding:20px;text-align:center;color:var(--gray-400)">—</div>'; }
  return `
    <div class="widget" draggable="true" data-widget-key="${key}" data-widget-idx="${idx}">
      <div class="w-controls"><button class="w-ctrl remove" data-remove-widget="${key}" title="${t('removeLabel')}">${ICONS.trash}</button></div>
      <div class="w-header"><div class="w-icon">${ICONS[w.icon] || ICONS.file}</div><div class="w-title">${title}</div></div>
      <div class="w-body">${body}</div>
    </div>`;
}
function renderWidgetKPIs(){
  const total = EMPLEADOS.length;
  const activos = EMPLEADOS.filter(e => e.estado === 'activo').length;
  const retirados = EMPLEADOS.filter(e => e.estado === 'retirado').length;
  const empresas = new Set(EMPLEADOS.map(e => e.empresa)).size;
  return `<div class="kpi-grid">
    <div class="kpi-cell blue"><div class="kpi-value">${total}</div><div class="kpi-label">${t('kpiTotal')}</div></div>
    <div class="kpi-cell green"><div class="kpi-value">${activos}</div><div class="kpi-label">${t('kpiActive')}</div></div>
    <div class="kpi-cell orange"><div class="kpi-value">${empresas}</div><div class="kpi-label">${t('kpiCompanies')}</div></div>
    <div class="kpi-cell red"><div class="kpi-value">${retirados}</div><div class="kpi-label">${t('kpiRetired')}</div></div>
  </div>`;
}
function renderWidgetDocs(){
  const pendingList = EMPLEADOS.map(e => {
    const s = computeDocsStatus(e);
    return { emp: e, pending: s.pending };
  }).filter(x => x.pending > 0).sort((a,b) => b.pending - a.pending).slice(0, 6);
  if (!pendingList.length) return `<div style="padding:20px;text-align:center;color:var(--chart-2);font-size:12px;font-weight:700;">✓ ${t('pendingEmpty')}</div>`;
  return `<div class="pending-list">${pendingList.map(x => {
    const initials = (x.emp.nombres[0] + x.emp.apellidos[0]).toUpperCase();
    return `<div class="pending-item" data-emp-id="${x.emp.id}">
      <div class="pi-avatar">${initials}</div>
      <div class="pi-name">${escapeHtml(x.emp.nombres + ' ' + x.emp.apellidos)}</div>
      <div class="pi-count">${x.pending} ${t('docs')}</div>
    </div>`;
  }).join('')}</div>`;
}
function renderWidgetNovelties(){
  const thisMonth = new Date().toISOString().slice(0,7);
  const counts = { novedad:0, incapacidad:0, vacaciones:0, aumento:0, retiro:0 };
  EMPLEADOS.forEach(e => {
    (e.timeline || []).forEach(tl => {
      if (!tl.fecha || !tl.fecha.startsWith(thisMonth)) return;
      const key = tl.tipo === 'novedad'
        ? (tl.titulo.toLowerCase().includes('incapac') ? 'incapacidad'
          : tl.titulo.toLowerCase().includes('vacacion') ? 'vacaciones'
          : tl.titulo.toLowerCase().includes('aumento') ? 'aumento' : 'novedad')
        : tl.tipo === 'retiro' ? 'retiro' : 'novedad';
      if (counts[key] !== undefined) counts[key]++;
    });
  });
  const total = Object.values(counts).reduce((a,b) => a+b, 0);
  if (!total) return `<div style="padding:20px;text-align:center;color:var(--gray-400);font-size:12px;">${t('activityEmpty')}</div>`;
  const colors = ['var(--chart-1)','var(--chart-3)','var(--chart-2)','var(--chart-5)','var(--chart-4)'];
  const items = [
    { label: t('novedad'), val: counts.novedad },
    { label: t('incapacidad'), val: counts.incapacidad },
    { label: t('vacaciones'), val: counts.vacaciones },
    { label: t('aumento'), val: counts.aumento },
    { label: t('retiro'), val: counts.retiro },
  ].filter(x => x.val > 0);
  let acc = 0;
  const segments = items.map((x, i) => {
    const pct = (x.val / total) * 100;
    const start = acc; acc += pct;
    return `${colors[i % colors.length]} ${start}% ${acc}%`;
  }).join(', ');
  return `<div class="donut-wrap">
    <div class="donut" style="background: conic-gradient(${segments})"></div>
    <div class="donut-legend">${items.map((x, i) => `
      <div class="legend-item">
        <span class="ldot" style="background:${colors[i % colors.length]}"></span>
        <span>${x.label}</span>
        <span class="lvalue">${x.val}</span>
      </div>`).join('')}</div>
  </div>`;
}
function renderWidgetActivity(){
  const events = [];
  EMPLEADOS.forEach(e => (e.timeline || []).forEach(tl => events.push({ emp: e, ...tl })));
  events.sort((a,b) => b.fecha.localeCompare(a.fecha));
  const recent = events.slice(0, 8);
  if (!recent.length) return `<div style="padding:20px;text-align:center;color:var(--gray-400);font-size:12px;">${t('activityEmpty')}</div>`;
  return `<div class="activity-list">${recent.map(ev => `
    <div class="act-item">
      <span class="act-dot ${ev.tipo}"></span>
      <span class="act-text"><b>${escapeHtml(ev.emp.nombres.split(' ')[0])}</b> · ${escapeHtml(ev.titulo)}</span>
      ${ev.doc ? `<span class="act-code">${ev.doc}</span>` : ''}
      <span class="act-date">${formatDateShort(ev.fecha)}</span>
    </div>`).join('')}</div>`;
}
function renderWidgetShortcuts(){
  return `<div class="shortcut-grid">
    <button class="shortcut" data-shortcut="nuevo-empleado"><div class="sc-icon">${ICONS.userplus}</div><span>${t('btnNewEmployee')}</span></button>
    <button class="shortcut" data-shortcut="buscar"><div class="sc-icon">${ICONS.search}</div><span>${t('btnSearch')}</span></button>
    <button class="shortcut" data-shortcut="checklists"><div class="sc-icon">${ICONS.clipboard}</div><span>${t('btnChecklists')}</span></button>
    <button class="shortcut" data-shortcut="reportes"><div class="sc-icon">${ICONS.chart}</div><span>${t('btnReports')}</span></button>
  </div>`;
}
function renderWidgetClock(){
  const now = new Date();
  const hh = String(now.getHours()).padStart(2,'0');
  const mm = String(now.getMinutes()).padStart(2,'0');
  const months = t('monthsLong');
  return `<div class="clock-display">
    <div class="clock-time" id="clock-time">${hh}:${mm}</div>
    <div class="clock-date">${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}</div>
  </div>`;
}
function renderWidgetCompanies(){
  const map = {};
  EMPLEADOS.forEach(e => { map[e.empresa] = (map[e.empresa]||0) + 1; });
  const entries = Object.entries(map).sort((a,b) => b[1]-a[1]);
  const max = Math.max(...entries.map(e => e[1]), 1);
  const colors = ['var(--chart-1)','var(--chart-2)','var(--chart-3)','var(--chart-5)'];
  return `<div class="bar-list">${entries.map(([name, count], i) => `
    <div class="bar-row">
      <span class="bar-label">${escapeHtml(name)}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${(count/max)*100}%;background:${colors[i % colors.length]}"></span></span>
      <span class="bar-value">${count}</span>
    </div>`).join('')}</div>`;
}
function renderWidgetAntiquity(){
  const map = {};
  EMPLEADOS.forEach(e => {
    const ingreso = new Date(e.ingreso);
    const end = e.retiro ? new Date(e.retiro) : new Date();
    const years = (end - ingreso) / (1000*60*60*24*365.25);
    if (!map[e.empresa]) map[e.empresa] = { sum: 0, count: 0 };
    map[e.empresa].sum += years; map[e.empresa].count++;
  });
  const entries = Object.entries(map).map(([emp, d]) => ({ emp, avg: d.sum / d.count })).sort((a,b) => b.avg - a.avg);
  const max = Math.max(...entries.map(e => e.avg), 1);
  return `<div class="bar-list">${entries.map(e => `
    <div class="bar-row">
      <span class="bar-label">${escapeHtml(e.emp)}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${(e.avg/max)*100}%;background:var(--chart-5)"></span></span>
      <span class="bar-value">${e.avg.toFixed(1)} ${t('yearsShort')}</span>
    </div>`).join('')}</div>`;
}
function renderWidgetPhysical(){
  const totalBod = new Set(EMPLEADOS.map(e => (e.ubicacion||{}).bod).filter(Boolean)).size;
  const totalCaj = new Set(EMPLEADOS.map(e => (e.ubicacion||{}).caj).filter(Boolean)).size;
  const totalCar = new Set(EMPLEADOS.map(e => (e.ubicacion||{}).car).filter(Boolean)).size;
  return `<div class="kpi-grid">
    <div class="kpi-cell blue"><div class="kpi-value">${totalBod}</div><div class="kpi-label">Bodegas</div></div>
    <div class="kpi-cell green"><div class="kpi-value">${totalCaj}</div><div class="kpi-label">Cajas</div></div>
    <div class="kpi-cell orange" style="grid-column: span 2;"><div class="kpi-value">${totalCar}</div><div class="kpi-label">Carpetas en uso</div></div>
  </div>`;
}
function renderWidgetFlow(){
  const byMonth = {};
  EMPLEADOS.forEach(e => {
    const mIn = (e.ingreso||'').slice(0,7);
    if (!mIn) return;
    byMonth[mIn] = byMonth[mIn] || { in: 0, out: 0 };
    byMonth[mIn].in++;
    if (e.retiro){
      const mOut = e.retiro.slice(0,7);
      byMonth[mOut] = byMonth[mOut] || { in: 0, out: 0 };
      byMonth[mOut].out++;
    }
  });
  const keys = Object.keys(byMonth).sort().slice(-6);
  const max = Math.max(...keys.map(k => byMonth[k].in + byMonth[k].out), 1);
  const months = t('months');
  return `<div style="display:flex;align-items:flex-end;gap:8px;height:100%;padding:6px 0">
    ${keys.map(k => {
      const d = byMonth[k];
      const hIn = (d.in/max)*80, hOut = (d.out/max)*80;
      const [,m] = k.split('-');
      return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;">
        <div style="display:flex;gap:2px;align-items:flex-end;height:80px">
          <div style="width:10px;height:${hIn}px;background:var(--chart-2);border-radius:3px 3px 0 0"></div>
          <div style="width:10px;height:${hOut}px;background:var(--chart-4);border-radius:3px 3px 0 0"></div>
        </div>
        <span style="font-size:8.5px;color:var(--gray-400);font-weight:700">${months[parseInt(m)-1]}</span>
      </div>`;
    }).join('')}
  </div>`;
}
function renderWidgetQuickSearch(){
  return `<div style="display:flex;flex-direction:column;gap:8px;height:100%;justify-content:center">
    <div style="font-size:11px;color:var(--gray-500);text-align:center">${t('wQuickSearchDesc')}</div>
    <button class="shortcut" data-shortcut="buscar" style="flex-direction:row;justify-content:center;gap:6px;padding:10px">
      <div class="sc-icon" style="width:20px;height:20px">${ICONS.search}</div>
      <span>${t('btnSearch')} (Ctrl+K)</span>
    </button>
  </div>`;
}

function bindWidgetEvents(){
  $$('[data-remove-widget]').forEach(el => {
    el.addEventListener('click', e => {
      e.stopPropagation();
      const key = el.dataset.removeWidget;
      activeWidgets = activeWidgets.filter(k => k !== key);
      saveWidgets(); renderWidgets();
    });
  });
  $$('[data-shortcut]').forEach(el => {
    el.addEventListener('click', () => {
      const sc = el.dataset.shortcut;
      if (sc === 'nuevo-empleado') openNewEmpWindow();
      else if (sc === 'buscar') document.getElementById('search-input').focus();
      else if (sc === 'checklists') openConfigChecklistsWindow();
      else if (sc === 'reportes') showToast('Reportes — próximamente');
    });
  });
  $$('[data-emp-id]').forEach(el => {
    el.addEventListener('click', () => {
      const emp = EMPLEADOS.find(e => e.id === el.dataset.empId);
      if (emp) openExpedienteWindow(emp);
    });
  });
  $$('.widget').forEach(w => {
    w.addEventListener('dragstart', e => {
      if (e.target.closest('.w-ctrl')) { e.preventDefault(); return; }
      w.classList.add('dragging');
      e.dataTransfer.setData('text/plain', w.dataset.widgetKey);
    });
    w.addEventListener('dragend', () => { w.classList.remove('dragging'); $$('.widget').forEach(x => x.classList.remove('drag-over')); });
    w.addEventListener('dragover', e => { e.preventDefault(); if (!w.classList.contains('dragging')) w.classList.add('drag-over'); });
    w.addEventListener('dragleave', () => w.classList.remove('drag-over'));
    w.addEventListener('drop', e => {
      e.preventDefault();
      w.classList.remove('drag-over');
      const srcKey = e.dataTransfer.getData('text/plain');
      const dstKey = w.dataset.widgetKey;
      if (!srcKey || srcKey === dstKey) return;
      const srcIdx = activeWidgets.indexOf(srcKey), dstIdx = activeWidgets.indexOf(dstKey);
      if (srcIdx < 0 || dstIdx < 0) return;
      activeWidgets.splice(srcIdx, 1);
      activeWidgets.splice(dstIdx, 0, srcKey);
      saveWidgets(); renderWidgets();
    });
  });
}

function openAddWidgetModal(){
  const availKeys = Object.keys(WIDGET_CATALOG).filter(k => !activeWidgets.includes(k));
  if (!availKeys.length){ showToast('Todos los widgets ya están activos'); return; }
  const modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:700;display:flex;align-items:center;justify-content:center;padding:16px;';
  modal.innerHTML = `
    <div style="background:var(--panel-bg);border-radius:16px;width:min(560px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column;box-shadow:0 20px 60px -12px rgba(0,0,0,0.4);overflow:hidden;">
      <div style="padding:14px 18px;border-bottom:1px solid var(--gray-200);display:flex;align-items:center;gap:12px">
        <div style="font-size:14.5px;font-weight:700;color:var(--gray-800);flex:1">${t('addWidgetTitle')}</div>
        <button style="width:28px;height:28px;border-radius:7px;border:none;background:transparent;color:var(--gray-400);font-size:19px;cursor:pointer" data-close>×</button>
      </div>
      <div style="padding:16px 18px;overflow-y:auto">
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px">
          ${availKeys.map(k => {
            const w = WIDGET_CATALOG[k];
            const title = t('w' + k.charAt(0).toUpperCase() + k.slice(1));
            const desc = t('w' + k.charAt(0).toUpperCase() + k.slice(1) + 'Desc');
            return `<button class="aw-item" data-add-key="${k}" style="padding:12px;border:1px solid var(--gray-200);border-radius:9px;background:var(--panel-bg);cursor:pointer;text-align:left;font-family:inherit;display:flex;flex-direction:column;gap:6px">
              <div style="width:32px;height:32px;border-radius:8px;background:var(--blue-soft);color:var(--blue);display:flex;align-items:center;justify-content:center">${ICONS[w.icon] || ICONS.file}</div>
              <div style="font-size:12px;font-weight:700;color:var(--gray-800)">${title}</div>
              <div style="font-size:10.5px;color:var(--gray-500);line-height:1.3">${desc}</div>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) modal.remove(); });
  modal.querySelectorAll('[data-add-key]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.addKey;
      if (!activeWidgets.includes(key)){
        activeWidgets.push(key);
        saveWidgets(); renderWidgets();
        showToast('Widget añadido');
      }
      modal.remove();
    });
  });
}

/* ============================================================
   Tiling + Dock
   ============================================================ */
const MAX_VISIBLE = 4;
const tilingArea = $('#tiling-area');
const minimizedDock = $('#minimized-dock');
const dashboard = $('#dashboard');
const windows = new Map();
const openOrder = [];
let focusedId = null;
let zCounter = 100;
let maximizedId = null;
let maximizedPrevRect = null;

function getDesktopSize(){
  const r = $('#desktop').getBoundingClientRect();
  return { width: r.width, height: r.height };
}
function getDockWidth(){ return minimizedDock.classList.contains('visible') ? 96 : 0; }
function computeLayout(n){
  const { width: W, height: H } = getDesktopSize();
  const gap = 8, pad = 8;
  const dockW = getDockWidth();
  const dockGap = dockW > 0 ? gap : 0;
  const areaLeft = pad + dockW + dockGap;
  const areaRight = W - pad;
  // Si la isla está colapsada, empieza casi arriba. Si no, deja espacio para la isla.
  const islandCollapsed = document.getElementById('island-layer').classList.contains('collapsed');
  const areaTop = islandCollapsed ? pad + 30 : pad + 130;
  const areaBottom = H - pad - 32;
  const usableW = areaRight - areaLeft;
  const usableH = areaBottom - areaTop;
  const rects = [];
  if (n === 0) return rects;
  if (n === 1) rects.push({ left: areaLeft, top: areaTop, width: usableW, height: usableH });
  else if (n === 2){
    const w = (usableW - gap) / 2;
    rects.push({ left: areaLeft, top: areaTop, width: w, height: usableH });
    rects.push({ left: areaLeft + w + gap, top: areaTop, width: w, height: usableH });
  } else if (n === 3){
    const leftW = usableW * 0.55 - gap/2;
    const rightW = usableW - leftW - gap;
    const rightH = (usableH - gap) / 2;
    rects.push({ left: areaLeft, top: areaTop, width: leftW, height: usableH });
    rects.push({ left: areaLeft + leftW + gap, top: areaTop, width: rightW, height: rightH });
    rects.push({ left: areaLeft + leftW + gap, top: areaTop + rightH + gap, width: rightW, height: rightH });
  } else {
    const w = (usableW - gap) / 2;
    const h = (usableH - gap) / 2;
    rects.push({ left: areaLeft, top: areaTop, width: w, height: h });
    rects.push({ left: areaLeft + w + gap, top: areaTop, width: w, height: h });
    rects.push({ left: areaLeft, top: areaTop + h + gap, width: w, height: h });
    rects.push({ left: areaLeft + w + gap, top: areaTop + h + gap, width: w, height: h });
  }
  return rects;
}
function computeMaximizedRect(){
  const { width: W, height: H } = getDesktopSize();
  const pad = 8;
  const islandCollapsed = document.getElementById('island-layer').classList.contains('collapsed');
  const top = islandCollapsed ? pad + 30 : pad + 130;
  return { left: pad, top, width: W - pad*2, height: H - top - pad - 32 };
}
function applyFocusEffect(){
  windows.forEach((mgr, id) => {
    if (id === maximizedId){ mgr.el.classList.add('active'); mgr.el.classList.remove('inactive'); mgr.el.style.zIndex = 200; return; }
    const isActive = (id === focusedId);
    mgr.el.classList.toggle('active', isActive);
    mgr.el.classList.toggle('inactive', !isActive);
    mgr.el.style.zIndex = isActive ? ++zCounter : 10;
  });
}
function relayout(){
  let visible = openOrder.filter(id => { const m = windows.get(id); return m && !m.minimized; });
  let minimized = openOrder.filter(id => { const m = windows.get(id); return m && m.minimized; });
  while (visible.length > MAX_VISIBLE){
    const oldest = visible.shift();
    const m = windows.get(oldest);
    if (m) m.minimized = true;
    minimized.unshift(oldest);
  }
  while (visible.length < MAX_VISIBLE && minimized.length > 0){
    const restoreId = minimized.shift();
    const m = windows.get(restoreId);
    if (m) m.minimized = false;
    visible.push(restoreId);
  }
  const anyMinimized = minimized.length > 0;
  minimizedDock.classList.toggle('visible', anyMinimized);
  document.documentElement.style.setProperty('--dock-w', anyMinimized ? '96px' : '0px');

  if (windows.size > 0) dashboard.classList.add('blurred');
  else dashboard.classList.remove('blurred');

  if (maximizedId){
    const mm = windows.get(maximizedId);
    if (!mm) maximizedId = null;
    else {
      windows.forEach((m, id) => { if (id !== maximizedId) m.el.style.display = 'none'; });
      const r = computeMaximizedRect();
      mm.el.style.left = r.left + 'px';
      mm.el.style.top = r.top + 'px';
      mm.el.style.width = r.width + 'px';
      mm.el.style.height = r.height + 'px';
      mm.el.style.display = '';
      mm.el.classList.add('maximized');
      focusedId = maximizedId;
      applyFocusEffect();
      renderMinimizedDock(minimized);
      updateStatus();
      return;
    }
  }
  const rects = computeLayout(visible.length);
  visible.forEach((id, i) => {
    const m = windows.get(id);
    if (!m) return;
    const r = rects[i];
    m.el.style.left = r.left + 'px';
    m.el.style.top = r.top + 'px';
    m.el.style.width = r.width + 'px';
    m.el.style.height = r.height + 'px';
    m.el.style.display = '';
    m.el.classList.remove('maximized');
  });
  windows.forEach((m, id) => { if (m.minimized || !visible.includes(id)) m.el.style.display = 'none'; });
  if (!focusedId || !visible.includes(focusedId)) focusedId = visible[visible.length - 1] || null;
  applyFocusEffect();
  renderMinimizedDock(minimized);
  updateStatus();
}
function updateStatus(){
  const visible = openOrder.filter(id => windows.get(id) && !windows.get(id).minimized).length;
  const minimized = openOrder.filter(id => windows.get(id) && windows.get(id).minimized).length;
  const winEl = document.getElementById('sb-windows');
  if (winEl) winEl.textContent = visible + ' ' + (currentLang==='en'?'visible':'visibles') + ' · ' + minimized + ' ' + (currentLang==='en'?'minimized':'minimizadas');
  const empEl = document.getElementById('sb-employees');
  if (empEl) empEl.textContent = EMPLEADOS.length + ' ' + (currentLang==='en'?'employees':'empleados');
}
function renderMinimizedDock(minimizedIds){
  if (!minimizedIds.length){ minimizedDock.innerHTML = ''; return; }
  minimizedDock.innerHTML = `
    <div class="dock-header">${minimizedIds.length} ${currentLang==='en'?'min':'min'}</div>
    ${minimizedIds.map(id => {
      const m = windows.get(id);
      return `<div class="mini-win" data-restore="${id}" title="${escapeHtml(m.title)}">
        <div class="mw-icon">${m.icon || ICONS.file}</div>
        <div class="mw-name">${escapeHtml(m.title)}</div>
        <button class="mw-close" data-close="${id}">×</button>
      </div>`;
    }).join('')}
  `;
  minimizedDock.querySelectorAll('.mini-win').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) return;
      restoreWindow(el.dataset.restore);
    });
  });
  minimizedDock.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', e => { e.stopPropagation(); closeWindow(el.dataset.close); });
  });
}
function createWindow({ id, title, sub, icon, bodyHtml, footerHtml, onMount, onClose }){
  if (windows.has(id)){ restoreWindow(id); if (onMount) onMount(windows.get(id).el); return windows.get(id); }
  const el = document.createElement('div');
  el.className = 'window';
  el.dataset.winId = id;
  el.innerHTML = `
    <div class="win-titlebar">
      <div class="win-title">
        <span class="wt-icon">${icon || ICONS.file}</span>
        <span class="wt-text">${escapeHtml(title)}</span>
        ${sub ? `<span class="wt-sub">${escapeHtml(sub)}</span>` : ''}
      </div>
      <div class="win-controls">
        <button class="win-ctrl max" data-ctrl="maximize">${ICONS.maximize}</button>
        <button class="win-ctrl close" data-ctrl="close">${ICONS.close}</button>
      </div>
    </div>
    <div class="win-body">${bodyHtml || ''}</div>
    ${footerHtml ? `<div class="win-actions">${footerHtml}</div>` : ''}
  `;
  tilingArea.appendChild(el);
  const mgr = { el, title, icon, minimized: false, onClose };
  windows.set(id, mgr);
  openOrder.push(id);
  el.addEventListener('mouseenter', () => {
    if (focusedId !== id && !maximizedId){ focusedId = id; applyFocusEffect(); }
  });
  el.querySelectorAll('[data-ctrl]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const act = btn.dataset.ctrl;
      if (act === 'close') closeWindow(id);
      else if (act === 'maximize') toggleMaximize(id);
    });
  });
  if (onMount) onMount(el);
  focusedId = id;
  relayout();
  return mgr;
}
function restoreWindow(id){
  const m = windows.get(id);
  if (!m) return;
  if (maximizedId && maximizedId !== id) restoreMaximized();
  m.minimized = false;
  focusedId = id;
  relayout();
}
function closeWindow(id){
  const m = windows.get(id);
  if (!m) return;
  if (m.onClose) m.onClose();
  if (maximizedId === id) maximizedId = null;
  m.el.remove();
  windows.delete(id);
  const idx = openOrder.indexOf(id);
  if (idx >= 0) openOrder.splice(idx, 1);
  if (focusedId === id){
    const vis = openOrder.filter(x => windows.get(x) && !windows.get(x).minimized);
    focusedId = vis[vis.length - 1] || null;
  }
  relayout();
}
function toggleMaximize(id){
  const m = windows.get(id);
  if (!m) return;
  if (maximizedId === id) restoreMaximized();
  else {
    if (maximizedId) restoreMaximized();
    maximizedPrevRect = { left: m.el.style.left, top: m.el.style.top, width: m.el.style.width, height: m.el.style.height };
    maximizedId = id;
    focusedId = id;
    const btn = m.el.querySelector('[data-ctrl="maximize"]');
    if (btn) btn.innerHTML = ICONS.restore;
    relayout();
  }
}
function restoreMaximized(){
  if (!maximizedId) return;
  const m = windows.get(maximizedId);
  if (m){
    const btn = m.el.querySelector('[data-ctrl="maximize"]');
    if (btn) btn.innerHTML = ICONS.maximize;
    m.el.classList.remove('maximized');
    if (maximizedPrevRect) Object.assign(m.el.style, maximizedPrevRect);
  }
  maximizedId = null;
  maximizedPrevRect = null;
  requestAnimationFrame(() => relayout());
}
function closeAllWindows(){
  [...openOrder].forEach(id => {
    const m = windows.get(id);
    if (m && m.el) m.el.remove();
  });
  windows.clear();
  openOrder.length = 0;
  focusedId = null;
  maximizedId = null;
  maximizedPrevRect = null;
  relayout();
  showToast(t('btnCloseAll'));
}

/* ============================================================
   Ventanas específicas
   ============================================================ */
function openExpedienteWindow(emp){
  const id = 'exp-' + emp.id;
  const initials = (emp.nombres[0] + emp.apellidos[0]).toUpperCase();
  const isRetired = emp.estado === 'retirado';
  const docsStatus = computeDocsStatus(emp);
  const docsTag = docsStatus.complete
    ? `<span class="exp-tag complete">${currentLang==='en'?'Docs up to date':'Docs al día'}</span>`
    : `<span class="exp-tag pending">${docsStatus.ok}/${docsStatus.total} docs</span>`;
  const bodyHtml = `
    <div class="exp-inner">
      <div class="exp-header">
        <div class="exp-photo ${isRetired?'retired':''}">${initials}<span class="status-dot"></span></div>
        <div class="exp-main">
          <div class="exp-name">${escapeHtml(emp.nombres+' '+emp.apellidos)}</div>
          <div class="exp-pos"><b>${escapeHtml(emp.cargo)}</b> · ${escapeHtml(emp.empresa)} · ${escapeHtml(emp.ciudad||'')}</div>
          <div class="exp-tags">
            <span class="exp-tag code">${emp.cedula}</span>
            <span class="exp-tag code">${emp.id}</span>
            <span class="exp-tag ${isRetired?'retired':'active'}">${isRetired?t('retired'):t('active')}</span>
            ${docsTag}
          </div>
        </div>
      </div>
      <div class="exp-body">
        <div class="exp-col">
          <div class="section-title"><svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>${currentLang==='en'?'Physical location':'Ubicación física'}</div>
          <div class="chain" id="chain-${emp.id}"></div>
          <div class="section-title"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${currentLang==='en'?'Career history':'Historia laboral'}</div>
          <div class="timeline" id="tl-${emp.id}"></div>
        </div>
        <div class="exp-col">
          <div class="section-title"><svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${currentLang==='en'?'Profile':'Ficha'}</div>
          <div class="info-grid">
            <div class="info-row"><div class="info-label">${currentLang==='en'?'ID':'Cédula'}</div><div class="info-value">${emp.cedula}</div></div>
            <div class="info-row"><div class="info-label">${currentLang==='en'?'Code':'Código'}</div><div class="info-value">${emp.id}</div></div>
            <div class="info-row"><div class="info-label">${currentLang==='en'?'Phone':'Teléfono'}</div><div class="info-value">${emp.telefono||'—'}</div></div>
            <div class="info-row"><div class="info-label">${currentLang==='en'?'Email':'Correo'}</div><div class="info-value">${emp.email||'—'}</div></div>
            <div class="info-row"><div class="info-label">${currentLang==='en'?'Hire date':'Ingreso'}</div><div class="info-value">${formatDate(emp.ingreso)}</div></div>
          </div>
          <div class="section-title" style="margin-top:14px"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>${currentLang==='en'?'Actions':'Acciones'}</div>
          <div class="actions-grid" id="actions-${emp.id}"></div>
        </div>
      </div>
    </div>
  `;
  createWindow({
    id, title: emp.nombres + ' ' + emp.apellidos, sub: emp.id,
    icon: ICONS.user, bodyHtml,
    onMount: el => renderExpedienteContent(el, emp)
  });
  $('#sb-company').textContent = emp.empresa;
}
function renderExpedienteContent(el, emp){
  const u = emp.ubicacion || {};
  const lvls = [
    {key:'bod', lvl:'Bodega'}, {key:'ana', lvl:'Anaquel'}, {key:'mod', lvl:'Módulo'},
    {key:'niv', lvl:'Nivel'}, {key:'caj', lvl:'Caja'}, {key:'car', lvl:'Carpeta'}, {key:'doc', lvl:'Documento'}
  ];
  const chainHtml = lvls.map((c,i) => {
    const val = u[c.key];
    const step = val
      ? `<span class="chain-step" data-code="${val}"><span class="lvl">${c.lvl}</span>${val}</span>`
      : `<span class="chain-step empty"><span class="lvl">${c.lvl}</span>—</span>`;
    return step + (i < lvls.length-1 ? '<span class="chain-arrow">→</span>' : '');
  }).join('');
  el.querySelector(`#chain-${emp.id}`).innerHTML = `
    <div class="chain-title"><svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>${currentLang==='en'?'Physical chain of custody':'Cadena de custodia física'}</div>
    <div class="chain-path">${chainHtml}</div>
  `;
  el.querySelectorAll('.chain-step[data-code]').forEach(s => {
    s.addEventListener('click', () => copyCode(s.dataset.code));
  });
  const sorted = [...(emp.timeline||[])].sort((a,b) => b.fecha.localeCompare(a.fecha));
  el.querySelector(`#tl-${emp.id}`).innerHTML = sorted.map(t => `
    <div class="tl-item ${t.tipo}">
      <div class="tl-date">${formatDate(t.fecha)}</div>
      <div class="tl-title">${escapeHtml(t.titulo)} ${t.doc?`<span class="tl-doc" data-code="${t.doc}">${t.doc}</span>`:''}</div>
      <div class="tl-desc">${escapeHtml(t.desc)}</div>
    </div>
  `).join('');
  el.querySelectorAll('.tl-doc[data-code]').forEach(d => {
    d.addEventListener('click', () => copyCode(d.dataset.code));
  });
  const activeTypes = NOVEDADES.filter(n => n.enabled);
  el.querySelector(`#actions-${emp.id}`).innerHTML = activeTypes.map(n => `
    <button class="action-card" data-open-nov="${n.key}" data-emp="${emp.id}">
      <span class="action-icon">${ICONS[n.icon]||ICONS.custom}</span>
      <span class="action-label">${escapeHtml(getNovLabel(n))}</span>
      <span class="action-sub">${escapeHtml(n.sub||'')}</span>
    </button>
  `).join('');
  el.querySelectorAll('[data-open-nov]').forEach(b => {
    b.addEventListener('click', () => openNovedadWindow(emp, b.dataset.openNov));
  });
  const leftCol = el.querySelector(`#tl-${emp.id}`).closest('.exp-col');
  let docsSection = leftCol.querySelector('.docs-section');
  if (!docsSection){
    docsSection = document.createElement('div');
    docsSection.className = 'docs-section';
    leftCol.appendChild(docsSection);
  }
  renderDocsSection(docsSection, emp);
}
function renderDocsSection(container, emp){
  const status = computeDocsStatus(emp);
  const { ingreso, retiro, novedades } = collectAllDocuments(emp);
  const pct = status.total > 0 ? Math.round((status.ok / status.total) * 100) : 0;
  const badgeClass = status.complete ? 'complete' : (status.total > 0 ? 'pending' : 'empty');
  const badgeText = status.complete
    ? (currentLang==='en'?'✓ Docs up to date':'✓ Documentos al día')
    : (status.total > 0 ? `${status.ok}/${status.total} · ${status.pending} ${currentLang==='en'?'pending':'pend.'}` : (currentLang==='en'?'No documents':'Sin documentos'));
  function renderGroup(title, items, extraClass=''){
    if (!items.length) return '';
    return `<div>
      <div class="docs-group-title"><span>${escapeHtml(title)}</span><span class="cnt">${items.length}</span></div>
      <div class="docs-list">${items.map(it => {
        const cls = it.status === 'done' || it.status === 'ok' ? 'ok' : it.status === 'skipped' ? 'skipped' : 'pending';
        const icon = cls === 'ok' ? ICONS.check : (cls === 'skipped' ? ICONS.skip : '');
        const codeHtml = it.code
          ? `<span class="di-code" data-code="${it.code}">${it.code}</span>`
          : `<span class="di-code missing">${currentLang==='en'?'pending':'pendiente'}</span>`;
        return `<div class="doc-item ${cls} ${extraClass}">
          <div class="di-check">${icon}</div>
          <div class="di-name">${escapeHtml(it.name)}</div>
          ${codeHtml}
        </div>`;
      }).join('')}</div>
    </div>`;
  }
  container.innerHTML = `
    <div class="docs-header">
      <div class="docs-title"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>${currentLang==='en'?'Record documents':'Documentos del expediente'}</div>
      <div class="docs-summary">
        <div class="progress-mini"><div class="fill" style="width:${pct}%"></div></div>
        <span class="docs-badge ${badgeClass}">${badgeText}</span>
      </div>
    </div>
    <div class="docs-groups">
      ${renderGroup(currentLang==='en'?'Checklist · Hire':'Checklist · Ingreso', ingreso)}
      ${retiro.length ? renderGroup(currentLang==='en'?'Checklist · Exit':'Checklist · Retiro', retiro) : ''}
      ${novedades.length ? renderGroup(currentLang==='en'?'Registered events':'Novedades registradas', novedades, 'novedad') : ''}
    </div>
  `;
  container.querySelectorAll('.di-code[data-code]').forEach(el => {
    el.addEventListener('click', () => copyCode(el.dataset.code));
  });
}

function openNovedadWindow(emp, preselectKey){
  const id = 'nov-' + emp.id + '-' + Date.now();
  const enabled = NOVEDADES.filter(n => n.enabled);
  if (!enabled.length){ showToast('No hay tipos de novedad activos'); return; }
  let selectedType = preselectKey || enabled[0].key;
  if (!enabled.find(n => n.key === selectedType)) selectedType = enabled[0].key;
  const bodyHtml = `
    <div class="nov-inner">
      <div class="form-group">
        <label>${currentLang==='en'?'Event type':'Tipo de novedad'} <span class="req">*</span></label>
        <div class="type-picker" id="tp-${id}">
          ${enabled.map(n => `
            <button type="button" class="type-chip ${n.key===selectedType?'active':''}" data-key="${n.key}">
              <span class="tc-icon">${ICONS[n.icon]||ICONS.custom}</span>
              <span><span class="tc-label">${escapeHtml(getNovLabel(n))}</span><span class="tc-code">${n.key.toUpperCase().slice(0,8)}</span></span>
            </button>`).join('')}
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>${currentLang==='en'?'Date':'Fecha'} *</label><input type="date" id="novf-${id}" value="${new Date().toISOString().slice(0,10)}"></div>
        <div class="form-group"><label>${currentLang==='en'?'Days':'Días'}</label><input type="number" id="novd-${id}" min="0" placeholder="${currentLang==='en'?'Optional':'Opcional'}"></div>
      </div>
      <div class="form-group"><label>${currentLang==='en'?'Description':'Descripción'}</label><textarea id="novdesc-${id}" placeholder="${currentLang==='en'?'Details...':'Detalle...'}"></textarea></div>
      <div class="doc-preview">
        <div class="dp-icon">${ICONS.file}</div>
        <div class="dp-info">
          <div class="dp-lbl">${currentLang==='en'?'Generated code':'Código que se generará'}</div>
          <div class="dp-code" id="novcode-${id}">DOC-${String(docCounter).padStart(6,'0')}</div>
        </div>
      </div>
    </div>`;
  const footerHtml = `
    <button class="btn-secondary" data-cancel>${currentLang==='en'?'Cancel':'Cancelar'}</button>
    <button class="btn-primary" data-save><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>${currentLang==='en'?'Register':'Registrar'}</button>
  `;
  createWindow({
    id, title: currentLang==='en'?'New event':'Nueva novedad', sub: emp.nombres.split(' ')[0] + ' · ' + emp.id,
    icon: ICONS.star, bodyHtml, footerHtml,
    onMount: el => {
      const tp = el.querySelector(`#tp-${id}`);
      tp.querySelectorAll('.type-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          selectedType = chip.dataset.key;
          tp.querySelectorAll('.type-chip').forEach(x => x.classList.toggle('active', x.dataset.key === selectedType));
        });
      });
      el.querySelector('[data-cancel]').addEventListener('click', () => closeWindow(id));
      el.querySelector('[data-save]').addEventListener('click', async () => {
        const fecha = el.querySelector(`#novf-${id}`).value;
        const dias = el.querySelector(`#novd-${id}`).value;
        const desc = el.querySelector(`#novdesc-${id}`).value.trim();
        if (!fecha){ showToast('Indica la fecha'); return; }
        const type = NOVEDADES.find(n => n.key === selectedType);
        const code = await generarCodigoUnico('DOC');
        const titulo = getNovLabel(type) + (dias ? ` (${dias} ${currentLang==='en'?'day':'día'}${dias!=='1'?'s':''})` : '');
        emp.timeline.push({ fecha, tipo: selectedType === 'retiro' ? 'retiro' : 'novedad', titulo, desc: desc || type.sub || '', doc: code });
        docCounter++;
        // Persistir el expediente actualizado
        await actualizarExpedienteEnSupabase(emp);
        closeWindow(id);
        const expWin = windows.get('exp-' + emp.id);
        if (expWin) renderExpedienteContent(expWin.el, emp);
        renderWidgets();
        showToast(`✓ ${getNovLabel(type)} · ${code}`);
      });
    }
  });
}

async function actualizarExpedienteEnSupabase(emp){
  // Buscar por data->>'id' (más confiable que contains)
  const { data, error } = await supabase
    .from('expedientes')
    .select('id')
    .eq('data->>id', emp.id)
    .limit(1);
  if (error || !data || !data[0]){
    // Fallback: buscar todos y filtrar en cliente
    const { data: all } = await supabase.from('expedientes').select('id, data');
    const found = (all || []).find(r => r.data && r.data.id === emp.id);
    if (!found) return false;
    const { error: err2 } = await supabase.from('expedientes').update({ data: emp }).eq('id', found.id);
    if (!err2) await cacheSet('expedientes', EMPLEADOS);
    return !err2;
  }
  const { error: errUpd } = await supabase.from('expedientes').update({ data: emp }).eq('id', data[0].id);
  if (!errUpd) await cacheSet('expedientes', EMPLEADOS);
  return !errUpd;
}

function openConfigNovedadesWindow(){
  const id = 'cfg-nov';
  function buildBody(){
    return `
      <div style="padding:12px 14px;display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;flex-direction:column;gap:6px">
          ${NOVEDADES.map(n => `
            <div class="config-item ${n.enabled?'':'disabled'}">
              <div class="ci-icon">${ICONS[n.icon]||ICONS.custom}</div>
              <div class="ci-info">
                <div class="ci-name">${escapeHtml(getNovLabel(n))}</div>
                <div class="ci-code">${n.key.toUpperCase().replace(/_/g,'-')}${n.builtin?' · sistema':''}</div>
              </div>
              <button class="toggle-switch ${n.enabled?'on':''}" data-ctoggle="${n.key}"></button>
              ${!n.builtin?`<button class="ci-del" data-cdel="${n.key}">${ICONS.trash}</button>`:''}
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:5px;padding:8px;border:1.5px dashed var(--gray-300);border-radius:8px;background:var(--panel-bg-soft)">
          <input type="text" placeholder="${currentLang==='en'?'New type...':'Nuevo tipo...'}" maxlength="40" data-newname style="flex:1;padding:6px 9px;border:1.5px solid var(--gray-200);border-radius:6px;font-size:12px;font-family:inherit;outline:none;background:var(--input-bg);color:var(--text)">
          <button data-newadd style="padding:6px 11px;border-radius:6px;background:var(--blue);color:#fff;border:none;cursor:pointer;font-size:11.5px;font-weight:700;font-family:inherit;display:flex;align-items:center;gap:4px">
            <svg viewBox="0 0 24 24" style="width:11px;height:11px;stroke:currentColor;fill:none;stroke-width:2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>${currentLang==='en'?'Add':'Añadir'}
          </button>
        </div>
      </div>`;
  }
  createWindow({ id, title: currentLang==='en'?'Event configuration':'Configuración de novedades', sub: currentLang==='en'?'Modules':'Módulos', icon: ICONS.settings, bodyHtml: buildBody(), onMount: el => bindCfg(el) });
  function bindCfg(el){
    el.querySelectorAll('[data-ctoggle]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const k = btn.dataset.ctoggle;
        const n = NOVEDADES.find(x => x.key === k);
        if (!n) return;
        n.enabled = !n.enabled;
        await guardarConfig();
        el.querySelector('.win-body').innerHTML = buildBody();
        bindCfg(el);
      });
    });
    el.querySelectorAll('[data-cdel]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const k = btn.dataset.cdel;
        const n = NOVEDADES.find(x => x.key === k);
        if (!n || n.builtin) return;
        NOVEDADES = NOVEDADES.filter(x => x.key !== k);
        await guardarConfig();
        el.querySelector('.win-body').innerHTML = buildBody();
        bindCfg(el);
      });
    });
    const add = el.querySelector('[data-newadd]');
    const inp = el.querySelector('[data-newname]');
    add.addEventListener('click', async () => {
      const label = inp.value.trim();
      if (!label){ showToast('Escribe un nombre'); return; }
      if (NOVEDADES.some(n => n.label.toLowerCase() === label.toLowerCase())){ showToast('Ya existe'); return; }
      NOVEDADES.push({key:'custom_'+Date.now().toString(36), label, sub:'Personalizado', enabled:true, builtin:false, icon:'custom'});
      await guardarConfig();
      inp.value = '';
      el.querySelector('.win-body').innerHTML = buildBody();
      bindCfg(el);
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); add.click(); } });
  }
}

function openConfigChecklistsWindow(){
  const id = 'cfg-chk';
  let tab = 'ingreso';
  function buildBody(){
    return `
      <div style="padding:12px 14px;display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;gap:3px;background:var(--gray-100);padding:3px;border-radius:7px">
          <button class="cl-tab" data-cltab="ingreso" style="flex:1;padding:6px 8px;border-radius:5px;border:none;background:${tab==='ingreso'?'var(--panel-bg)':'transparent'};color:${tab==='ingreso'?'var(--blue)':'var(--gray-600)'};font-size:11px;font-weight:700;cursor:pointer;font-family:inherit">📥 ${currentLang==='en'?'Hire':'Ingreso'}</button>
          <button class="cl-tab" data-cltab="retiro" style="flex:1;padding:6px 8px;border-radius:5px;border:none;background:${tab==='retiro'?'var(--panel-bg)':'transparent'};color:${tab==='retiro'?'var(--blue)':'var(--gray-600)'};font-size:11px;font-weight:700;cursor:pointer;font-family:inherit">📤 ${currentLang==='en'?'Exit':'Retiro'}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${CHECKLISTS[tab].map(it => `
            <div class="config-item ${it.enabled?'':'disabled'}">
              <div class="ci-icon">${ICONS.file}</div>
              <div class="ci-info">
                <div class="ci-name">${escapeHtml(it.label)}</div>
                <div class="ci-code">${it.key.toUpperCase().replace(/_/g,'-')}${it.builtin?' · sistema':''}</div>
              </div>
              <button class="toggle-switch ${it.enabled?'on':''}" data-ctoggle="${it.key}"></button>
              ${!it.builtin?`<button class="ci-del" data-cdel="${it.key}">${ICONS.trash}</button>`:''}
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:5px;padding:8px;border:1.5px dashed var(--gray-300);border-radius:8px;background:var(--panel-bg-soft)">
          <input type="text" placeholder="${currentLang==='en'?'New document...':'Nuevo documento...'}" maxlength="60" data-newname style="flex:1;padding:6px 9px;border:1.5px solid var(--gray-200);border-radius:6px;font-size:12px;font-family:inherit;outline:none;background:var(--input-bg);color:var(--text)">
          <button data-newadd style="padding:6px 11px;border-radius:6px;background:var(--blue);color:#fff;border:none;cursor:pointer;font-size:11.5px;font-weight:700;font-family:inherit;display:flex;align-items:center;gap:4px">
            <svg viewBox="0 0 24 24" style="width:11px;height:11px;stroke:currentColor;fill:none;stroke-width:2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>${currentLang==='en'?'Add':'Añadir'}
          </button>
        </div>
      </div>`;
  }
  createWindow({ id, title: currentLang==='en'?'Checklist configuration':'Configuración de checklists', sub: currentLang==='en'?'Documents':'Documentos', icon: ICONS.clipboard, bodyHtml: buildBody(), onMount: el => bindCfg(el) });
  function bindCfg(el){
    el.querySelectorAll('[data-cltab]').forEach(t => {
      t.addEventListener('click', () => {
        tab = t.dataset.cltab;
        el.querySelector('.win-body').innerHTML = buildBody();
        bindCfg(el);
      });
    });
    el.querySelectorAll('[data-ctoggle]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const k = btn.dataset.ctoggle;
        const it = CHECKLISTS[tab].find(x => x.key === k);
        if (!it) return;
        it.enabled = !it.enabled;
        await guardarConfig();
        el.querySelector('.win-body').innerHTML = buildBody();
        bindCfg(el);
      });
    });
    el.querySelectorAll('[data-cdel]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const k = btn.dataset.cdel;
        const it = CHECKLISTS[tab].find(x => x.key === k);
        if (!it || it.builtin) return;
        CHECKLISTS[tab] = CHECKLISTS[tab].filter(x => x.key !== k);
        await guardarConfig();
        el.querySelector('.win-body').innerHTML = buildBody();
        bindCfg(el);
      });
    });
    const add = el.querySelector('[data-newadd]');
    const inp = el.querySelector('[data-newname]');
    add.addEventListener('click', async () => {
      const label = inp.value.trim();
      if (!label){ showToast('Escribe un nombre'); return; }
      if (CHECKLISTS[tab].some(x => x.label.toLowerCase() === label.toLowerCase())){ showToast('Ya existe'); return; }
      CHECKLISTS[tab].push({key:'custom_'+Date.now().toString(36), label, enabled:true, builtin:false});
      await guardarConfig();
      inp.value = '';
      el.querySelector('.win-body').innerHTML = buildBody();
      bindCfg(el);
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); add.click(); } });
  }
}

function openNewEmpWindow(){
  const id = 'new-emp';
  const bodyHtml = `
    <div style="padding:14px 16px;display:flex;flex-direction:column;gap:10px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label>${currentLang==='en'?'First names':'Nombres'} *</label><input type="text" data-f="nombres"></div>
        <div class="form-group"><label>${currentLang==='en'?'Last names':'Apellidos'} *</label><input type="text" data-f="apellidos"></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label>${currentLang==='en'?'ID number':'Cédula'} *</label><input type="text" data-f="cedula"></div>
        <div class="form-group"><label>${currentLang==='en'?'Phone':'Teléfono'}</label><input type="text" data-f="telefono"></div>
      </div>
      <div class="form-group"><label>${currentLang==='en'?'Email':'Correo'}</label><input type="email" data-f="email"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label>${currentLang==='en'?'Company':'Empresa'} *</label><input type="text" data-f="empresa"></div>
        <div class="form-group"><label>${currentLang==='en'?'Position':'Cargo'} *</label><input type="text" data-f="cargo"></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div class="form-group"><label>${currentLang==='en'?'City':'Ciudad'}</label><input type="text" data-f="ciudad"></div>
        <div class="form-group"><label>${currentLang==='en'?'Hire date':'Ingreso'} *</label><input type="date" data-f="ingreso" value="${new Date().toISOString().slice(0,10)}"></div>
      </div>
    </div>`;
  const footerHtml = `
    <button class="btn-secondary" data-cancel>${currentLang==='en'?'Cancel':'Cancelar'}</button>
    <button class="btn-primary" data-save><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>${currentLang==='en'?'Create record':'Crear expediente'}</button>
  `;
  createWindow({
    id, title: currentLang==='en'?'New employee':'Nuevo empleado', sub: currentLang==='en'?'Create record':'Crear expediente', icon: ICONS.userplus,
    bodyHtml, footerHtml,
    onMount: el => {
      el.querySelector('[data-cancel]').addEventListener('click', () => closeWindow(id));
      el.querySelector('[data-save]').addEventListener('click', async () => {
        const get = n => el.querySelector(`[data-f="${n}"]`).value.trim();
        const nombres = get('nombres'), apellidos = get('apellidos'), cedula = get('cedula');
        const empresa = get('empresa'), cargo = get('cargo'), ingreso = get('ingreso');
        if (!nombres||!apellidos||!cedula||!empresa||!cargo||!ingreso){ showToast('Completa los campos'); return; }

        // Generar código único consultando Supabase
        const newId = await generarCodigoUnico('EMP');
        const newCar = await generarCodigoUnico('CAR');
        const newDoc = await generarCodigoUnico('DOC');

        const newEmp = {
          id: newId,
          nombres, apellidos, cedula, cargo, empresa,
          ciudad: get('ciudad') || '—', estado: 'activo', ingreso,
          telefono: get('telefono') || '—', email: get('email') || '—',
          ubicacion: { bod:null, ana:null, mod:null, niv:null, caj:null, car:newCar, doc:newDoc },
          checklistIngreso: {}, checklistRetiro: {},
          timeline: [{ fecha: ingreso, tipo: 'hito', titulo: currentLang==='en'?'Hired':'Ingreso a la compañía', desc: cargo + ' · ' + empresa, doc: newDoc }]
        };

        const ok = await guardarExpediente(newEmp);
        if (!ok) return;
        EMPLEADOS.push(newEmp);
        rebuildIndex();
        await cacheSet('expedientes', EMPLEADOS);
        closeWindow(id);
        openExpedienteWindow(newEmp);
        renderWidgets();
        showToast('✓ '+newEmp.id);
      });
    }
  });
}

// Genera un código único tipo EMP-000042 consultando el máximo en Supabase
async function generarCodigoUnico(prefijo){
  const { data } = await supabase.from('expedientes').select('data');
  let max = 0;
  (data || []).forEach(row => {
    const d = row.data || {};
    const codigos = [d.id, (d.ubicacion||{}).car, (d.ubicacion||{}).doc];
    codigos.forEach(c => {
      if (c && c.startsWith(prefijo + '-')){
        const n = parseInt(c.slice(prefijo.length + 1), 10);
        if (!isNaN(n) && n > max) max = n;
      }
    });
  });
  return prefijo + '-' + String(max + 1).padStart(6, '0');
}

/* ============================================================
   Búsqueda UI
   ============================================================ */
const searchInput = $('#search-input');
const searchBox = $('#search-box');
const searchClear = $('#search-clear');
const suggestionsEl = $('#suggestions');
let selectedIndex = -1;
let currentResults = [];

function renderSuggestions(q){
  if (!q || !q.trim()){ suggestionsEl.classList.remove('open'); suggestionsEl.innerHTML=''; currentResults=[]; selectedIndex=-1; return; }
  currentResults = searchEmployees(q);
  let html = '';
  if (currentResults.length === 0){
    const dym = didYouMean(q);
    if (dym.length){
      html += '<div class="sugg-dym"><div class="dym-title">' + (currentLang==='en'?'Did you mean':'Quizás quiso decir') + ' <b>' + escapeHtml(dym[0].name) + '</b></div><div>';
      dym.forEach(d => { html += '<span class="dym-item" data-dym="' + escapeHtml(d.name) + '">' + escapeHtml(d.name) + '</span>'; });
      html += '</div></div>';
    } else {
      html += '<div class="sugg-empty">' + (currentLang==='en'?'No results for':'Sin resultados para') + ' "<b>' + escapeHtml(q) + '</b>".</div>';
    }
  } else {
    html += '<div class="sugg-group-title">' + (currentLang==='en'?'Records':'Expedientes') + ' (' + currentResults.length + ')</div>';
    currentResults.slice(0,8).forEach((r,i) => {
      const e = r.emp;
      const initials = (e.nombres[0] + e.apellidos[0]).toUpperCase();
      const bClass = e.estado === 'retirado' ? 'retired' : 'active';
      const bText = e.estado === 'retirado' ? t('retired') : t('active');
      const codes = Object.values(e.ubicacion||{}).filter(Boolean).slice(-3).join(' · ');
      html += `
        <div class="sugg ${i===0?'selected':''}" data-id="${e.id}">
          <div class="photo ${e.estado==='retirado'?'retired':''}">${initials}</div>
          <div class="info">
            <div class="name">${highlight(e.nombres+' '+e.apellidos,q)}</div>
            <div class="meta"><span class="code">${e.cedula}</span><span>${highlight(e.cargo,q)}</span><span>·</span><span>${highlight(e.empresa,q)}</span></div>
            <div class="meta"><span style="font-family:Consolas,monospace;color:var(--blue);font-size:10.5px;">${codes}</span></div>
          </div>
          <span class="badge ${bClass}">${bText}</span>
        </div>`;
    });
    selectedIndex = 0;
  }
  suggestionsEl.innerHTML = html;
  suggestionsEl.classList.add('open');
  suggestionsEl.querySelectorAll('.sugg').forEach(el => {
    el.addEventListener('click', () => {
      const emp = EMPLEADOS.find(e => e.id === el.dataset.id);
      if (emp){ openExpedienteWindow(emp); suggestionsEl.classList.remove('open'); searchInput.value = emp.nombres + ' ' + emp.apellidos; searchBox.classList.add('has-value'); }
    });
  });
  suggestionsEl.querySelectorAll('.dym-item').forEach(el => {
    el.addEventListener('click', () => { searchInput.value = el.dataset.dym; searchBox.classList.add('has-value'); renderSuggestions(el.dataset.dym); });
  });
}
let searchTimeout;
searchInput.addEventListener('input', e => {
  const q = e.target.value;
  searchBox.classList.toggle('has-value', q.length > 0);
  clearTimeout(searchTimeout);
  if (!q.trim()){ suggestionsEl.classList.remove('open'); suggestionsEl.innerHTML = ''; currentResults = []; return; }
  searchTimeout = setTimeout(() => renderSuggestions(q), 30);
});
searchInput.addEventListener('focus', () => { if (searchInput.value.trim()) renderSuggestions(searchInput.value); });
searchInput.addEventListener('keydown', e => {
  const items = suggestionsEl.querySelectorAll('.sugg');
  if (!suggestionsEl.classList.contains('open') || !items.length){
    if (e.key === 'Enter' && currentResults.length){ openExpedienteWindow(currentResults[0].emp); suggestionsEl.classList.remove('open'); }
    return;
  }
  if (e.key === 'ArrowDown'){ e.preventDefault(); selectedIndex = Math.min(selectedIndex+1, items.length-1); updateSelection(items); }
  else if (e.key === 'ArrowUp'){ e.preventDefault(); selectedIndex = Math.max(selectedIndex-1, 0); updateSelection(items); }
  else if (e.key === 'Enter'){ e.preventDefault(); if (selectedIndex >= 0 && currentResults[selectedIndex]){ openExpedienteWindow(currentResults[selectedIndex].emp); suggestionsEl.classList.remove('open'); } }
  else if (e.key === 'Escape'){ suggestionsEl.classList.remove('open'); searchInput.blur(); }
});
function updateSelection(items){
  items.forEach((it,i) => it.classList.toggle('selected', i === selectedIndex));
  if (items[selectedIndex]) items[selectedIndex].scrollIntoView({block:'nearest'});
}
searchClear.addEventListener('click', () => {
  searchInput.value = ''; searchBox.classList.remove('has-value');
  suggestionsEl.classList.remove('open'); searchInput.focus();
});
document.addEventListener('click', e => { if (!e.target.closest('#search-wrap')) suggestionsEl.classList.remove('open'); });

/* ============================================================
   Isla / Ribbon / Atajos
   ============================================================ */
const islandLayer = $('#island-layer');
const handle = $('#handle');
function toggleIsland(){
  islandLayer.classList.toggle('collapsed');
  const collapsed = islandLayer.classList.contains('collapsed');
  handle.querySelector('span').textContent = collapsed ? t('show') : t('hide');
  setTimeout(relayout, 350);
}
function toggleIsland(){
  islandLayer.classList.toggle('collapsed');
  const collapsed = islandLayer.classList.contains('collapsed');
  handle.querySelector('span').textContent = collapsed ? t('show') : t('hide');
  relayout();                    // inmediato
  setTimeout(relayout, 350);     // después de la transición
}
handle.addEventListener('click', toggleIsland);

document.querySelectorAll('#ribbon .btn[data-action]').forEach(btn => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;
    if (action === 'nuevo-empleado'){ openNewEmpWindow(); return; }
    if (action === 'config-novedades'){ openConfigNovedadesWindow(); return; }
    if (action === 'config-checklists'){ openConfigChecklistsWindow(); return; }
    if (action === 'close-all'){ closeAllWindows(); return; }
    if (action === 'buscar-empleado'){ searchInput.focus(); return; }
    showToast('▶ ' + btn.querySelector('.lbl').textContent);
  });
});
$('#menu-config').addEventListener('click', () => {
  document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
  $('#menu-config').classList.add('active');
  openConfigNovedadesWindow();
});
document.querySelectorAll('.menu-item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    item.classList.add('active');
  });
});

/* ============================================================
   Tema / Lang / Settings toggle
   ============================================================ */
const settingsPanel = $('#settings-panel');
function toggleTheme(){
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  localStorage.setItem('docflow-theme', currentTheme);
  applyTheme();
}
$('#theme-toggle').addEventListener('click', toggleTheme);
function toggleLang(){
  currentLang = currentLang === 'es' ? 'en' : 'es';
  localStorage.setItem('docflow-lang', currentLang);
  applyI18n(); renderWidgets();
}
$('#lang-toggle').addEventListener('click', toggleLang);
$('#settings-btn').addEventListener('click', e => {
  e.stopPropagation();
  settingsPanel.classList.toggle('open');
});
document.addEventListener('click', e => {
  if (!e.target.closest('#settings-panel') && !e.target.closest('#settings-btn')){
    settingsPanel.classList.remove('open');
  }
});
document.querySelectorAll('[data-theme-val]').forEach(b => {
  b.addEventListener('click', () => {
    currentTheme = b.dataset.themeVal;
    localStorage.setItem('docflow-theme', currentTheme);
    applyTheme();
  });
});
document.querySelectorAll('[data-lang-val]').forEach(b => {
  b.addEventListener('click', () => {
    currentLang = b.dataset.langVal;
    localStorage.setItem('docflow-lang', currentLang);
    applyI18n(); renderWidgets();
  });
});
$('#add-widget-btn').addEventListener('click', openAddWidgetModal);
$('#reset-widgets-btn').addEventListener('click', () => {
  if (confirm(t('confirmReset'))){
    activeWidgets = [...DEFAULT_WIDGETS];
    saveWidgets(); renderWidgets();
  }
});

/* Atajos teclado */
window.addEventListener('keydown', e => {
  if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); searchInput.focus(); searchInput.select(); return; }
});

/* ============================================================
   LOGIN LÍQUIDO — 3 roles + hold-to-login (dentro del IIFE)
   ============================================================ */
(function bindLiquidLogin(){
  const ROLE_META = {
    archivista: { label:'Archivista', sub:'Acceso completo a expedientes y configuración', color:'239, 68, 68'  },
    personal:   { label:'Personal',   sub:'Consulta tu expediente y registra novedades',  color:'59, 130, 246' },
    empresa:    { label:'Empresa',    sub:'Consulta expedientes de tu organización',       color:'34, 197, 94'  },
  };

  const screen      = document.getElementById('login-screen');
  const roleList    = document.getElementById('role-list');
  const roleLabel   = document.getElementById('role-label');
  const roleSub     = document.getElementById('role-sub');
  const tbRole      = document.getElementById('tb-role');
  const lfRole      = document.getElementById('lf-role');
  const lfRole2     = document.getElementById('lf-role-2');
  const bar         = document.getElementById('login-bar');
  const barFill     = document.getElementById('login-bar-fill');
  const barText     = document.getElementById('login-bar-text');
  const barHint     = document.getElementById('login-bar-hint');
  const msg         = document.getElementById('login-msg');
  const togglePass  = document.getElementById('toggle-pass');
  const passInput   = document.getElementById('login-pass');
  const emailInput  = document.getElementById('login-email');
  const clockEl     = document.getElementById('lf-clock');

  if (!screen || !bar || !roleList) return;

  let currentRole = 'personal';
  let pressStart  = 0;
  let rafId       = null;
  let holding     = false;
  let success     = false;

  const HOLD_MS = 1200;
  const STORAGE_KEY = 'docflow-role';

  const savedRole = localStorage.getItem(STORAGE_KEY);
  if (savedRole && ROLE_META[savedRole]) currentRole = savedRole;

  function applyRole(role){
    currentRole = role;
    localStorage.setItem(STORAGE_KEY, role);
    const meta = ROLE_META[role];
    screen.dataset.role = role;
    screen.style.setProperty('--role-rgb', meta.color);
    roleLabel.textContent = meta.label;
    roleSub.textContent   = meta.sub;
    tbRole.textContent    = role.toUpperCase();
    lfRole.textContent    = role;
    lfRole2.textContent   = role;
    roleList.querySelectorAll('.role-card').forEach(c => {
      c.classList.toggle('active', c.dataset.role === role);
    });
    resetBar();
  }

  roleList.querySelectorAll('.role-card').forEach(card => {
    card.addEventListener('click', () => applyRole(card.dataset.role));
  });

  window.addEventListener('keydown', e => {
    if (screen.style.display === 'none') return;
    if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === '1') applyRole('archivista');
    else if (e.key === '2') applyRole('personal');
    else if (e.key === '3') applyRole('empresa');
  });

  if (togglePass){
    togglePass.addEventListener('click', () => {
      const isPass = passInput.type === 'password';
      passInput.type = isPass ? 'text' : 'password';
      togglePass.innerHTML = isPass
        ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
        : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    });
  }

  function tickClock(){
    if (!clockEl) return;
    const n = new Date();
    clockEl.textContent = String(n.getHours()).padStart(2,'0') + ':' + String(n.getMinutes()).padStart(2,'0');
  }
  tickClock();
  setInterval(tickClock, 15000);

  function resetBar(){
    holding = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    bar.classList.remove('pressing','ready');
    barFill.style.transform = 'scaleX(0)';
    barText.textContent = 'Mantén presionado para entrar';
    barHint.textContent = '// hold-to-login · ' + (HOLD_MS/1000).toFixed(1) + 's';
  }

  function animateFill(){
    if (!holding) return;
    const p = Math.min(1, (performance.now() - pressStart) / HOLD_MS);
    barFill.style.transform = `scaleX(${p})`;
    if (p >= 1){ if (!success) doLogin(); return; }
    barText.textContent = `Mantén… ${Math.round(p*100)}%`;
    bar.classList.add('pressing');
    rafId = requestAnimationFrame(animateFill);
  }

  function startHold(e){
    if (e) e.preventDefault();
    if (success) return;
    const email = emailInput.value.trim();
    const pass  = passInput.value;
    if (!email || !pass){ msg.className = ''; msg.textContent = '// email y contraseña requeridos'; return; }
    msg.textContent = '';
    holding = true;
    pressStart = performance.now();
    bar.classList.add('pressing');
    rafId = requestAnimationFrame(animateFill);
  }

  function stopHold(){
    if (!holding) return;
    holding = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (!success) resetBar();
  }

  bar.addEventListener('pointerdown', startHold);
  bar.addEventListener('pointerup', stopHold);
  bar.addEventListener('pointerleave', stopHold);
  bar.addEventListener('pointercancel', stopHold);
  bar.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && !holding){ e.preventDefault(); startHold(); }
  });
  bar.addEventListener('keyup', e => {
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); stopHold(); }
  });

  async function doLogin(){
    success = true;
    holding = false;
    if (rafId) cancelAnimationFrame(rafId);
    barFill.style.transform = 'scaleX(1)';
    barText.textContent = 'Conectando…';
    msg.className = '';
    msg.textContent = '// autenticando…';

    const email = emailInput.value.trim();
    const pass  = passInput.value;

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
      await supabase.auth.updateUser({ data: { role: currentRole } });

      msg.className = 'ok';
      msg.textContent = `// sesión iniciada · rol: ${currentRole}`;
      barText.textContent = '¡Bienvenido!';
      const lfSession = document.getElementById('lf-session');
      if (lfSession) lfSession.textContent = 'active';

      await iniciarShell();
    } catch (err) {
      success = false;
      holding = false;
      resetBar();
      msg.className = '';
      msg.textContent = '// ' + (err.message || 'Error de autenticación');
    }
  }

  const themeBtn = document.getElementById('login-theme-btn');
  if (themeBtn){
    themeBtn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      const next = cur === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('docflow-theme', next);
      applyTheme();
    });
  }

  applyRole(currentRole);
})();

/* ============================================================
   LOGOUT
   ============================================================ */
(function bindLogout(){
  const btn = document.getElementById('logout-btn');
  if (!btn) return;
  if (btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';

  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    btn.disabled = true;
    btn.style.opacity = '0.5';

    try {
      await Promise.race([
        supabase.auth.signOut(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000)),
      ]);
    } catch (err){ console.warn('[logout] signOut:', err); }

    try {
      await Promise.race([
        cacheClear(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000)),
      ]);
    } catch (err){ console.warn('[logout] cacheClear:', err); }

    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith('sb-') || k.includes('supabase'))
        .forEach(k => localStorage.removeItem(k));
    } catch {}

    location.replace(location.pathname + '?logout=' + Date.now());
  });
})();

/* ============================================================
   Arranque
   ============================================================ */
(async () => {
  applyTheme();
  applyI18n();
  const { data: { session } } = await supabase.auth.getSession();
  if (session) await iniciarShell();
})();

})();