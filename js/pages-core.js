/* Dashboard, Expenses, Income, Transactions */
ST.pages = ST.pages || {};

/* ---------- DASHBOARD ---------- */
ST.pages.dashboard = function(root){
  const d = ST._d, mk = ST.monthKey();
  const exp = ST.monthExpenses(mk), inc = ST.monthIncome(mk);
  const tExp = ST.sum(exp), tInc = ST.sum(inc), bal = tInc - tExp, sav = ST.savingsTotal();
  const b = ST.budgetFor(mk), spentPct = b.overall ? Math.min(100, Math.round(tExp / b.overall * 100)) : 0;
  const recent = d.expenses.slice().sort((a,z) => z.date.localeCompare(a.date)).slice(0,6);

  root.innerHTML = `
  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
    <div><h1 class="page-title mb-0">Dashboard</h1>
      <p class="text-muted-2 small mb-0">${new Date().toLocaleDateString(undefined,{month:'long', year:'numeric'})} overview</p></div>
    <div><a class="btn btn-primary btn-sm" href="#/expenses"><i class="bi bi-plus-lg me-1"></i>Add expense</a>
      <a class="btn btn-outline-primary btn-sm" href="#/income"><i class="bi bi-plus-lg me-1"></i>Add income</a></div>
  </div>
  <div class="row g-3 mb-4">
    <div class="col-6 col-xl-3"><div class="kpi-card kpi-in"><div class="d-flex justify-content-between"><span class="kpi-icon"><i class="bi bi-arrow-down-circle"></i></span></div>
      <div class="kpi-label mt-2">Income this month</div><div class="kpi-value">${ST.fmt(tInc)}</div></div></div>
    <div class="col-6 col-xl-3"><div class="kpi-card kpi-out"><div class="d-flex justify-content-between"><span class="kpi-icon"><i class="bi bi-arrow-up-circle"></i></span></div>
      <div class="kpi-label mt-2">Expenses this month</div><div class="kpi-value">${ST.fmt(tExp)}</div></div></div>
    <div class="col-6 col-xl-3"><div class="kpi-card kpi-bal"><div class="d-flex justify-content-between"><span class="kpi-icon"><i class="bi bi-wallet2"></i></span></div>
      <div class="kpi-label mt-2">Remaining balance</div><div class="kpi-value">${ST.fmt(bal)}</div></div></div>
    <div class="col-6 col-xl-3"><div class="kpi-card kpi-save"><div class="d-flex justify-content-between"><span class="kpi-icon"><i class="bi bi-piggy-bank"></i></span></div>
      <div class="kpi-label mt-2">Total savings</div><div class="kpi-value">${ST.fmt(sav)}</div></div></div>
  </div>
  <div class="row g-3 mb-4">
    <div class="col-12 col-lg-5"><div class="card p-3 p-md-4 h-100">
      <h2 class="h6 mb-3">Budget usage — ${new Date().toLocaleDateString(undefined,{month:'short', year:'numeric'})}</h2>
      ${b.overall ? `
        <div class="d-flex justify-content-between small mb-1"><span>${ST.fmt(tExp)} spent</span><span class="fw-bold ${spentPct >= 100 ? 'text-danger' : ''}">${spentPct}% of ${ST.fmt(b.overall)}</span></div>
        <div class="progress progress-thin mb-3"><div class="progress-bar ${spentPct >= 100 ? 'bg-danger' : spentPct >= 80 ? 'bg-warning' : 'bg-primary'}" style="width:${spentPct}%"></div></div>
        <div class="d-flex flex-column gap-2" id="miniCats"></div>
        <a class="btn btn-sm btn-outline-primary mt-3" href="#/budgets">Manage budgets</a>`
      : `<div class="empty-state py-4"><i class="bi bi-sliders"></i><p class="mb-2">No budget set for this month.</p><a class="btn btn-sm btn-primary" href="#/budgets">Set a budget</a></div>`}
    </div></div>
    <div class="col-12 col-lg-7"><div class="card p-3 p-md-4 h-100">
      <h2 class="h6 mb-3">Income vs expenses — last 6 months</h2>
      <div class="chart-box"><canvas id="chTrend" aria-label="Income versus expenses trend chart" role="img"></canvas></div>
    </div></div>
  </div>
  <div class="row g-3">
    <div class="col-12 col-lg-5"><div class="card p-3 p-md-4 h-100">
      <h2 class="h6 mb-3">Spending by category</h2>
      ${exp.length ? `<div class="chart-box sm"><canvas id="chCats" aria-label="Spending by category chart" role="img"></canvas></div>`
        : `<div class="empty-state"><i class="bi bi-pie-chart"></i><p>No expenses recorded this month yet.</p></div>`}
    </div></div>
    <div class="col-12 col-lg-7"><div class="card p-3 p-md-4 h-100">
      <div class="d-flex justify-content-between align-items-center mb-2"><h2 class="h6 mb-0">Recent transactions</h2>
        <a class="btn btn-sm btn-link text-primary" href="#/transactions">View all</a></div>
      ${recent.length ? `<div class="table-wrap"><table class="table table-hover align-middle mb-0"><tbody>
        ${recent.map(e => { const c = ST.cat(e.catId); return `<tr>
          <td style="width:46px"><span class="icon-chip" style="background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span></td>
          <td><div class="fw-semibold">${ST.esc(c.name)}</div><small class="text-muted-2">${e.date} \u00B7 ${ST.esc(e.method || '')}</small></td>
          <td class="text-end fw-bold text-danger">\u2212${ST.fmt(e.amount)}</td></tr>`; }).join('')}
      </tbody></table></div>`
      : `<div class="empty-state"><i class="bi bi-inbox"></i><p>No transactions yet. Add your first expense to get started.</p></div>`}
    </div></div>
  </div>`;

  /* mini category bars */
  const mc = root.querySelector('#miniCats');
  if (mc && b.overall){
    const rows = Object.keys(b.limits).map(cid => {
      const lim = b.limits[cid], sp = ST.sum(exp.filter(e => e.catId === cid));
      const pct = Math.min(100, Math.round(sp / lim * 100)); const c = ST.cat(cid);
      return `<div><div class="d-flex justify-content-between small"><span><i class="bi ${c.icon} me-1" style="color:${c.color}"></i>${ST.esc(c.name)}</span>
        <span class="${sp > lim ? 'text-danger fw-bold' : 'text-muted-2'}">${ST.fmt(sp)} / ${ST.fmt(lim)}</span></div>
        <div class="progress progress-thin"><div class="progress-bar ${sp > lim ? 'bg-danger' : ''}" style="width:${pct}%;background:${sp > lim ? '' : c.color}"></div></div></div>`;
    }).join('');
    mc.innerHTML = rows || '<p class="small text-muted-2 mb-0">No per-category limits set.</p>';
  }

  /* 6-month trend */
  const labels = [], incS = [], expS = [];
  for (let i = 5; i >= 0; i--){
    const dt = new Date(); dt.setMonth(dt.getMonth() - i);
    const m = dt.toISOString().slice(0,7);
    labels.push(dt.toLocaleDateString(undefined,{month:'short'}));
    incS.push(ST.sum(ST.monthIncome(m))); expS.push(ST.sum(ST.monthExpenses(m)));
  }
  ST.makeChart('chTrend', { type:'bar', data:{ labels, datasets:[
      { label:'Income', data:incS, backgroundColor:'#22c55e', borderRadius:6 },
      { label:'Expenses', data:expS, backgroundColor:'#8b5cf6', borderRadius:6 }]},
    options:{ responsive:true, maintainAspectRatio:false, scales:{ y:{ beginAtZero:true } } } });

  if (exp.length){
    const byCat = {};
    exp.forEach(e => byCat[e.catId] = (byCat[e.catId] || 0) + e.amount);
    const ids = Object.keys(byCat);
    ST.makeChart('chCats', { type:'doughnut',
      data:{ labels: ids.map(ST.catName), datasets:[{ data: ids.map(i => byCat[i]), backgroundColor: ids.map(i => ST.cat(i).color), borderWidth:0 }]},
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' } } } });
  }
};

/* ---------- shared transaction form modal ---------- */
ST.txModal = function(type, editId, onDone){
  const d = ST._d;
  const cats = d.categories.filter(c => c.type === (type === 'expense' ? 'expense' : 'income'));
  const isExp = type === 'expense';
  const item = editId ? (isExp ? d.expenses : d.income).find(x => x.id === editId) : null;
  ST.formModal((item ? 'Edit ' : 'Add ') + type, `
    <div class="row g-3">
      <div class="col-12 col-md-6"><label class="form-label" for="txAmount">Amount *</label>
        <input type="number" step="0.01" min="0.01" class="form-control" id="txAmount" required value="${item ? item.amount : ''}"></div>
      <div class="col-12 col-md-6"><label class="form-label" for="txDate">Date *</label>
        <input type="date" class="form-control" id="txDate" required value="${item ? item.date : ST.today()}"></div>
      <div class="col-12 col-md-6"><label class="form-label" for="txCat">Category *</label>
        <select class="form-select" id="txCat" required>${cats.map(c => `<option value="${c.id}" ${item && item.catId === c.id ? 'selected' : ''}>${ST.esc(c.name)}</option>`).join('')}</select></div>
      ${isExp ? `<div class="col-12 col-md-6"><label class="form-label" for="txMethod">Payment method</label>
        <select class="form-select" id="txMethod">${ST.PAY.map(p => `<option ${item && item.method === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>`
      : `<div class="col-12 col-md-6"><label class="form-label" for="txSource">Source</label>
        <input class="form-control" id="txSource" placeholder="e.g. Monthly salary" value="${item ? ST.esc(item.source || '') : ''}"></div>`}
      <div class="col-12"><label class="form-label" for="txNotes">Notes</label>
        <textarea class="form-control" id="txNotes" rows="2">${item ? ST.esc(item.notes || '') : ''}</textarea></div>
    </div>`, function(){
      const amount = parseFloat(this.querySelector('#txAmount').value);
      const date = this.querySelector('#txDate').value;
      const catId = this.querySelector('#txCat').value;
      if (!(amount > 0) || !date){ ST.toast('Please enter a valid amount and date.', 'danger'); return false; }
      const rec = { amount, date, catId,
        notes: this.querySelector('#txNotes').value.trim(),
        method: isExp ? this.querySelector('#txMethod').value : undefined,
        source: !isExp ? this.querySelector('#txSource').value.trim() : undefined };
      const arr = isExp ? d.expenses : d.income;
      if (item) Object.assign(item, rec); else arr.push(Object.assign({ id: ST.uid() }, rec));
      ST.save(); ST.runChecks(); ST.toast(type.charAt(0).toUpperCase() + type.slice(1) + (item ? ' updated.' : ' added.'), 'success');
      if (onDone) onDone(); return true;
    });
};

/* ---------- EXPENSES ---------- */
ST._expPage = 1;
ST._expFilters = {};
ST.pages.expenses = function(root){
  const d = ST._d, f = ST._expFilters;
  const q = (f.q || '').toLowerCase(), cat = f.cat || '', from = f.from || '', to = f.to || '', min = f.min, max = f.max, method = f.method || '';
  let rows = d.expenses.filter(e => {
    const c = ST.cat(e.catId);
    if (q && !((e.notes || '') + c.name + (e.method || '')).toLowerCase().includes(q)) return false;
    if (cat && e.catId !== cat) return false;
    if (from && e.date < from) return false;
    if (to && e.date > to) return false;
    if (min && e.amount < +min) return false;
    if (max && e.amount > +max) return false;
    if (method && e.method !== method) return false;
    return true;
  }).sort((a,z) => z.date.localeCompare(a.date));
  const total = ST.sum(rows), per = 8, pages = Math.max(1, Math.ceil(rows.length / per));
  if (ST._expPage > pages) ST._expPage = pages;
  const pageRows = rows.slice((ST._expPage - 1) * per, ST._expPage * per);
  const expCats = d.categories.filter(c => c.type === 'expense');

  root.innerHTML = `
  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
    <div><h1 class="page-title mb-0">Expenses</h1><p class="text-muted-2 small mb-0">${rows.length} record${rows.length === 1 ? '' : 's'} \u00B7 total ${ST.fmt(total)}</p></div>
    <button class="btn btn-primary" id="addExp"><i class="bi bi-plus-lg me-1"></i>Add expense</button>
  </div>
  <div class="card p-3 mb-3"><div class="row g-2">
    <div class="col-12 col-md-3"><input class="form-control form-control-sm" id="fq" placeholder="Search notes…" value="${ST.esc(f.q || '')}" aria-label="Search expenses"></div>
    <div class="col-6 col-md-2"><select class="form-select form-select-sm" id="fcat" aria-label="Filter by category"><option value="">All categories</option>${expCats.map(c => `<option value="${c.id}" ${cat === c.id ? 'selected' : ''}>${ST.esc(c.name)}</option>`).join('')}</select></div>
    <div class="col-6 col-md-2"><select class="form-select form-select-sm" id="fmethod" aria-label="Filter by payment method"><option value="">All methods</option>${ST.PAY.map(p => `<option ${method === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="col-6 col-md-2"><input type="date" class="form-control form-control-sm" id="ffrom" value="${from}" aria-label="From date"></div>
    <div class="col-6 col-md-2"><input type="date" class="form-control form-control-sm" id="fto" value="${to}" aria-label="To date"></div>
    <div class="col-6 col-md-1"><input type="number" class="form-control form-control-sm" id="fmin" placeholder="Min" value="${min || ''}" aria-label="Minimum amount"></div>
    <div class="col-6 col-md-1"><input type="number" class="form-control form-control-sm" id="fmax" placeholder="Max" value="${max || ''}" aria-label="Maximum amount"></div>
    <div class="col-12 col-md-1"><button class="btn btn-sm btn-outline-secondary w-100" id="fclear" title="Clear filters"><i class="bi bi-x-circle"></i> Clear</button></div>
  </div></div>
  ${pageRows.length ? `<div class="card"><div class="table-wrap"><table class="table table-hover align-middle mb-0">
    <thead><tr><th>Date</th><th>Category</th><th>Notes</th><th>Method</th><th class="text-end">Amount</th><th class="text-end">Actions</th></tr></thead>
    <tbody>${pageRows.map(e => { const c = ST.cat(e.catId); return `<tr>
      <td class="text-nowrap">${e.date}</td>
      <td><span class="icon-chip me-1" style="width:30px;height:30px;font-size:.85rem;background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span>${ST.esc(c.name)}</td>
      <td class="text-truncate" style="max-width:220px">${ST.esc(e.notes || '\u2014')}</td>
      <td><span class="badge-soft">${ST.esc(e.method || '\u2014')}</span></td>
      <td class="text-end fw-bold">\u2212${ST.fmt(e.amount)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-icon" data-edit="${e.id}" aria-label="Edit expense"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-icon text-danger" data-del="${e.id}" aria-label="Delete expense"><i class="bi bi-trash"></i></button></td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="d-flex justify-content-between align-items-center p-3 border-top">
      <small class="text-muted-2">Page ${ST._expPage} of ${pages}</small>
      <div><button class="btn btn-sm btn-outline-primary me-1" id="prevP" ${ST._expPage <= 1 ? 'disabled' : ''}>Prev</button>
      <button class="btn btn-sm btn-outline-primary" id="nextP" ${ST._expPage >= pages ? 'disabled' : ''}>Next</button></div>
    </div></div>`
  : `<div class="card"><div class="empty-state"><i class="bi bi-credit-card-2-front"></i><p class="mb-2">No expenses match your filters.</p><button class="btn btn-primary btn-sm" id="addExp2">Add your first expense</button></div></div>`};

  const rerun = () => { ST._expFilters = { q:fq.value, cat:fcat.value, method:fmethod.value, from:ffrom.value, to:fto.value, min:fmin.value, max:fmax.value }; ST._expPage = 1; ST.render(); };
  ['fq','fcat','fmethod','ffrom','fto','fmin','fmax'].forEach(id => root.querySelector('#' + id).addEventListener('change', rerun));
  root.querySelector('#fq').addEventListener('input', () => clearTimeout(root._t) || (root._t = setTimeout(rerun, 350)));
  root.querySelector('#fclear').addEventListener('click', () => { ST._expFilters = {}; ST._expPage = 1; ST.render(); });
  root.querySelector('#addExp').addEventListener('click', () => ST.txModal('expense'));
  const a2 = root.querySelector('#addExp2'); if (a2) a2.addEventListener('click', () => ST.txModal('expense'));
  root.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => ST.txModal('expense', b.dataset.edit)));
  root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () =>
    ST.confirm('Delete this expense of ' + ST.fmt(d.expenses.find(x => x.id === b.dataset.del).amount) + '?', () => {
      d.expenses = d.expenses.filter(x => x.id !== b.dataset.del); ST.save(); ST.toast('Expense deleted.', 'success'); ST.render();
    })));
  const pp = root.querySelector('#prevP'), np = root.querySelector('#nextP');
  if (pp) pp.addEventListener('click', () => { ST._expPage--; ST.render(); });
  if (np) np.addEventListener('click', () => { ST._expPage++; ST.render(); });
};

/* ---------- INCOME ---------- */
ST.pages.income = function(root){
  const d = ST._d;
  const rows = d.income.slice().sort((a,z) => z.date.localeCompare(a.date));
  root.innerHTML = `
  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
    <div><h1 class="page-title mb-0">Income</h1><p class="text-muted-2 small mb-0">${rows.length} record${rows.length === 1 ? '' : 's'} \u00B7 total ${ST.fmt(ST.sum(rows))}</p></div>
    <button class="btn btn-primary" id="addInc"><i class="bi bi-plus-lg me-1"></i>Add income</button>
  </div>
  ${rows.length ? `<div class="card"><div class="table-wrap"><table class="table table-hover align-middle mb-0">
    <thead><tr><th>Date</th><th>Category</th><th>Source</th><th>Notes</th><th class="text-end">Amount</th><th class="text-end">Actions</th></tr></thead>
    <tbody>${rows.map(i => { const c = ST.cat(i.catId); return `<tr>
      <td class="text-nowrap">${i.date}</td>
      <td><span class="icon-chip me-1" style="width:30px;height:30px;font-size:.85rem;background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span>${ST.esc(c.name)}</td>
      <td>${ST.esc(i.source || '\u2014')}</td><td class="text-truncate" style="max-width:200px">${ST.esc(i.notes || '\u2014')}</td>
      <td class="text-end fw-bold text-success">+${ST.fmt(i.amount)}</td>
      <td class="text-end text-nowrap">
        <button class="btn btn-sm btn-icon" data-edit="${i.id}" aria-label="Edit income"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-sm btn-icon text-danger" data-del="${i.id}" aria-label="Delete income"><i class="bi bi-trash"></i></button></td></tr>`; }).join('')}
    </tbody></table></div></div>`
  : `<div class="card"><div class="empty-state"><i class="bi bi-cash-coin"></i><p class="mb-2">No income recorded yet.</p><button class="btn btn-primary btn-sm" id="addInc2">Add your first income</button></div></div>`}`;
  root.querySelector('#addInc').addEventListener('click', () => ST.txModal('income'));
  const a2 = root.querySelector('#addInc2'); if (a2) a2.addEventListener('click', () => ST.txModal('income'));
  root.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => ST.txModal('income', b.dataset.edit)));
  root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () =>
    ST.confirm('Delete this income record?', () => {
      d.income = d.income.filter(x => x.id !== b.dataset.del); ST.save(); ST.toast('Income deleted.', 'success'); ST.render();
    })));
};

/* ---------- TRANSACTIONS (unified) ---------- */
ST.pages.transactions = function(root){
  const d = ST._d, f = ST._txF || {};
  const q = (f.q || '').toLowerCase(), type = f.type || '', sort = f.sort || 'date-desc', from = f.from || '', to = f.to || '';
  let rows = d.expenses.map(e => Object.assign({ kind:'expense' }, e))
    .concat(d.income.map(i => Object.assign({ kind:'income' }, i)));
  rows = rows.filter(t => {
    if (q && !((t.notes || '') + (t.source || '') + ST.catName(t.catId) + (t.method || '')).toLowerCase().includes(q)) return false;
    if (type && t.kind !== type) return false;
    if (from && t.date < from) return false;
    if (to && t.date > to) return false;
    return true;
  });
  const cmp = { 'date-desc':(a,z) => z.date.localeCompare(a.date), 'date-asc':(a,z) => a.date.localeCompare(z.date),
    'amt-desc':(a,z) => z.amount - a.amount, 'amt-asc':(a,z) => a.amount - z.amount }[sort] || ((a,z) => z.date.localeCompare(a.date));
  rows.sort(cmp);
  root.innerHTML = `
  <div class="mb-4"><h1 class="page-title mb-0">Transactions</h1><p class="text-muted-2 small mb-0">Unified history of all income and expenses \u00B7 ${rows.length} records</p></div>
  <div class="card p-3 mb-3"><div class="row g-2 align-items-center">
    <div class="col-12 col-md-4"><input class="form-control form-control-sm" id="tq" placeholder="Search all transactions…" value="${ST.esc(f.q || '')}" aria-label="Search transactions"></div>
    <div class="col-6 col-md-2"><select class="form-select form-select-sm" id="ttype" aria-label="Filter by type"><option value="">All types</option><option value="expense" ${type === 'expense' ? 'selected' : ''}>Expenses</option><option value="income" ${type === 'income' ? 'selected' : ''}>Income</option></select></div>
    <div class="col-6 col-md-2"><select class="form-select form-select-sm" id="tsort" aria-label="Sort">
      <option value="date-desc" ${sort === 'date-desc' ? 'selected' : ''}>Newest first</option>
      <option value="date-asc" ${sort === 'date-asc' ? 'selected' : ''}>Oldest first</option>
      <option value="amt-desc" ${sort === 'amt-desc' ? 'selected' : ''}>Highest amount</option>
      <option value="amt-asc" ${sort === 'amt-asc' ? 'selected' : ''}>Lowest amount</option></select></div>
    <div class="col-6 col-md-2"><input type="date" class="form-control form-control-sm" id="tfrom" value="${from}" aria-label="From date"></div>
    <div class="col-6 col-md-2"><input type="date" class="form-control form-control-sm" id="tto" value="${to}" aria-label="To date"></div>
  </div></div>
  ${rows.length ? `<div class="card"><div class="table-wrap"><table class="table table-hover align-middle mb-0">
    <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Detail</th><th>Method</th><th class="text-end">Amount</th><th class="text-end">Actions</th></tr></thead>
    <tbody>${rows.map(t => { const c = ST.cat(t.catId); return `<tr>
      <td class="text-nowrap">${t.date}</td>
      <td><span class="badge-soft ${t.kind === 'income' ? 'green' : 'red'}">${t.kind}</span></td>
      <td><span class="icon-chip me-1" style="width:30px;height:30px;font-size:.85rem;background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span>${ST.esc(c.name)}</td>
      <td class="text-truncate" style="max-width:180px">${ST.esc(t.kind === 'income' ? (t.source || '\u2014') : (t.notes || '\u2014'))}</td>
      <td>${t.kind === 'expense' ? ST.esc(t.method || '\u2014') : '\u2014'}</td>
      <td class="text-end fw-bold ${t.kind === 'income' ? 'text-success' : 'text-danger'}">${t.kind === 'income' ? '+' : '\u2212'}${ST.fmt(t.amount)}</td>
      <td class="text-end"><button class="btn btn-sm btn-icon" data-view="${t.kind}:${t.id}" aria-label="View details"><i class="bi bi-eye"></i></button></td></tr>`; }).join('')}
    </tbody></table></div></div>`
  : `<div class="card"><div class="empty-state"><i class="bi bi-inbox"></i><p>No transactions match your filters.</p></div></div>}`;

  const rerun = () => { ST._txF = { q:tq.value, type:ttype.value, sort:tsort.value, from:tfrom.value, to:tto.value }; ST.render(); };
  ['ttype','tsort','tfrom','tto'].forEach(id => root.querySelector('#' + id).addEventListener('change', rerun));
  root.querySelector('#tq').addEventListener('input', () => clearTimeout(root._t) || (root._t = setTimeout(rerun, 350)));
  root.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    const parts = b.dataset.view.split(':');
    const arr = parts[0] === 'income' ? d.income : d.expenses;
    const t = arr.find(x => x.id === parts[1]); if (!t) return;
    const c = ST.cat(t.catId);
    ST.infoModal('Transaction details', `
      <dl class="row mb-0 small">
        <dt class="col-5">Type</dt><dd class="col-7 text-capitalize">${t.kind}</dd>
        <dt class="col-5">Date</dt><dd class="col-7">${t.date}</dd>
        <dt class="col-5">Category</dt><dd class="col-7"><i class="bi ${c.icon} me-1" style="color:${c.color}"></i>${ST.esc(c.name)}</dd>
        <dt class="col-5">Amount</dt><dd class="col-7 fw-bold">${t.kind === 'income' ? '+' : '\u2212'}${ST.fmt(t.amount)}</dd>
        ${t.method ? `<dt class="col-5">Payment method</dt><dd class="col-7">${ST.esc(t.method)}</dd>` : ''}
        ${t.source ? `<dt class="col-5">Source</dt><dd class="col-7">${ST.esc(t.source)}</dd>` : ''}
        <dt class="col-5">Notes</dt><dd class="col-7">${ST.esc(t.notes || '\u2014')}</dd>
      </dl>`);
  }));
};