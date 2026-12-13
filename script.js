/* FleetPro - frontend-only fleet management. Data lives in JS objects, saved to localStorage. */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '₹' + Math.round(n).toLocaleString('en-IN');
const today = () => new Date().toISOString().slice(0, 10);
const day = n => { const t = new Date(); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };

/* ---------- Data ---------- */
const seed = () => ({
  vehicles: [
    {id:1, make:'Toyota', model:'Hilux', year:2022, plate:'TN-01-AB-1234', vin:'JTEGD17M0F7012345', status:'active', driverId:1, lastMaint:day(-60)},
    {id:2, make:'Volvo', model:'FH16', year:2023, plate:'TN-01-CD-5678', vin:'YV2RG10A0J7123456', status:'maintenance', driverId:null, lastMaint:day(-45)},
    {id:3, make:'Tata', model:'Ace Gold', year:2021, plate:'TN-37-EF-2211', vin:'MAT445001L2N00987', status:'active', driverId:2, lastMaint:day(-90)},
    {id:4, make:'Ashok Leyland', model:'Boss 1920', year:2020, plate:'KA-05-GH-9087', vin:'MB1LAHFC4LRK12045', status:'reserved', driverId:3, lastMaint:day(-120)},
    {id:5, make:'Mahindra', model:'Bolero Pickup', year:2019, plate:'TN-38-JK-4410', vin:'MA1TA2GGXK2B33210', status:'out', driverId:null, lastMaint:day(-200)},
    {id:6, make:'Eicher', model:'Pro 3015', year:2024, plate:'TN-09-LM-7788', vin:'MC2ECGPA0RB005512', status:'active', driverId:null, lastMaint:day(-20)}
  ],
  drivers: [
    {id:1, name:'Rajesh Kumar', license:'DL-2024-001', expiry:day(400), contact:'+91 98765 43210', status:'Active'},
    {id:2, name:'Meena Subramanian', license:'DL-2022-114', expiry:day(18), contact:'+91 98410 22377', status:'Active'},
    {id:3, name:'Arun Prakash', license:'DL-2021-087', expiry:day(220), contact:'+91 90030 11842', status:'Active'},
    {id:4, name:'Farid Khan', license:'DL-2019-231', expiry:day(-12), contact:'+91 99620 55018', status:'On leave'},
    {id:5, name:'Lakshmi Narayan', license:'DL-2023-342', expiry:day(900), contact:'+91 97890 66124', status:'Active'}
  ],
  maintenance: [
    {id:1, vid:2, date:day(-3), type:'Engine overhaul', cost:48000, desc:'Oil leak and turbo check', status:'In progress'},
    {id:2, vid:1, date:day(5), type:'Oil change', cost:6500, desc:'Routine 10,000 km service', status:'Scheduled'},
    {id:3, vid:3, date:day(-6), type:'Brake pads', cost:9200, desc:'Front brake replacement', status:'Scheduled'},
    {id:4, vid:6, date:day(-20), type:'First service', cost:4200, desc:'Free service', status:'Completed'}
  ],
  fuel: [
    {id:1, vid:1, date:day(-30), type:'Diesel', qty:45, cost:4230, odo:21000},
    {id:2, vid:1, date:day(-15), type:'Diesel', qty:42, cost:3990, odo:21480},
    {id:3, vid:1, date:day(-3), type:'Diesel', qty:40, cost:3800, odo:21930},
    {id:4, vid:3, date:day(-25), type:'Diesel', qty:25, cost:2375, odo:55200},
    {id:5, vid:3, date:day(-8), type:'Diesel', qty:27, cost:2565, odo:55650},
    {id:6, vid:4, date:day(-20), type:'Diesel', qty:110, cost:10450, odo:88000},
    {id:7, vid:4, date:day(-6), type:'Diesel', qty:105, cost:9975, odo:88820},
    {id:8, vid:6, date:day(-10), type:'Diesel', qty:70, cost:6650, odo:9100},
    {id:9, vid:6, date:day(-2), type:'Diesel', qty:72, cost:6840, odo:9760}
  ],
  log: [
    {id:1, vid:1, did:1, date:day(-60), action:'Assigned'},
    {id:2, vid:3, did:2, date:day(-45), action:'Assigned'},
    {id:3, vid:4, did:3, date:day(-30), action:'Assigned'}
  ]
});
let S = JSON.parse(localStorage.getItem('fp_data') || 'null') || seed();
const save = () => localStorage.setItem('fp_data', JSON.stringify(S));
const nid = a => a.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const veh = id => S.vehicles.find(v => v.id == id);
const drv = id => S.drivers.find(d => d.id == id);
const vName = id => { const v = veh(id); return v ? `${v.make} ${v.model} (${v.plate})` : 'Deleted vehicle'; };
const dName = id => drv(id) ? drv(id).name : '-';
const vOf = did => S.vehicles.find(v => v.driverId == did);
const VS = {active:'Active', maintenance:'Maintenance', out:'Out of Service', reserved:'Reserved'};
const badge = (cls, label) => `<span class="badge s-${cls}">${esc(label)}</span>`;
const vBadge = s => badge(s, VS[s]);
const licState = d => d.expiry < today() ? ['bad', 'Expired'] : d.expiry <= day(30) ? ['warn', 'Expiring soon'] : ['ok', 'Valid'];
const mState = m => m.status === 'Completed' ? ['ok', 'Completed'] : m.status === 'In progress' ? ['info', 'In progress'] : m.date < today() ? ['bad', 'Overdue'] : ['neutral', 'Scheduled'];
const addLog = (vid, did, action) => S.log.unshift({id: nid(S.log), vid, did, date: today(), action});
/* km per litre from odometer readings: distance between first and last fill / litres used after the first fill */
function eff(vid) {
  const f = S.fuel.filter(x => x.vid == vid).sort((a, b) => a.odo - b.odo);
  if (f.length < 2) return null;
  const L = f.reduce((n, x) => n + x.qty, 0) - f[0].qty;
  return L > 0 ? (f[f.length - 1].odo - f[0].odo) / L : null;
}
const fuelCost = vid => S.fuel.filter(f => f.vid == vid).reduce((n, f) => n + f.cost, 0);
const maintCost = vid => S.maintenance.filter(m => m.vid == vid && m.status === 'Completed').reduce((n, m) => n + m.cost, 0);

/* ---------- UI helpers ---------- */
let q = '';
const match = (...t) => !q || t.join(' ').toLowerCase().includes(q);
const tbl = (heads, rows) => `<div class="tw"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
  rows.length ? rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${heads.length}" class="empty">Nothing here yet.</td></tr>`}</tbody></table></div>`;
const btn = (a, id, label, cls = '') => `<button class="btn ghost sm ${cls}" data-a="${a}" data-id="${id}">${label}</button>`;
const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); };
const closeModal = () => $('#modal').hidden = true;
function form(title, fields, vals, ok) {
  const m = $('#modal');
  m.innerHTML = `<form class="card box"><h3>${title}</h3>${fields.map(f => `<label>${f.l}${
    f.t === 'select'
      ? `<select name="${f.k}">${f.o.map(o => `<option value="${esc(o[0])}" ${String(vals[f.k] ?? '') === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`
      : `<input name="${f.k}" type="${f.t || 'text'}" value="${esc(vals[f.k] ?? '')}" ${f.t === 'number' ? 'min="0" step="any"' : ''} required>`}</label>`).join('')
  }<div class="row"><button type="button" class="btn ghost" data-a="close">Cancel</button><button class="btn">Save</button></div></form>`;
  m.hidden = false;
  m.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const err = ok(Object.fromEntries(new FormData(e.target)));
    if (err) return toast(err);
    save(); closeModal(); render();
  };
  m.querySelector('input,select').focus();
}
const vOpts = list => (list || S.vehicles).map(v => [v.id, vName(v.id)]);
function csv(name, head, rows) {
  const t = [head, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], {type: 'text/csv'})); a.download = name + '.csv'; a.click();
}
const bars = (obj, fmt) => { const top = Math.max(1, ...Object.values(obj));
  return Object.entries(obj).map(([k, v]) => `<div class="cat"><span>${esc(k)}</span><div class="meter"><i style="width:${v / top * 100}%"></i></div><span>${fmt(v)}</span></div>`).join(''); };

/* ---------- Pages ---------- */
const PAGES = {
  dashboard() {
    const cnt = s => S.vehicles.filter(v => v.status === s).length;
    const month = today().slice(0, 7);
    const spend = S.fuel.filter(f => f.date.startsWith(month)).reduce((n, f) => n + f.cost, 0);
    const st = (v, l) => `<div class="card stat"><b>${v}</b><span>${l}</span></div>`;
    const due = S.maintenance.filter(m => m.status === 'Scheduled' && m.date <= day(7)).sort((a, b) => a.date.localeCompare(b.date));
    const lic = S.drivers.filter(d => licState(d)[0] !== 'ok');
    const alerts = [...due.map(m => `<div class="alert"><span>${esc(m.type)}: ${esc(vName(m.vid))}</span>${badge(...mState(m))}<span>${m.date}</span></div>`),
      ...lic.map(d => `<div class="alert"><span>Licence ${esc(d.license)}: ${esc(d.name)}</span>${badge(...licState(d))}<span>${d.expiry}</span></div>`)];
    const litres = {}; S.fuel.forEach(f => { const n = veh(f.vid) ? veh(f.vid).plate : '?'; litres[n] = (litres[n] || 0) + f.qty; });
    return `<div class="stats">${st(S.vehicles.length, 'Vehicles')}${st(cnt('active'), 'Active')}${st(cnt('maintenance'), 'In maintenance')}${st(cnt('out'), 'Out of service')}${st(S.drivers.length, 'Drivers')}${st(money(spend), 'Fuel spend this month')}</div>
      <div class="grid2"><div class="card"><h3>Fleet status</h3>${bars({Active: cnt('active'), Maintenance: cnt('maintenance'), 'Out of service': cnt('out'), Reserved: cnt('reserved')}, v => v)}</div>
      <div class="card"><h3>Needs attention</h3>${alerts.join('') || '<p class="hint">No upcoming maintenance or licence issues.</p>'}</div></div>
      <div class="grid2"><div class="card"><h3>Fuel consumed (litres)</h3>${bars(litres, v => v + ' L')}</div>
      <div class="card"><h3>Recent fuel entries</h3>${tbl(['Date', 'Vehicle', 'Litres', 'Cost'], [...S.fuel].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(f => [f.date, esc(veh(f.vid)?.plate || '?'), f.qty, money(f.cost)]))}</div></div>`;
  },
  vehicles() {
    const rows = S.vehicles.filter(v => match(v.make, v.model, v.plate, v.vin, VS[v.status])).map(v => [esc(v.make), esc(v.model), v.year, esc(v.plate), esc(v.vin), vBadge(v.status), esc(dName(v.driverId)), v.lastMaint,
      `<div class="acts">${btn('editV', v.id, 'Edit')}${btn('delV', v.id, 'Delete', 'del')}</div>`]);
    return `<div class="bar"><span>${rows.length} vehicles</span><button class="btn" data-a="addV">Add vehicle</button></div><div class="card">${tbl(['Make', 'Model', 'Year', 'Plate', 'VIN', 'Status', 'Driver', 'Last service', ''], rows)}</div>`;
  },
  drivers() {
    const rows = S.drivers.filter(d => match(d.name, d.license, d.contact, d.status)).map(d => [esc(d.name), esc(d.license), d.expiry + ' ' + badge(...licState(d)), esc(d.contact), badge(d.status === 'Active' ? 'ok' : 'neutral', d.status),
      esc(vOf(d.id) ? vName(vOf(d.id).id) : 'None'), `<div class="acts">${btn('editD', d.id, 'Edit')}${btn('delD', d.id, 'Delete', 'del')}</div>`]);
    return `<div class="bar"><span>${rows.length} drivers</span><button class="btn" data-a="addD">Add driver</button></div><div class="card">${tbl(['Name', 'Licence', 'Expiry', 'Contact', 'Status', 'Assigned vehicle', ''], rows)}</div>`;
  },
  assignments() {
    const rows = S.vehicles.filter(v => match(vName(v.id), dName(v.driverId))).map(v => [esc(vName(v.id)), vBadge(v.status), esc(dName(v.driverId)),
      v.driverId ? btn('unassign', v.id, 'Unassign', 'del') : btn('assign', v.id, 'Assign driver')]);
    return `<div class="card"><h3>Vehicle usage</h3>${tbl(['Vehicle', 'Status', 'Driver', ''], rows)}</div><br>
      <div class="card"><h3>Assignment history</h3>${tbl(['Date', 'Vehicle', 'Driver', 'Action'], S.log.slice(0, 20).map(l => [l.date, esc(vName(l.vid)), esc(dName(l.did)), l.action]))}</div>`;
  },
  maintenance() {
    const act = m => `<div class="acts">${m.status === 'Scheduled' ? btn('mStart', m.id, 'Start service') : btn('mDone', m.id, 'Mark complete')}${btn('cancelM', m.id, 'Cancel', 'del')}</div>`;
    const row = (m, a) => [esc(vName(m.vid)), esc(m.type), m.date, money(m.cost), esc(m.desc), badge(...mState(m)), a ? act(m) : ''];
    const f = m => match(vName(m.vid), m.type, m.desc);
    return `<div class="bar"><span>Service work and history</span><button class="btn" data-a="addM">Schedule service</button></div>
      <div class="card"><h3>Open work</h3>${tbl(['Vehicle', 'Type', 'Date', 'Cost', 'Notes', 'Status', ''], S.maintenance.filter(m => m.status !== 'Completed' && f(m)).map(m => row(m, true)))}</div><br>
      <div class="card"><h3>Service history</h3>${tbl(['Vehicle', 'Type', 'Date', 'Cost', 'Notes', 'Status', ''], S.maintenance.filter(m => m.status === 'Completed' && f(m)).map(m => row(m, false)))}</div>`;
  },
  fuel() {
    const rows = [...S.fuel].sort((a, b) => b.date.localeCompare(a.date)).filter(f => match(vName(f.vid), f.type)).map(f => [f.date, esc(vName(f.vid)), f.type, f.qty, money(f.cost), money(f.cost / f.qty) + '/L', f.odo.toLocaleString('en-IN') + ' km', btn('delF', f.id, 'Delete', 'del')]);
    return `<div class="bar"><span>Mileage is calculated from odometer readings.</span><button class="btn" data-a="addF">Log fuel</button></div><div class="card">${tbl(['Date', 'Vehicle', 'Fuel', 'Litres', 'Cost', 'Rate', 'Odometer', ''], rows)}</div>`;
  },
  reports() {
    const rows = S.vehicles.map(v => { const e = eff(v.id); return [esc(vName(v.id)), money(fuelCost(v.id)), money(maintCost(v.id)), money(fuelCost(v.id) + maintCost(v.id)), e ? e.toFixed(1) + ' km/L' : 'Not enough data']; });
    const total = S.vehicles.reduce((n, v) => n + fuelCost(v.id) + maintCost(v.id), 0);
    return `<div class="bar"><span>Total running cost: <b>${money(total)}</b></span><div class="acts"><button class="btn ghost" data-a="csvCost">Export cost CSV</button><button class="btn ghost" data-a="csvFuel">Export fuel CSV</button></div></div>
      <div class="card"><h3>Cost analysis</h3>${tbl(['Vehicle', 'Fuel', 'Maintenance', 'Total', 'Mileage'], rows)}</div><br>
      <div class="card"><h3>Driver overview</h3>${tbl(['Driver', 'Status', 'Licence', 'Vehicle', 'Vehicle mileage'], S.drivers.map(d => { const v = vOf(d.id), e = v && eff(v.id);
        return [esc(d.name), d.status, badge(...licState(d)), esc(v ? vName(v.id) : 'None'), e ? e.toFixed(1) + ' km/L' : '-']; }))}</div>`;
  }
};
const TITLES = {dashboard:'Dashboard', vehicles:'Vehicle management', drivers:'Driver management', assignments:'Vehicle assignment', maintenance:'Maintenance schedule', fuel:'Fuel management', reports:'Reports and analytics'};
let page = 'dashboard';
function render() {
  page = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  $('#title').textContent = TITLES[page];
  $('#view').innerHTML = PAGES[page]();
  document.querySelectorAll('.sidebar a').forEach(a => a.classList.toggle('on', a.dataset.p === page));
  $('#sidebar').classList.remove('open');
}

/* ---------- Actions ---------- */
const statusOpts = Object.entries(VS);
function vehForm(v) {
  form(v ? 'Edit vehicle' : 'Add vehicle', [{k:'make',l:'Make'},{k:'model',l:'Model'},{k:'year',l:'Year',t:'number'},{k:'plate',l:'Plate number'},{k:'vin',l:'VIN'},{k:'status',l:'Status',t:'select',o:statusOpts}], v || {status:'active', year:new Date().getFullYear()}, d => {
    if (S.vehicles.some(x => x.plate === d.plate && x !== v)) return 'That plate number is already registered.';
    if (S.vehicles.some(x => x.vin === d.vin && x !== v)) return 'That VIN is already registered.';
    const n = {make:d.make, model:d.model, year:+d.year, plate:d.plate, vin:d.vin, status:d.status};
    if (v) { if (n.status !== 'active' && n.status !== 'reserved' && v.driverId) { addLog(v.id, v.driverId, 'Unassigned'); v.driverId = null; } Object.assign(v, n); }
    else S.vehicles.push({id: nid(S.vehicles), ...n, driverId: null, lastMaint: '-'}); });
}
function drvForm(dr) {
  form(dr ? 'Edit driver' : 'Add driver', [{k:'name',l:'Full name'},{k:'license',l:'Licence number'},{k:'expiry',l:'Licence expiry',t:'date'},{k:'contact',l:'Contact number'},{k:'status',l:'Status',t:'select',o:[['Active','Active'],['On leave','On leave'],['Inactive','Inactive']]}], dr || {status:'Active'}, d => {
    if (S.drivers.some(x => x.license === d.license && x !== dr)) return 'That licence number is already registered.';
    const n = {name:d.name, license:d.license, expiry:d.expiry, contact:d.contact, status:d.status};
    if (dr) Object.assign(dr, n); else S.drivers.push({id: nid(S.drivers), ...n}); });
}
const A = {
  close: closeModal,
  addV: () => vehForm(), editV: id => vehForm(veh(id)),
  delV: id => { if (confirm('Delete this vehicle and its maintenance and fuel records?')) {
    S.vehicles = S.vehicles.filter(v => v.id !== id); S.maintenance = S.maintenance.filter(m => m.vid !== id); S.fuel = S.fuel.filter(f => f.vid !== id); save(); render(); } },
  addD: () => drvForm(), editD: id => drvForm(drv(id)),
  delD: id => { if (confirm('Delete this driver?')) { S.vehicles.forEach(v => { if (v.driverId === id) v.driverId = null; }); S.drivers = S.drivers.filter(d => d.id !== id); save(); render(); } },
  assign: id => {
    const free = S.drivers.filter(d => d.status === 'Active' && !vOf(d.id));
    const v = veh(id);
    if (!['active', 'reserved'].includes(v.status)) return toast(`This vehicle is ${VS[v.status].toLowerCase()}. Make it Active first.`);
    if (!free.length) return toast('No free drivers. Unassign one or add a driver.');
    form('Assign driver', [{k:'did',l:'Driver',t:'select',o:free.map(d => [d.id, d.name])}], {}, d => { v.driverId = +d.did; addLog(v.id, +d.did, 'Assigned'); }); },
  unassign: id => { const v = veh(id); addLog(id, v.driverId, 'Unassigned'); v.driverId = null; save(); render(); },
  addM: () => form('Schedule service', [{k:'vid',l:'Vehicle',t:'select',o:vOpts()},{k:'type',l:'Service type'},{k:'date',l:'Date',t:'date'},{k:'cost',l:'Estimated cost (₹)',t:'number'},{k:'desc',l:'Notes'}], {date: today()}, d => {
    S.maintenance.push({id: nid(S.maintenance), vid: +d.vid, date: d.date, type: d.type, cost: +d.cost, desc: d.desc, status: 'Scheduled'}); }),
  mStart: id => { const m = S.maintenance.find(x => x.id === id), v = veh(m.vid); m.status = 'In progress';
    if (v) { if (v.driverId) { addLog(v.id, v.driverId, 'Unassigned'); v.driverId = null; } v.status = 'maintenance'; } save(); render(); toast('Vehicle moved to Maintenance.'); },
  mDone: id => { const m = S.maintenance.find(x => x.id === id), v = veh(m.vid); m.status = 'Completed';
    if (v) { v.status = 'active'; v.lastMaint = today(); } save(); render(); toast('Service completed. Vehicle is Active again.'); },
  cancelM: id => { if (confirm('Cancel this service?')) { S.maintenance = S.maintenance.filter(m => m.id !== id); save(); render(); } },
  addF: () => form('Log fuel', [{k:'vid',l:'Vehicle',t:'select',o:vOpts()},{k:'date',l:'Date',t:'date'},{k:'type',l:'Fuel type',t:'select',o:[['Diesel','Diesel'],['Petrol','Petrol'],['CNG','CNG']]},{k:'qty',l:'Quantity (litres)',t:'number'},{k:'cost',l:'Total cost (₹)',t:'number'},{k:'odo',l:'Odometer (km)',t:'number'}], {date: today()}, d => {
    if (+d.qty <= 0) return 'Quantity must be more than 0.';
    const last = Math.max(0, ...S.fuel.filter(f => f.vid == d.vid && f.date <= d.date).map(f => f.odo));
    if (+d.odo < last) return `Odometer must be at least ${last} km (the last reading).`;
    S.fuel.push({id: nid(S.fuel), vid: +d.vid, date: d.date, type: d.type, qty: +d.qty, cost: +d.cost, odo: +d.odo}); }),
  delF: id => { S.fuel = S.fuel.filter(f => f.id !== id); save(); render(); },
  csvCost: () => csv('fleet-costs', ['Vehicle','Fuel','Maintenance','Total','km/L'], S.vehicles.map(v => [vName(v.id), fuelCost(v.id), maintCost(v.id), fuelCost(v.id) + maintCost(v.id), eff(v.id)?.toFixed(1) ?? ''])),
  csvFuel: () => csv('fuel-log', ['Date','Vehicle','Fuel','Litres','Cost','Odometer'], S.fuel.map(f => [f.date, vName(f.vid), f.type, f.qty, f.cost, f.odo]))
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset.id ? +b.dataset.id : undefined);
  if (e.target.id === 'modal') closeModal();
});

/* ---------- Auth (simulated, stored in this browser only) ---------- */
const users = () => JSON.parse(localStorage.getItem('fp_users') || '[{"name":"Demo Admin","email":"admin@fleetpro.com","pw":"admin123"}]');
let mode = 'login';
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  mode = b.dataset.mode;
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  $('#nameRow').hidden = mode === 'login'; $('#authBtn').textContent = mode === 'login' ? 'Log in' : 'Create account'; $('#authErr').textContent = '';
});
$('#authForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target)), list = users(), email = d.email.trim().toLowerCase();
  if (mode === 'register') {
    if (list.some(u => u.email === email)) return $('#authErr').textContent = 'An account with this email already exists. Log in instead.';
    list.push({name: d.name || email, email, pw: d.pw}); localStorage.setItem('fp_users', JSON.stringify(list));
  } else if (!list.some(x => x.email === email && x.pw === d.pw)) return $('#authErr').textContent = 'Email or password is incorrect.';
  localStorage.setItem('fp_session', email); start();
};
$('#logout').onclick = () => { localStorage.removeItem('fp_session'); start(); };
function start() {
  const u = users().find(x => x.email === localStorage.getItem('fp_session'));
  $('#auth').hidden = !!u; $('#app').hidden = !u;
  if (u) { $('#who').textContent = u.name; render(); }
}

/* ---------- Chrome ---------- */
$('#menu').onclick = () => $('#sidebar').classList.toggle('open');
$('#search').oninput = e => { q = e.target.value.trim().toLowerCase(); $('#view').innerHTML = PAGES[page](); };
$('#theme').onclick = () => { const d = document.documentElement.dataset.theme === 'dark' ? '' : 'dark'; document.documentElement.dataset.theme = d; localStorage.setItem('fp_theme', d); };
document.documentElement.dataset.theme = localStorage.getItem('fp_theme') || '';
window.addEventListener('hashchange', () => { q = ''; $('#search').value = ''; render(); });
start();
