/* Categories, Budgets, Savings Goals, Recurring Expenses */
ST.pages = ST.pages || {};

/* ---------- CATEGORIES ---------- */
ST.pages.categories = function(root){
  const d = ST._d;
  const render = () => {
    const exp = d.categories.filter(c => c.type === 'expense'), inc = d.categories.filter(c => c.type === 'income');
    const card = c => {
      const used = d.expenses.filter(e => e.catId === c.id).length + d.income.filter(i => i.catId === c.id).length;
      return `<div class="col-6 col-md-4 col-xl-3"><div class="card p-3 soft-card h-100">
        <div class="d-flex align-items-center gap-2 mb-2"><span class="icon-chip" style="background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span>
          <div class="min-vw-0"><div class="fw-semibold text-truncate">${ST.esc(c.name)}</div><small class="text-muted-2">${used} transaction${used === 1 ? '' : 's'}</small></div></div>
        <div class="d-flex gap-1 mt-auto">
          <button class="btn btn-sm btn-outline-primary flex-grow-1" data-edit="${c.id}"><i class="bi bi-pencil me-1"></i>Edit</button>
          <button class="btn btn-sm btn-outline-danger" data-del="${c.id}" aria-label="Delete ${ST.esc(c.name)}"><i class="bi bi-trash"></i></button>
        </div></div></div>`;
    };
    root.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div><h1 class="page-title mb-0">Categories</h1><p class="text-muted-2 small mb-0">Default and custom categories with icons and colours.</p></div>
      <button class="btn btn-primary" id="addCat"><i class="bi bi-plus-lg me-1"></i>New category</button></div>
    <h2 class="h6 text-muted-2 mb-2">EXPENSE CATEGORIES</h2>
    <div class="row g-3 mb-4">${exp.map(card).join('')}</div>
    <h2 class="h6 text-muted-2 mb-2">INCOME CATEGORIES</h2>
    <div class="row g-3">${inc.map(card).join('')}</div>`;
    bind();
  };
  const modal = (editId) => {
    const c = editId ? d.categories.find(x => x.id === editId) : null;
    ST.formModal(c ? 'Edit category' : 'New category', `
      <div class="mb-3"><label class="form-label" for="cName">Name *</label>
        <input class="form-control" id="cName" required value="${c ? ST.esc(c.name) : ''}"></div>
      <div class="row g-3">
        <div class="col-6"><label class="form-label" for="cType">Type</label>
          <select class="form-select" id="cType" ${c && ST.DEFAULT_CATS.some(dc => dc.name === c.name) ? 'disabled' : ''}>
            <option value="expense" ${c && c.type === 'expense' ? 'selected' : ''}>Expense</option>
            <option value="income" ${c && c.type === 'income' ? 'selected' : ''}>Income</option></select></div>
        <div class="col-6"><label class="form-label" for="cColor">Colour</label>
          <input type="color" class="form-control form-control-color w-100" id="cColor" value="${c ? c.color : '#6d28d9'}"></div>
        <div class="col-12"><label class="form-label" for="cIcon">Icon (Bootstrap Icons class)</label>
          <input class="form-control" id="cIcon" placeholder="bi-tag" value="${c ? ST.esc(c.icon) : 'bi-tag'}">
          <div class="form-text">Examples: bi-cart, bi-house, bi-airplane, bi-gift</div></div>
      </div>`, function(){
        const name = this.querySelector('#cName').value.trim();
        if (!name){ ST.toast('Category name is required.', 'danger'); return false; }
        const rec = { name, type: this.querySelector('#cType').value, color: this.querySelector('#cColor').value, icon: this.querySelector('#cIcon').value.trim() || 'bi-tag' };
        if (c) Object.assign(c, rec); else d.categories.push(Object.assign({ id: ST.uid() }, rec));
        ST.save(); ST.toast('Category saved.', 'success'); render(); return true;
      });
  };
  const bind = () => {
    root.querySelector('#addCat').addEventListener('click', () => modal());
    root.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => modal(b.dataset.edit)));
    root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      const c = d.categories.find(x => x.id === b.dataset.del);
      const used = d.expenses.some(e => e.catId === c.id) || d.income.some(i => i.catId === c.id);
      ST.confirm(used
        ? `"${ST.esc(c.name)}" is used by existing transactions. Delete it and mark those transactions as "Uncategorised"?`
        : `Delete category "${ST.esc(c.name)}"?`, () => {
          d.categories = d.categories.filter(x => x.id !== c.id); ST.save(); ST.toast('Category deleted.', 'success'); render();
        });
    }));
  };
  render();
};

/* ---------- BUDGETS ---------- */
ST.pages.budgets = function(root){
  const d = ST._d;
  let mk = ST._budMonth || ST.monthKey();
  const expCats = d.categories.filter(c => c.type === 'expense');
  const render = () => {
    const b = ST.budgetFor(mk);
    const mExp = ST.monthExpenses(mk), tExp = ST.sum(mExp);
    const months = [];
    for (let i = 0; i < 6; i++){ const dt = new Date(); dt.setMonth(dt.getMonth() - i); months.push(dt.toISOString().slice(0,7)); }
    const overallPct = b.overall ? Math.min(100, Math.round(tExp / b.overall * 100)) : 0;
    root.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div><h1 class="page-title mb-0">Monthly Budget</h1><p class="text-muted-2 small mb-0">Set an overall limit and per-category limits.</p></div>
      <select class="form-select form-select-sm w-auto" id="bMonth" aria-label="Budget month">
        ${months.map(m => `<option value="${m}" ${m === mk ? 'selected' : ''}>${new Date(m + '-01').toLocaleDateString(undefined,{month:'long', year:'numeric'})}</option>`).join('')}
      </select></div>
    <div class="row g-3">
      <div class="col-12 col-lg-4"><div class="card p-4 h-100">
        <h2 class="h6">Overall monthly budget</h2>
        <input type="number" min="0" step="1" class="form-control mb-2" id="bOverall" value="${b.overall || ''}" placeholder="e.g. 2000" aria-label="Overall budget amount">
        <button class="btn btn-primary btn-sm w-100" id="saveOverall">Save overall budget</button>
        ${b.overall ? `<hr><div class="d-flex justify-content-between small mb-1"><span>Spent: ${ST.fmt(tExp)}</span>
          <span class="fw-bold ${tExp > b.overall ? 'text-danger' : ''}">${overallPct}%</span></div>
          <div class="progress progress-thin"><div class="progress-bar ${overallPct >= 100 ? 'bg-danger' : overallPct >= 80 ? 'bg-warning' : 'bg-primary'}" style="width:${overallPct}%"></div></div>
          <p class="small mt-2 mb-0 ${tExp > b.overall ? 'text-danger fw-semibold' : 'text-muted-2'}">${tExp > b.overall ? '\u26A0 Over budget by ' + ST.fmt(tExp - b.overall) : 'Remaining: ' + ST.fmt(b.overall - tExp)}</p>` : ''}
      </div></div>
      <div class="col-12 col-lg-8"><div class="card p-4 h-100">
        <h2 class="h6 mb-3">Per-category limits</h2>
        ${expCats.length ? `<div class="row g-3">${expCats.map(c => {
          const lim = b.limits[c.id] || 0, sp = ST.sum(mExp.filter(e => e.catId === c.id));
          const pct = lim ? Math.min(100, Math.round(sp / lim * 100)) : 0;
          return `<div class="col-12 col-md-6"><div class="border rounded-3 p-3" style="border-color:var(--st-border)!important">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="fw-semibold"><span class="icon-chip me-1" style="width:28px;height:28px;font-size:.8rem;background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span>${ST.esc(c.name)}</span>
              <input type="number" min="0" class="form-control form-control-sm w-auto" style="width:110px" data-limit="${c.id}" value="${lim || ''}" placeholder="Limit" aria-label="Limit for ${ST.esc(c.name)}"></div>
            ${lim ? `<div class="progress progress-thin mb-1"><div class="progress-bar ${sp > lim ? 'bg-danger' : ''}" style="width:${pct}%;background:${sp > lim ? '' : c.color}"></div></div>
            <small class="${sp > lim ? 'text-danger fw-semibold' : 'text-muted-2'}">${ST.fmt(sp)} of ${ST.fmt(lim)} \u00B7 ${pct}%${sp > lim ? ' \u2014 over by ' + ST.fmt(sp - lim) : ''}</small>`
            : `<small class="text-muted-2">Spent ${ST.fmt(sp)} \u00B7 no limit set</small>`}</div></div>`;
        }).join('')}</div>
        <button class="btn btn-primary btn-sm mt-3" id="saveLimits">Save category limits</button>`
        : '<p class="text-muted-2 small mb-0">No expense categories yet.</p>'}
      </div></div>
    </div>`;
    root.querySelector('#bMonth').addEventListener('change', e => { ST._budMonth = e.target.value; render(); });
    root.querySelector('#saveOverall').addEventListener('click', () => {
      const v = parseFloat(root.querySelector('#bOverall').value) || 0;
      d.budgets[mk] = d.budgets[mk] || { overall:0, limits:{} }; d.budgets[mk].overall = v;
      ST.save(); ST.runChecks(); ST.toast('Overall budget saved.', 'success'); render();
    });
    const sl = root.querySelector('#saveLimits');
    if (sl) sl.addEventListener('click', () => {
      d.budgets[mk] = d.budgets[mk] || { overall:0, limits:{} };
      root.querySelectorAll('[data-limit]').forEach(inp => d.budgets[mk].limits[inp.dataset.limit] = parseFloat(inp.value) || 0);
      ST.save(); ST.runChecks(); ST.toast('Category limits saved.', 'success'); render();
    });
  };
  render();
};

/* ---------- SAVINGS GOALS ---------- */
ST.pages.savings = function(root){
  const d = ST._d;
  const render = () => {
    const total = ST.savingsTotal();
    root.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div><h1 class="page-title mb-0">Savings Goals</h1><p class="text-muted-2 small mb-0">Total contributed: ${ST.fmt(total)}</p></div>
      <div><button class="btn btn-primary" id="addGoal"><i class="bi bi-plus-lg me-1"></i>New goal</button>
        <button class="btn btn-outline-primary" id="addCon"><i class="bi bi-plus-lg me-1"></i>Contribution</button></div></div>
    ${d.goals.length ? `<div class="row g-3">${d.goals.map(g => {
      const saved = ST.sum(d.contribs.filter(c => c.goalId === g.id));
      const pct = g.target > 0 ? Math.min(100, Math.round(saved / g.target * 100)) : 0;
      const done = saved >= g.target;
      const days = Math.ceil((new Date(g.deadline) - new Date()) / 86400000);
      const R = 46, C = 2 * Math.PI * R;
      return `<div class="col-12 col-md-6 col-xl-4"><div class="card p-4 soft-card h-100">
        <div class="d-flex align-items-center gap-3 mb-3">
          <div class="ring-wrap flex-shrink-0"><svg width="110" height="110" aria-hidden="true">
            <circle cx="55" cy="55" r="${R}" fill="none" stroke="var(--st-primary-soft)" stroke-width="10"/>
            <circle cx="55" cy="55" r="${R}" fill="none" stroke="${done ? '#22c55e' : 'var(--st-primary)'}" stroke-width="10" stroke-linecap="round"
              stroke-dasharray="${C}" stroke-dashoffset="${C - C * pct / 100}"/></svg>
            <span class="ring-label">${pct}%</span></div>
          <div class="min-vw-0"><h2 class="h6 mb-1 text-truncate">${ST.esc(g.name)}</h2>
            <div class="fw-bold">${ST.fmt(saved)} <small class="text-muted-2 fw-normal">of ${ST.fmt(g.target)}</small></div>
            <small class="${done ? 'text-success fw-semibold' : 'text-muted-2'}">${done ? '\u2713 Goal reached!' : days >= 0 ? days + ' days left \u00B7 ' + new Date(g.deadline).toLocaleDateString() : 'Deadline passed'}</small></div></div>
        <div class="d-flex gap-1">
          <button class="btn btn-sm btn-outline-primary flex-grow-1" data-con="${g.id}"><i class="bi bi-plus-lg me-1"></i>Contribute</button>
          <button class="btn btn-sm btn-icon" data-edit="${g.id}" aria-label="Edit goal"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-icon text-danger" data-del="${g.id}" aria-label="Delete goal"><i class="bi bi-trash"></i></button></div>
      </div></div>`;
    }).join('')}</div>`
    : `<div class="card"><div class="empty-state"><i class="bi bi-piggy-bank"></i><p class="mb-2">No savings goals yet.</p><button class="btn btn-primary btn-sm" id="addGoal2">Create your first goal</button></div></div>`}
    ${d.contribs.length ? `<div class="card p-4 mt-4"><h2 class="h6 mb-3">Recent contributions</h2><div class="table-wrap"><table class="table table-sm align-middle mb-0">
      <thead><tr><th>Date</th><th>Goal</th><th class="text-end">Amount</th></tr></thead>
      <tbody>${d.contribs.slice().sort((a,z) => z.date.localeCompare(a.date)).slice(0,8).map(c => `<tr>
        <td>${c.date}</td><td>${ST.esc((d.goals.find(g => g.id === c.goalId) || {name:'\u2014'}).name)}</td>
        <td class="text-end fw-bold text-success">+${ST.fmt(c.amount)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
    root.querySelector('#addGoal').addEventListener('click', () => goalModal());
    const g2 = root.querySelector('#addGoal2'); if (g2) g2.addEventListener('click', () => goalModal());
    root.querySelector('#addCon').addEventListener('click', () => conModal());
    root.querySelectorAll('[data-con]').forEach(b => b.addEventListener('click', () => conModal(b.dataset.con)));
    root.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => goalModal(b.dataset.edit)));
    root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () =>
      ST.confirm('Delete this goal and its contributions?', () => {
        d.goals = d.goals.filter(g => g.id !== b.dataset.del);
        d.contribs = d.contribs.filter(c => c.goalId !== b.dataset.del);
        ST.save(); ST.toast('Goal deleted.', 'success'); render();
      })));
  };
  const goalModal = (editId) => {
    const g = editId ? d.goals.find(x => x.id === editId) : null;
    ST.formModal(g ? 'Edit goal' : 'New savings goal', `
      <div class="mb-3"><label class="form-label" for="gName">Goal name *</label>
        <input class="form-control" id="gName" required value="${g ? ST.esc(g.name) : ''}" placeholder="e.g. Emergency fund"></div>
      <div class="row g-3"><div class="col-6"><label class="form-label" for="gTarget">Target amount *</label>
        <input type="number" min="1" step="0.01" class="form-control" id="gTarget" required value="${g ? g.target : ''}"></div>
      <div class="col-6"><label class="form-label" for="gDead">Deadline *</label>
        <input type="date" class="form-control" id="gDead" required value="${g ? g.deadline : ''}"></div></div>`,
      function(){
        const name = this.querySelector('#gName').value.trim(), target = parseFloat(this.querySelector('#gTarget').value), deadline = this.querySelector('#gDead').value;
        if (!name || !(target > 0) || !deadline){ ST.toast('Please fill in all goal fields.', 'danger'); return false; }
        if (g) Object.assign(g, { name, target, deadline }); else d.goals.push({ id: ST.uid(), name, target, deadline });
        ST.save(); ST.runChecks(); ST.toast('Goal saved.', 'success'); render(); return true;
      });
  };
  const conModal = (goalId) => {
    if (!d.goals.length){ ST.toast('Create a goal first.', 'danger'); return; }
    ST.formModal('Add contribution', `
      <div class="mb-3"><label class="form-label" for="coGoal">Goal</label>
        <select class="form-select" id="coGoal">${d.goals.map(g => `<option value="${g.id}" ${goalId === g.id ? 'selected' : ''}>${ST.esc(g.name)}</option>`).join('')}</select></div>
      <div class="row g-3"><div class="col-6"><label class="form-label" for="coAmt">Amount *</label>
        <input type="number" min="0.01" step="0.01" class="form-control" id="coAmt" required></div>
      <div class="col-6"><label class="form-label" for="coDate">Date</label>
        <input type="date" class="form-control" id="coDate" value="${ST.today()}"></div></div>`,
      function(){
        const amt = parseFloat(this.querySelector('#coAmt').value);
        if (!(amt > 0)){ ST.toast('Enter a valid amount.', 'danger'); return false; }
        d.contribs.push({ id: ST.uid(), goalId: this.querySelector('#coGoal').value, amount: amt, date: this.querySelector('#coDate').value || ST.today() });
        ST.save(); ST.runChecks(); ST.toast('Contribution added.', 'success'); render(); return true;
      });
  };
  render();
};

/* ---------- RECURRING EXPENSES ---------- */
ST.pages.recurring = function(root){
  const d = ST._d;
  const render = () => {
    const now = new Date(ST.today());
    const upcoming = d.recurring.filter(r => (new Date(r.nextDue) - now) / 86400000 <= 7).length;
    root.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div><h1 class="page-title mb-0">Recurring Expenses</h1>
        <p class="text-muted-2 small mb-0">${d.recurring.length} recurring bills \u00B7 ${upcoming} due within 7 days \u00B7 monthly total ${ST.fmt(ST.sum(d.recurring.filter(r => r.freq === 'monthly')))}</p></div>
      <button class="btn btn-primary" id="addRec"><i class="bi bi-plus-lg me-1"></i>Add recurring bill</button></div>
    ${d.recurring.length ? `<div class="row g-3">${d.recurring.slice().sort((a,z) => a.nextDue.localeCompare(z.nextDue)).map(r => {
      const c = ST.cat(r.catId); const days = Math.ceil((new Date(r.nextDue) - now) / 86400000);
      return `<div class="col-12 col-md-6 col-xl-4"><div class="card p-4 soft-card h-100">
        <div class="d-flex align-items-center gap-2 mb-2"><span class="icon-chip" style="background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span>
          <div class="min-vw-0 flex-grow-1"><div class="fw-semibold text-truncate">${ST.esc(r.name)}</div>
          <small class="text-muted-2">${ST.esc(c.name)} \u00B7 ${r.freq}</small></div>
          <span class="badge-soft ${days < 0 ? 'red' : days <= 7 ? 'amber' : 'green'}">${days < 0 ? 'overdue' : days === 0 ? 'due today' : 'in ' + days + 'd'}</span></div>
        <div class="d-flex justify-content-between align-items-center">
          <div><div class="fw-bold fs-5">${ST.fmt(r.amount)}</div><small class="text-muted-2">Next due: ${r.nextDue}</small></div>
          <div class="d-flex gap-1">
            <button class="btn btn-sm btn-primary" data-paid="${r.id}"><i class="bi bi-check-lg me-1"></i>Mark paid</button>
            <button class="btn btn-sm btn-icon" data-edit="${r.id}" aria-label="Edit"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-icon text-danger" data-del="${r.id}" aria-label="Delete"><i class="bi bi-trash"></i></button></div></div>
      </div></div>`;
    }).join('')}</div>`
    : `<div class="card"><div class="empty-state"><i class="bi bi-calendar-repeat"></i><p class="mb-2">No recurring bills yet. Add rent, subscriptions and other monthly bills.</p><button class="btn btn-primary btn-sm" id="addRec2">Add a bill</button></div></div>`}`;
    root.querySelector('#addRec').addEventListener('click', () => recModal());
    const r2 = root.querySelector('#addRec2'); if (r2) r2.addEventListener('click', () => recModal());
    root.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => recModal(b.dataset.edit)));
    root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () =>
      ST.confirm('Delete this recurring bill?', () => {
        d.recurring = d.recurring.filter(r => r.id !== b.dataset.del); ST.save(); ST.toast('Recurring bill deleted.', 'success'); render();
      })));
    root.querySelectorAll('[data-paid]').forEach(b => b.addEventListener('click', () => {
      const r = d.recurring.find(x => x.id === b.dataset.paid);
      d.expenses.push({ id: ST.uid(), date: ST.today(), catId: r.catId, amount: r.amount, method:'Bank Transfer', notes: r.name + ' (recurring)' });
      const nd = new Date(r.nextDue); nd.setDate(nd.getDate() + (ST.FREQ[r.freq] || 30));
      r.nextDue = nd.toISOString().slice(0,10);
      ST.save(); ST.runChecks(); ST.toast(r.name + ' marked as paid \u2014 expense recorded.', 'success'); render();
    }));
  };
  const recModal = (editId) => {
    const r = editId ? d.recurring.find(x => x.id === editId) : null;
    const expCats = d.categories.filter(c => c.type === 'expense');
    ST.formModal(r ? 'Edit recurring bill' : 'New recurring bill', `
      <div class="mb-3"><label class="form-label" for="rName">Bill name *</label>
        <input class="form-control" id="rName" required value="${r ? ST.esc(r.name) : ''}" placeholder="e.g. Rent, Netflix"></div>
      <div class="row g-3">
        <div class="col-6 col-md-3"><label class="form-label" for="rAmt">Amount *</label>
          <input type="number" min="0.01" step="0.01" class="form-control" id="rAmt" required value="${r ? r.amount : ''}"></div>
        <div class="col-6 col-md-3"><label class="form-label" for="rFreq">Frequency</label>
          <select class="form-select" id="rFreq">${Object.keys(ST.FREQ).map(f => `<option ${r && r.freq === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
        <div class="col-6 col-md-3"><label class="form-label" for="rCat">Category</label>
          <select class="form-select" id="rCat">${expCats.map(c => `<option value="${c.id}" ${r && r.catId === c.id ? 'selected' : ''}>${ST.esc(c.name)}</option>`).join('')}</select></div>
        <div class="col-6 col-md-3"><label class="form-label" for="rDue">Next due *</label>
          <input type="date" class="form-control" id="rDue" required value="${r ? r.nextDue : ST.today()}"></div></div>`,
      function(){
        const name = this.querySelector('#rName').value.trim(), amt = parseFloat(this.querySelector('#rAmt').value), due = this.querySelector('#rDue').value;
        if (!name || !(amt > 0) || !due){ ST.toast('Please fill in name, amount and due date.', 'danger'); return false; }
        const rec = { name, amount: amt, freq: this.querySelector('#rFreq').value, catId: this.querySelector('#rCat').value, nextDue: due };
        if (r) Object.assign(r, rec); else d.recurring.push(Object.assign({ id: ST.uid() }, rec));
        ST.save(); ST.runChecks(); ST.toast('Recurring bill saved.', 'success'); render(); return true;
      });
  };
  render();
};