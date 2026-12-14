/* SpendTrack – router, app shell and shared UI helpers. */
window.ST = window.ST || {};

ST.NAV = [
  { sec:'Overview' },
  { hash:'dashboard', icon:'bi-speedometer2', label:'Dashboard' },
  { hash:'transactions', icon:'bi-arrow-left-right', label:'Transactions' },
  { sec:'Tracking' },
  { hash:'expenses', icon:'bi-credit-card-2-front', label:'Expenses' },
  { hash:'income', icon:'bi-cash-coin', label:'Income' },
  { hash:'categories', icon:'bi-tags', label:'Categories' },
  { sec:'Planning' },
  { hash:'budgets', icon:'bi-sliders', label:'Budgets' },
  { hash:'savings', icon:'bi-piggy-bank', label:'Savings Goals' },
  { hash:'recurring', icon:'bi-calendar-repeat', label:'Recurring Bills' },
  { sec:'Insights' },
  { hash:'reports', icon:'bi-graph-up', label:'Reports' },
  { hash:'insights', icon:'bi-lightbulb', label:'Insights' },
  { hash:'calendar', icon:'bi-calendar3', label:'Calendar' },
  { sec:'Account' },
  { hash:'notifications', icon:'bi-bell', label:'Notifications' },
  { hash:'settings', icon:'bi-gear', label:'Settings' }
];

/* ---------- toasts ---------- */
ST.toast = function(msg, type){
  const c = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast align-items-center border-0 show mb-2';
  el.style.background = 'var(--st-surface)';
  el.style.color = 'var(--st-text)';
  el.style.boxShadow = 'var(--st-shadow-hover)';
  const icon = type === 'success' ? 'bi-check-circle-fill text-success'
    : type === 'danger' ? 'bi-exclamation-circle-fill text-danger'
    : 'bi-info-circle-fill text-primary';
  el.innerHTML = '<div class="d-flex"><div class="toast-body fw-semibold">'
    + '<i class="bi ' + icon + ' me-2"></i>' + ST.esc(msg) + '</div>'
    + '<button class="btn-close me-2 m-auto" aria-label="Close"></button></div>';
  el.querySelector('.btn-close').addEventListener('click', () => el.remove());
  c.appendChild(el);
  setTimeout(() => el.remove(), 4000);
};

/* ---------- modal stack ---------- */
ST._mstack = [];
ST._openModal = function(inner){
  const wrap = document.createElement('div');
  wrap.className = 'modal fade show';
  wrap.style.display = 'block';
  wrap.innerHTML = '<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">'
    + '<div class="modal-content">' + inner + '</div></div>';
  document.body.appendChild(wrap);
  const bd = document.createElement('div');
  bd.className = 'modal-backdrop show';
  bd.dataset.stBackdrop = '1';
  document.body.appendChild(bd);
  document.body.classList.add('modal-open');
  wrap.addEventListener('click', e => { if (e.target === wrap) ST.closeModal(wrap); });
  ST._mstack.push(wrap);
  return wrap;
};
ST.closeModal = function(m){
  m = m || ST._mstack[ST._mstack.length - 1];
  if (!m) return;
  ST._mstack = ST._mstack.filter(x => x !== m);
  m.remove();
  if (!ST._mstack.length){
    document.querySelectorAll('[data-st-backdrop]').forEach(b => b.remove());
    document.body.classList.remove('modal-open');
  }
};
ST.formModal = function(title, bodyHTML, onSubmit){
  const m = ST._openModal(
    '<form id="stForm" novalidate>'
    + '<div class="modal-header"><h2 class="modal-title h5">' + title + '</h2>'
    + '<button type="button" class="btn-close" data-close aria-label="Close"></button></div>'
    + '<div class="modal-body">' + bodyHTML + '</div>'
    + '<div class="modal-footer"><button type="button" class="btn btn-outline-secondary" data-close>Cancel</button>'
    + '<button type="submit" class="btn btn-primary">Save</button></div></form>');
  m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => ST.closeModal(m)));
  m.querySelector('#stForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    f.classList.add('was-validated');
    if (!f.checkValidity()) return;
    if (onSubmit.call(m) !== false) ST.closeModal(m);
  });
  const first = m.querySelector('input,select,textarea');
  if (first) setTimeout(() => first.focus(), 60);
  return m;
};
ST.confirm = function(msg, onYes){
  const m = ST._openModal(
    '<div class="modal-header"><h2 class="modal-title h5">Please confirm</h2>'
    + '<button type="button" class="btn-close" data-close aria-label="Close"></button></div>'
    + '<div class="modal-body">' + msg + '</div>'
    + '<div class="modal-footer"><button class="btn btn-outline-secondary" data-close>Cancel</button>'
    + '<button class="btn btn-danger" id="stYes">Delete</button></div>');
  m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => ST.closeModal(m)));
  m.querySelector('#stYes').addEventListener('click', () => { ST.closeModal(m); onYes(); });
};
ST.infoModal = function(title, html){
  const m = ST._openModal(
    '<div class="modal-header"><h2 class="modal-title h5">' + title + '</h2>'
    + '<button type="button" class="btn-close" data-close aria-label="Close"></button></div>'
    + '<div class="modal-body">' + html + '</div>'
    + '<div class="modal-footer"><button class="btn btn-primary" data-close>Close</button></div>');
  m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => ST.closeModal(m)));
};

/* ---------- theme ---------- */
ST.applyTheme = function(t){
  document.documentElement.dataset.bsTheme = t;
  localStorage.setItem('st_theme', t);
  const i = document.querySelector('#themeBtn i');
  if (i) i.className = t === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars';
};

/* ---------- drawer / collapse ---------- */
function openDrawer(){
  document.getElementById('appShell').classList.add('sidebar-open');
  document.getElementById('sidebarOverlay').hidden = false;
}
function closeDrawer(){
  document.getElementById('appShell').classList.remove('sidebar-open');
  document.getElementById('sidebarOverlay').hidden = true;
}

/* ---------- router ---------- */
ST.route = function(){
  let h = (location.hash || '#/').replace(/^#\//, '') || 'landing';
  const u = ST.current();
  const pub = ['landing', 'login', 'register'];
  if (!u && !pub.includes(h)){ location.hash = '#/landing'; return; }
  if (u && pub.includes(h)){ location.hash = '#/dashboard'; return; }
  if (!ST.pages[h]) h = u ? 'dashboard' : 'landing';
  ST._page = h;

  /* sidebar nav */
  document.getElementById('sideNav').innerHTML = ST.NAV.map(n => n.sec
    ? '<div class="nav-section">' + n.sec + '</div>'
    : '<a href="#/' + n.hash + '" class="' + (h === n.hash ? 'active' : '') + '" '
      + (h === n.hash ? 'aria-current="page"' : '') + '>'
      + '<i class="bi ' + n.icon + '"></i><span>' + n.label + '</span></a>').join('');

  const foot = document.getElementById('sideFoot');
  foot.innerHTML = u
    ? '<div class="d-flex align-items-center gap-2"><span class="avatar" style="width:30px;height:30px;font-size:.75rem">'
      + ST.esc((u.name || 'U')[0]) + '</span><span class="min-vw-0 text-truncate">' + ST.esc(u.name) + '</span></div>'
    : 'Preview build';

  /* user menu */
  const um = document.getElementById('userMenu');
  if (u){
    um.innerHTML = '<button class="btn btn-icon" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-label="User menu" aria-expanded="false">'
      + '<span class="avatar">' + ST.esc((u.name || 'U')[0]) + '</span></button>'
      + '<ul class="dropdown-menu dropdown-menu-end"><li><h6 class="dropdown-header">' + ST.esc(u.email) + '</h6></li>'
      + '<li><a class="dropdown-item" href="#/settings"><i class="bi bi-gear me-2"></i>Settings</a></li>'
      + '<li><hr class="dropdown-divider"></li>'
      + '<li><button class="dropdown-item" id="logoutBtn"><i class="bi bi-box-arrow-right me-2"></i>Log out</button></li></ul>';
    um.querySelector('#logoutBtn').addEventListener('click', () => {
      ST.logout(); ST._d = null; ST._checkedSession = false;
      location.hash = '#/landing'; ST.route();
    });
  } else {
    um.innerHTML = '<a class="btn btn-primary btn-sm" href="#/login">Log in</a>';
  }

  /* notification bell */
  const bw = document.getElementById('bellWrap');
  const n = (u && ST._d) ? ST.unreadCount() : 0;
  if (u && ST._d){
    const list = ST._d.notifications.slice(0, 6);
    bw.innerHTML = '<button class="btn btn-icon position-relative" data-bs-toggle="dropdown" aria-label="Notifications" aria-expanded="false">'
      + '<i class="bi bi-bell"></i><span class="badge rounded-pill notif-badge ' + (n ? '' : 'd-none') + '">' + (n > 9 ? '9+' : n) + '</span></button>'
      + '<div class="dropdown-menu dropdown-menu-end p-0" style="min-width:320px;max-width:92vw">'
      + '<div class="p-2 d-flex justify-content-between align-items-center border-bottom"><strong class="small">Notifications</strong>'
      + '<a class="small" href="#/notifications">View all</a></div>'
      + (list.length ? list.map(nt =>
          '<button class="dropdown-item small py-2 ' + (nt.read ? '' : 'fw-semibold') + '" data-nt="' + nt.id + '">'
          + '<span class="d-block text-truncate">' + ST.esc(nt.title) + '</span>'
          + '<span class="d-block text-muted-2" style="white-space:normal">' + ST.esc(nt.msg) + '</span></button>').join('')
        : '<div class="p-3 small text-muted-2">No notifications yet.</div>')
      + '</div>';
    bw.querySelectorAll('[data-nt]').forEach(b => b.addEventListener('click', () => {
      const nt = ST._d.notifications.find(x => x.id === b.dataset.nt);
      if (nt){ nt.read = true; ST.save(); }
      location.hash = '#/notifications';
      ST.route();
    }));
  } else {
    bw.innerHTML = '';
  }

  /* render page */
  ST.dropAllCharts();
  const view = document.getElementById('view');
  view.innerHTML = '';
  ST.pages[h](view);
  const meta = ST.NAV.find(x => x.hash === h);
  document.title = meta ? meta.label + ' \u00B7 SpendTrack' : 'SpendTrack \u2013 Smart Monthly Expense Tracker';
  closeDrawer();
  window.scrollTo(0, 0);
};
ST.render = () => ST.route();

/* ---------- init ---------- */
ST.init = function(){
  ST.applyTheme(localStorage.getItem('st_theme') || 'light');
  document.getElementById('themeBtn').addEventListener('click', () =>
    ST.applyTheme(document.documentElement.dataset.bsTheme === 'dark' ? 'light' : 'dark'));

  const shell = document.getElementById('appShell');
  if (localStorage.getItem('st_collapsed') === '1') shell.classList.add('collapsed');
  document.getElementById('collapseBtn').addEventListener('click', () => {
    shell.classList.toggle('collapsed');
    localStorage.setItem('st_collapsed', shell.classList.contains('collapsed') ? '1' : '0');
  });
  document.getElementById('sidebarOpen').addEventListener('click', openDrawer);
  document.getElementById('sidebarClose').addEventListener('click', closeDrawer);
  document.getElementById('sidebarOverlay').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

  document.getElementById('topSearchForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!ST.current()) return;
    ST._txF = { q: document.getElementById('topSearch').value.trim() };
    if (ST._page === 'transactions') ST.render();
    else location.hash = '#/transactions';
  });

  window.addEventListener('hashchange', ST.route);
  const u = ST.current();
  if (u){ ST.open(); if (!ST._checkedSession){ ST._checkedSession = true; ST.runChecks(); } }
  ST.route();
};
document.addEventListener('DOMContentLoaded', ST.init);