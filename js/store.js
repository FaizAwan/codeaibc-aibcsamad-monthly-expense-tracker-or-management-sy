/* SpendTrack – data layer (localStorage). All data is per-user and browser-only in preview mode. */
window.ST = window.ST || {};
ST.CURRENCIES = {USD:'$',EUR:'\u20AC',GBP:'\u00A3',INR:'\u20B9',PKR:'Rs ',AED:'AED ',NGN:'\u20A6',ZAR:'R'};
ST.PAY = ['Cash','Debit Card','Credit Card','Bank Transfer','Mobile Wallet','Other'];
ST.FREQ = {weekly:7, monthly:30, quarterly:91, yearly:365};

ST.DEFAULT_CATS = [
  {name:'Food',icon:'bi-egg-fried',color:'#f97316',type:'expense'},
  {name:'Shopping',icon:'bi-bag',color:'#ec4899',type:'expense'},
  {name:'Transport',icon:'bi-bus-front',color:'#3b82f6',type:'expense'},
  {name:'Education',icon:'bi-mortarboard',color:'#8b5cf6',type:'expense'},
  {name:'Healthcare',icon:'bi-heart-pulse',color:'#ef4444',type:'expense'},
  {name:'Bills',icon:'bi-receipt',color:'#eab308',type:'expense'},
  {name:'Entertainment',icon:'bi-film',color:'#14b8a6',type:'expense'},
  {name:'Salary',icon:'bi-briefcase',color:'#22c55e',type:'income'},
  {name:'Business',icon:'bi-shop',color:'#06b6d4',type:'income'},
  {name:'Freelance',icon:'bi-laptop',color:'#a855f7',type:'income'},
  {name:'Other Income',icon:'bi-cash-coin',color:'#64748b',type:'income'}
];

ST.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
ST.today = () => new Date().toISOString().slice(0,10);
ST.monthKey = d => (d || ST.today()).slice(0,7);
ST.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* Demo-grade hash for the browser preview only. The Flask backend uses Werkzeug salted hashes. */
ST.hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'h' + h.toString(16); };

ST.users = () => JSON.parse(localStorage.getItem('st_users') || '{}');
ST.saveUsers = u => localStorage.setItem('st_users', JSON.stringify(u));

ST.session = () => localStorage.getItem('st_session');
ST.login = email => localStorage.setItem('st_session', email);
ST.logout = () => localStorage.removeItem('st_session');

ST.current = function(){
  const email = ST.session(); if (!email) return null;
  const u = ST.users()[email]; return u ? u : null;
};

ST.register = function(name, email, pass){
  const users = ST.users();
  if (users[email]) return 'An account with this email already exists.';
  users[email] = { id: ST.uid(), name, email, pass: ST.hash(pass), currency:'USD', notifPrefs:{budget:true,bills:true,savings:true} };
  ST.saveUsers(users);
  localStorage.setItem('st_data_' + users[email].id, JSON.stringify(ST.freshData()));
  ST.login(email);
  return null;
};

ST.authenticate = function(email, pass){
  const u = ST.users()[email];
  if (!u || u.pass !== ST.hash(pass)) return 'Invalid email or password.';
  ST.login(email); return null;
};

ST.freshData = () => ({
  categories: ST.DEFAULT_CATS.map(c => Object.assign({id: ST.uid()}, c)),
  expenses: [], income: [],
  budgets: {},              // { 'YYYY-MM': { overall: n, limits: {catId: n} } }
  goals: [], contribs: [],
  recurring: [], notifications: [],
  settings: { currency:'USD' }
});

ST.db = function(){
  const u = ST.current(); if (!u) return null;
  const key = 'st_data_' + u.id;
  let d = null;
  try { d = JSON.parse(localStorage.getItem(key)); } catch(e){ d = null; }
  if (!d) { d = ST.freshData(); localStorage.setItem(key, JSON.stringify(d)); }
  d.settings = d.settings || {}; d.settings.currency = d.settings.currency || u.currency || 'USD';
  return d;
};
ST.save = () => { const u = ST.current(); if (u) localStorage.setItem('st_data_' + u.id, JSON.stringify(ST._d)); };
/* cached handle: pages read ST.db() once per render */
ST._d = null;
ST.open = function(){ ST._d = ST.db(); return ST._d; };

ST.fmt = function(n, dec){
  const u = ST.current(); const sym = ST.CURRENCIES[(u && u.currency) || 'USD'] || '$';
  const v = Number(n) || 0;
  return sym + v.toLocaleString(undefined, {minimumFractionDigits: dec === 0 ? 0 : 2, maximumFractionDigits: 2});
};
ST.cat = id => (ST._d ? ST._d.categories : []).find(c => c.id === id) || {name:'Uncategorised', icon:'bi-tag', color:'#94a3b8'};
ST.catName = id => ST.cat(id).name;

/* ---- derived sums ---- */
ST.sum = arr => arr.reduce((a, x) => a + (Number(x.amount) || 0), 0);
ST.monthExpenses = mk => ST._d.expenses.filter(e => e.date.slice(0,7) === mk);
ST.monthIncome = mk => ST._d.income.filter(i => i.date.slice(0,7) === mk);
ST.savingsTotal = () => ST.sum(ST._d.contribs);
ST.budgetFor = mk => { const b = ST._d.budgets[mk]; return b || {overall:0, limits:{}}; };

/* ---- notifications engine (rule-based, deduped by id) ---- */
ST.notify = function(id, type, title, msg){
  if (ST._d.notifications.some(n => n.id === id)) return;
  ST._d.notifications.unshift({ id, type, title, msg, date: new Date().toISOString(), read: false });
};
ST.runChecks = function(){
  const u = ST.current(); if (!u) return;
  const prefs = u.notifPrefs || {budget:true,bills:true,savings:true};
  const mk = ST.monthKey(), b = ST.budgetFor(mk);
  if (prefs.budget){
    const spent = ST.sum(ST.monthExpenses(mk));
    if (b.overall > 0){
      const pct = Math.round(spent / b.overall * 100);
      if (pct >= 100) ST.notify('bud-all-100-' + mk, 'budget', 'Monthly budget exceeded', 'You have used ' + pct + '% of your ' + ST.fmt(b.overall) + ' monthly budget.');
      else if (pct >= 80) ST.notify('bud-all-80-' + mk, 'budget', 'Budget warning: 80% used', 'You have spent ' + ST.fmt(spent) + ' of your ' + ST.fmt(b.overall) + ' budget (' + pct + '%).');
    }
    Object.keys(b.limits).forEach(cid => {
      const lim = b.limits[cid]; if (!lim) return;
      const sp = ST.sum(ST.monthExpenses(mk).filter(e => e.catId === cid));
      const pct = Math.round(sp / lim * 100);
      if (pct >= 100) ST.notify('bud-' + cid + '-100-' + mk, 'budget', ST.catName(cid) + ' budget exceeded', 'You have spent ' + ST.fmt(sp) + ' of ' + ST.fmt(lim) + ' this month.');
      else if (pct >= 80) ST.notify('bud-' + cid + '-80-' + mk, 'budget', ST.catName(cid) + ' at ' + pct + '%', 'You are close to the ' + ST.fmt(lim) + ' limit for ' + ST.catName(cid) + '.');
    });
  }
  if (prefs.bills){
    const soon = ST.today(); const now = new Date(soon);
    ST._d.recurring.forEach(r => {
      const due = new Date(r.nextDue); const days = Math.ceil((due - now) / 86400000);
      if (days >= 0 && days <= 7) ST.notify('bill-' + r.id + '-' + r.nextDue, 'bill', 'Bill due ' + (days === 0 ? 'today' : 'in ' + days + ' day' + (days === 1 ? '' : 's')), r.name + ' — ' + ST.fmt(r.amount) + ' due on ' + r.nextDue + '.');
    });
  }
  if (prefs.savings){
    ST._d.goals.forEach(g => {
      const saved = ST.sum(ST._d.contribs.filter(c => c.goalId === g.id));
      const pct = g.target > 0 ? Math.round(saved / g.target * 100) : 0;
      if (pct >= 100) ST.notify('goal-' + g.id + '-100', 'savings', 'Goal reached: ' + g.name, 'You have saved ' + ST.fmt(saved) + ' — goal complete!');
      else if (pct >= 50) ST.notify('goal-' + g.id + '-50', 'savings', 'Halfway there: ' + g.name, 'You have reached ' + pct + '% of your ' + ST.fmt(g.target) + ' goal.');
    });
  }
  ST.save();
};
ST.unreadCount = () => ST._d.notifications.filter(n => !n.read).length;

/* ---- demo data (clearly labelled, removable in Settings) ---- */
ST.loadDemo = function(){
  const d = ST._d, now = new Date();
  const expCats = d.categories.filter(c => c.type === 'expense');
  const incCats = d.categories.filter(c => c.type === 'income');
  const notes = ['Grocery run','Lunch with team','Fuel','Bus card top-up','Online order','Pharmacy','Movie night','Electricity bill','Course fee','Mobile data'];
  for (let m = 3; m >= 0; m--){
    const base = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const mk = base.toISOString().slice(0,7);
    d.budgets[mk] = { overall: 1500, limits: {} };
    expCats.slice(0,5).forEach(c => d.budgets[mk].limits[c.id] = 200 + Math.round(Math.random() * 150));
    for (let i = 0; i < 11; i++){
      const day = 1 + Math.floor(Math.random() * 27);
      const c = expCats[Math.floor(Math.random() * expCats.length)];
      d.expenses.push({ id: ST.uid(), date: mk + '-' + String(day).padStart(2,'0'), catId: c.id,
        amount: Math.round((5 + Math.random() * 120) * 100) / 100,
        method: ST.PAY[Math.floor(Math.random() * ST.PAY.length)], notes: notes[i % notes.length] });
    }
    d.income.push({ id: ST.uid(), date: mk + '-05', catId: incCats[0].id, source: 'Monthly salary', amount: 2600, notes: '' });
    if (m % 2 === 0) d.income.push({ id: ST.uid(), date: mk + '-18', catId: incCats[2].id, source: 'Design project', amount: Math.round(300 + Math.random() * 500), notes: 'Freelance invoice' });
  }
  const g1 = { id: ST.uid(), name:'Emergency fund', target: 5000, deadline: new Date(now.getFullYear(), now.getMonth() + 8, 15).toISOString().slice(0,10) };
  const g2 = { id: ST.uid(), name:'New laptop', target: 1400, deadline: new Date(now.getFullYear(), now.getMonth() + 4, 1).toISOString().slice(0,10) };
  d.goals.push(g1, g2);
  d.contribs.push({ id: ST.uid(), goalId: g1.id, date: ST.today(), amount: 900 }, { id: ST.uid(), goalId: g2.id, date: ST.today(), amount: 350 });
  const billCat = expCats.find(c => c.name === 'Bills');
  const next = dt => { const x = new Date(dt); while (x < now) x.setMonth(x.getMonth() + 1); return x.toISOString().slice(0,10); };
  d.recurring.push(
    { id: ST.uid(), name:'Rent', catId: billCat.id, amount: 850, freq:'monthly', nextDue: next(new Date(now.getFullYear(), now.getMonth(), 1)) },
    { id: ST.uid(), name:'Internet', catId: billCat.id, amount: 45, freq:'monthly', nextDue: next(new Date(now.getFullYear(), now.getMonth(), 12)) },
    { id: ST.uid(), name:'Streaming bundle', catId: expCats.find(c => c.name === 'Entertainment').id, amount: 18, freq:'monthly', nextDue: next(new Date(now.getFullYear(), now.getMonth(), 20)) }
  );
  ST.save();
};
ST.clearDemo = function(){
  const key = 'st_data_' + ST.current().id;
  localStorage.setItem(key, JSON.stringify(ST.freshData()));
  ST.open();
};