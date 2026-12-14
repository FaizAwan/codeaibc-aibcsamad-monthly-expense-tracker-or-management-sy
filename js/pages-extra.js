/* Reports, Insights, Financial Calendar */
ST.pages = ST.pages || {};

ST.download = function(name, content, mime){
  const blob = new Blob([content], { type: mime || 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};

ST.rangeFor = function(period){
  const now = new Date(), t = ST.today();
  if (period === 'week'){
    const s = new Date(now); s.setDate(s.getDate() - 6);
    return { from: s.toISOString().slice(0,10), to: t, label: 'Last 7 days' };
  }
  if (period === 'month') return { from: t.slice(0,7) + '-01', to: t, label: now.toLocaleDateString(undefined,{month:'long', year:'numeric'}) };
  if (period === 'year') return { from: now.getFullYear() + '-01-01', to: t, label: 'Year ' + now.getFullYear() };
  return { from: '0000-01-01', to: t, label: 'All time' };
};

/* ---------- REPORTS ---------- */
ST.pages.reports = function(root){
  const d = ST._d;
  const period = ST._repPeriod || 'month';
  const r = ST.rangeFor(period);
  const inR = t => t.date >= r.from && t.date <= r.to;
  const exp = d.expenses.filter(inR), inc = d.income.filter(inR);
  const tExp = ST.sum(exp), tInc = ST.sum(inc);
  const byCat = {};
  exp.forEach(e => { byCat[e.catId] = (byCat[e.catId] || 0) + e.amount; });
  const ids = Object.keys(byCat).sort((a,z) => byCat[z] - byCat[a]);
  const tx = exp.map(e => Object.assign({ kind:'expense' }, e))
    .concat(inc.map(i => Object.assign({ kind:'income' }, i)))
    .sort((a,z) => z.date.localeCompare(a.date));

  root.innerHTML = `
  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
    <div><h1 class="page-title mb-0">Reports &amp; Analytics</h1>
      <p class="text-muted-2 small mb-0">${r.label} \u00B7 ${tx.length} transactions</p></div>
    <div class="d-flex gap-2 flex-wrap">
      <select class="form-select form-select-sm w-auto" id="repPeriod" aria-label="Report period">
        <option value="week" ${period === 'week' ? 'selected' : ''}>Last 7 days</option>
        <option value="month" ${period === 'month' ? 'selected' : ''}>This month</option>
        <option value="year" ${period === 'year' ? 'selected' : ''}>This year</option>
        <option value="all" ${period === 'all' ? 'selected' : ''}>All time</option>
      </select>
      <button class="btn btn-sm btn-outline-primary" id="expCsv"><i class="bi bi-filetype-csv me-1"></i>CSV</button>
      <button class="btn btn-sm btn-outline-primary" id="expPdf"><i class="bi bi-filetype-pdf me-1"></i>PDF</button>
    </div></div>
  <div class="row g-3 mb-4">
    <div class="col-4"><div class="card p-3 text-center"><div class="text-muted-2 small">Income</div><div class="fw-bold fs-5 text-success">${ST.fmt(tInc)}</div></div></div>
    <div class="col-4"><div class="card p-3 text-center"><div class="text-muted-2 small">Expenses</div><div class="fw-bold fs-5 text-danger">${ST.fmt(tExp)}</div></div></div>
    <div class="col-4"><div class="card p-3 text-center"><div class="text-muted-2 small">Net</div><div class="fw-bold fs-5 ${tInc - tExp >= 0 ? 'text-success' : 'text-danger'}">${ST.fmt(tInc - tExp)}</div></div></div>
  </div>
  <div class="row g-3 mb-4">
    <div class="col-12 col-lg-5"><div class="card p-3 p-md-4 h-100"><h2 class="h6 mb-3">Category breakdown</h2>
      ${ids.length ? '<div class="chart-box sm"><canvas id="chRC" aria-label="Category breakdown chart" role="img"></canvas></div>'
        : '<div class="empty-state"><i class="bi bi-pie-chart"></i><p>No expenses in this period.</p></div>'}</div></div>
    <div class="col-12 col-lg-7"><div class="card p-3 p-md-4 h-100"><h2 class="h6 mb-3">Spending trend</h2>
      ${tx.length ? '<div class="chart-box sm"><canvas id="chRT" aria-label="Spending trend chart" role="img"></canvas></div>'
        : '<div class="empty-state"><i class="bi bi-graph-up"></i><p>No data in this period.</p></div>'}</div></div>
  </div>
  <div class="card p-3 p-md-4"><h2 class="h6 mb-3">Top spending categories</h2>
    ${ids.length ? `<div class="table-wrap"><table class="table table-sm align-middle mb-0">
      <thead><tr><th>#</th><th>Category</th><th class="text-end">Spent</th><th class="text-end">Share</th></tr></thead>
      <tbody>${ids.slice(0,8).map((cid, i) => { const c = ST.cat(cid); return `<tr>
        <td>${i + 1}</td>
        <td><span class="icon-chip me-1" style="width:28px;height:28px;font-size:.8rem;background:${c.color}22;color:${c.color}"><i class="bi ${c.icon}"></i></span>${ST.esc(c.name)}</td>
        <td class="text-end fw-bold">${ST.fmt(byCat[cid])}</td>
        <td class="text-end">${tExp ? Math.round(byCat[cid] / tExp * 100) : 0}%</td></tr>`; }).join('')}
      </tbody></table></div>`
    : '<div class="empty-state py-4"><i class="bi bi-inbox"></i><p class="mb-0">Nothing to rank yet \u2014 record some expenses.</p></div>'}
  </div>`;

  root.querySelector('#repPeriod').addEventListener('change', e => { ST._repPeriod = e.target.value; ST.render(); });

  if (ids.length){
    ST.makeChart('chRC', { type:'doughnut',
      data:{ labels: ids.map(ST.catName), datasets:[{ data: ids.map(i => byCat[i]), backgroundColor: ids.map(i => ST.cat(i).color), borderWidth:0 }]},
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' } } } });
  }
  if (tx.length){
    const daily = period === 'year' || period === 'all';
    const buckets = {};
    tx.forEach(t => { const k = daily ? t.date.slice(0,7) : t.date; buckets[k] = buckets[k] || { e:0, i:0 };
      if (t.kind === 'expense') buckets[k].e += t.amount; else buckets[k].i += t.amount; });
    const keys = Object.keys(buckets).sort();
    ST.makeChart('chRT', { type:'line',
      data:{ labels: keys, datasets:[
        { label:'Expenses', data: keys.map(k => buckets[k].e), borderColor:'#8b5cf6', backgroundColor:'rgba(139,92,246,.15)', fill:true, tension:.35, pointRadius:2 },
        { label:'Income', data: keys.map(k => buckets[k].i), borderColor:'#22c55e', backgroundColor:'rgba(34,197,94,.12)', fill:true, tension:.35, pointRadius:2 }]},
      options:{ responsive:true, maintainAspectRatio:false, scales:{ y:{ beginAtZero:true } } } });
  }

  root.querySelector('#expCsv').addEventListener('click', () => {
    const rows = [['Date','Type','Category','Detail','Method','Amount']];
    tx.forEach(t => rows.push([t.date, t.kind, ST.catName(t.catId),
      t.kind === 'income' ? (t.source || '') : (t.notes || ''), t.method || '',
      (t.kind === 'income' ? '' : '-') + t.amount.toFixed(2)]));
    const csv = rows.map(rw => rw.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    ST.download('spendtrack-report-' + period + '.csv', csv, 'text/csv');
    ST.toast('CSV report downloaded.', 'success');
  });
  root.querySelector('#expPdf').addEventListener('click', () => {
    const doc = new window.jspdf.jsPDF();
    doc.setFontSize(16); doc.text('SpendTrack Report', 14, 16);
    doc.setFontSize(10);
    doc.text('Period: ' + r.label, 14, 24);
    doc.text('Income: ' + ST.fmt(tInc) + '   Expenses: ' + ST.fmt(tExp) + '   Net: ' + ST.fmt(tInc - tExp), 14, 30);
    let y = 40;
    doc.text('Top categories:', 14, y);
    ids.slice(0,5).forEach((cid, i) => { y += 6; doc.text((i + 1) + '. ' + ST.catName(cid) + ' - ' + ST.fmt(byCat[cid]), 18, y); });
    y += 10; doc.text('Transactions:', 14, y);
    tx.slice(0, 38).forEach(t => {
      y += 6; if (y > 280){ doc.addPage(); y = 20; }
      doc.text(t.date + '  ' + t.kind + '  ' + ST.catName(t.catId) + '  ' + (t.kind === 'income' ? '+' : '-') + ST.fmt(t.amount), 18, y);
    });
    doc.save('spendtrack-report-' + period + '.pdf');
    ST.toast('PDF report downloaded.', 'success');
  });
};

/* ---------- INSIGHTS ---------- */
ST.pages.insights = function(root){
  const d = ST._d;
  const mk = ST.monthKey(), prevMk = (() => {
    const dt = new Date(); dt.setMonth(dt.getMonth() - 1); return dt.toISOString().slice(0,7);
  })();
  const exp = ST.monthExpenses(mk), inc = ST.monthIncome(mk);
  const tExp = ST.sum(exp), tInc = ST.sum(inc);
  const out = [];

  /* average daily spend */
  const day = new Date().getDate();
  if (tExp > 0) out.push({ icon:'bi-calendar-day', tone:'primary', title:'Average daily spend',
    text:'You are spending about ' + ST.fmt(tExp / day) + ' per day this month. At this pace the month ends near ' + ST.fmt(tExp / day * 30) + '.' });

  /* top categories */
  const byCat = {};
  exp.forEach(e => { byCat[e.catId] = (byCat[e.catId] || 0) + e.amount; });
  const top = Object.keys(byCat).sort((a,z) => byCat[z] - byCat[a]).slice(0,3);
  top.forEach(cid => out.push({ icon:'bi-graph-up-arrow', tone:'primary', title:'Top spend: ' + ST.catName(cid),
    text: ST.catName(cid) + ' took ' + (tExp ? Math.round(byCat[cid] / tExp * 100) : 0) + '% of this month\u2019s spending (' + ST.fmt(byCat[cid]) + ' of ' + ST.fmt(tExp) + ').' }));

  /* month-over-month category change */
  const prev = ST.monthExpenses(prevMk);
  Object.keys(byCat).forEach(cid => {
    const p = ST.sum(prev.filter(e => e.catId === cid));
    if (p > 0 && byCat[cid] > p * 1.2){
      out.push({ icon:'bi-arrow-up-right', tone:'danger', title: ST.catName(cid) + ' up ' + Math.round((byCat[cid] / p - 1) * 100) + '% vs last month',
        text:'You spent ' + ST.fmt(byCat[cid]) + ' this month vs ' + ST.fmt(p) + ' last month in ' + ST.catName(cid) + '. Consider a category limit to keep it in check.' });
    }
  });

  /* budget overruns */
  const b = ST.budgetFor(mk);
  if (b.overall && tExp > b.overall)
    out.push({ icon:'bi-exclamation-triangle', tone:'danger', title:'Over your monthly budget',
      text:'You have exceeded your ' + ST.fmt(b.overall) + ' budget by ' + ST.fmt(tExp - b.overall) + '. Trim the largest category or raise the budget consciously.' });
  Object.keys(b.limits).forEach(cid => {
    const sp = byCat[cid] || 0;
    if (b.limits[cid] && sp > b.limits[cid])
      out.push({ icon:'bi-exclamation-circle', tone:'danger', title: ST.catName(cid) + ' over its limit',
        text: ST.catName(cid) + ' is ' + ST.fmt(sp - b.limits[cid]) + ' over its ' + ST.fmt(b.limits[cid]) + ' limit this month.' });
  });

  /* savings rate */
  if (tInc > 0){
    const rate = Math.round((tInc - tExp) / tInc * 100);
    out.push({ icon:'bi-piggy-bank', tone: rate >= 20 ? 'success' : 'amber', title:'Savings rate: ' + rate + '%',
      text: rate >= 20 ? 'Nice \u2014 you keep ' + rate + '% of your income. Aim for 20% or more each month.'
        : 'You keep only ' + rate + '% of your income this month. Try moving a fixed amount to a savings goal on payday.' });
  }

  /* concrete suggestions */
  if (top.length) out.push({ icon:'bi-lightbulb', tone:'primary', title:'Saving suggestion',
    text:'Cutting ' + ST.catName(top[0]) + ' spending by 15% would free about ' + ST.fmt(byCat[top[0]] * 0.15) + ' this month \u2014 enough for a meaningful contribution to ' + (d.goals[0] ? '\u201C' + ST.esc(d.goals[0].name) + '\u201D' : 'a savings goal') + '.' });
  const subs = d.recurring.filter(r => r.freq === 'monthly');
  if (subs.length) out.push({ icon:'bi-repeat', tone:'amber', title:'Recurring load',
    text:'Your monthly bills and subscriptions add up to ' + ST.fmt(ST.sum(subs)) + '. Reviewing one unused subscription could save ' + ST.fmt(ST.sum(subs) * 0.1) + '+ per month.' });

  root.innerHTML = `
  <div class="mb-4"><h1 class="page-title mb-0">Financial Insights</h1>
    <p class="text-muted-2 small mb-0">Rule-based analysis of your real records for ${new Date().toLocaleDateString(undefined,{month:'long', year:'numeric'})}.</p></div>
  ${out.length ? `<div class="row g-3">${out.map(o => `
    <div class="col-12 col-md-6 col-xl-4"><div class="card p-4 soft-card h-100">
      <span class="icon-chip mb-2" style="background:var(--st-primary-soft);color:var(--st-primary)"><i class="bi ${o.icon}"></i></span>
      <h2 class="h6">${ST.esc(o.title)}</h2>
      <p class="small text-muted-2 mb-0">${ST.esc(o.text)}</p>
    </div></div>`).join('')}</div>`
  : `<div class="card"><div class="empty-state"><i class="bi bi-lightbulb"></i>
      <p class="mb-2">Not enough data yet for insights.</p>
      <p class="small mb-0">Record some expenses and income this month, then come back.</p></div></div>`}`;
};

/* ---------- CALENDAR ---------- */
ST.pages.calendar = function(root){
  const d = ST._d;
  const entriesFor = ds => ({
    exp: d.expenses.filter(e => e.date === ds),
    inc: d.income.filter(i => i.date === ds),
    bills: d.recurring.filter(r => r.nextDue === ds)
  });
  const render = () => {
    const mk = ST._calMonth || ST.monthKey();
    const [y, m] = mk.split('-').map(Number);
    const lead = new Date(y, m - 1, 1).getDay();
    const dim = new Date(y, m, 0).getDate();
    const dimPrev = new Date(y, m - 1, 0).getDate();
    const cells = [];
    for (let i = lead - 1; i >= 0; i--) cells.push({ n: dimPrev - i, other:true });
    for (let i = 1; i <= dim; i++) cells.push({ n:i, ds: mk + '-' + String(i).padStart(2,'0') });
    while (cells.length % 7) cells.push({ n: cells.length - lead - dim + 1, other:true });
    const mExp = ST.sum(d.expenses.filter(e => e.date.slice(0,7) === mk));
    const mInc = ST.sum(d.income.filter(i => i.date.slice(0,7) === mk));
    const today = ST.today();

    root.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div><h1 class="page-title mb-0">Financial Calendar</h1>
        <p class="text-muted-2 small mb-0">Expenses, income and bill due dates at a glance.</p></div>
      <div class="d-flex align-items-center gap-2">
        <button class="btn btn-sm btn-outline-primary" id="calPrev" aria-label="Previous month"><i class="bi bi-chevron-left"></i></button>
        <strong>${new Date(mk + '-01').toLocaleDateString(undefined,{month:'long', year:'numeric'})}</strong>
        <button class="btn btn-sm btn-outline-primary" id="calNext" aria-label="Next month"><i class="bi bi-chevron-right"></i></button>
      </div></div>
    <div class="row g-3 mb-3">
      <div class="col-6 col-md-3"><div class="card p-3 text-center"><div class="text-muted-2 small">Month expenses</div><div class="fw-bold text-danger">${ST.fmt(mExp)}</div></div></div>
      <div class="col-6 col-md-3"><div class="card p-3 text-center"><div class="text-muted-2 small">Month income</div><div class="fw-bold text-success">${ST.fmt(mInc)}</div></div></div>
      <div class="col-6 col-md-3"><div class="card p-3 text-center"><div class="text-muted-2 small">Bills due</div><div class="fw-bold">${d.recurring.filter(r => r.nextDue.slice(0,7) === mk).length}</div></div></div>
      <div class="col-6 col-md-3"><div class="card p-3 text-center"><div class="text-muted-2 small">Net</div><div class="fw-bold ${mInc - mExp >= 0 ? 'text-success' : 'text-danger'}">${ST.fmt(mInc - mExp)}</div></div></div>
    </div>
    <div class="card p-3 p-md-4">
      <div class="cal-grid mb-2">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(dw => `<div class="cal-dow">${dw}</div>`).join('')}</div>
      <div class="cal-grid">
        ${cells.map(c => {
          if (c.other) return `<div class="cal-day other" aria-hidden="true"><span class="d-num">${c.n}</span></div>`;
          const en = entriesFor(c.ds);
          const dots = [];
          if (en.exp.length) dots.push('<span class="cal-dot" style="background:#ef4444"></span>');
          if (en.inc.length) dots.push('<span class="cal-dot" style="background:#22c55e"></span>');
          if (en.bills.length) dots.push('<span class="cal-dot" style="background:#f59e0b"></span>');
          return `<button type="button" class="cal-day ${c.ds === today ? 'today' : ''}" data-day="${c.ds}" aria-label="${c.ds}: ${en.exp.length} expenses, ${en.inc.length} income, ${en.bills.length} bills">
            <span class="d-num">${c.n}</span>
            <span class="cal-entries d-flex gap-1 mt-1">${dots.join('')}</span></button>`;
        }).join('')}
      </div>
      <div class="small text-muted-2 mt-3">
        <span class="cal-dot me-1" style="background:#ef4444"></span>Expense
        <span class="cal-dot ms-3 me-1" style="background:#22c55e"></span>Income
        <span class="cal-dot ms-3 me-1" style="background:#f59e0b"></span>Bill due
      </div>
    </div>`;

    root.querySelector('#calPrev').addEventListener('click', () => {
      const dt = new Date(mk + '-01'); dt.setMonth(dt.getMonth() - 1);
      ST._calMonth = dt.toISOString().slice(0,7); render();
    });
    root.querySelector('#calNext').addEventListener('click', () => {
      const dt = new Date(mk + '-01'); dt.setMonth(dt.getMonth() + 1);
      ST._calMonth = dt.toISOString().slice(0,7); render();
    });
    root.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => {
      const en = entriesFor(b.dataset.day);
      const rows = [];
      en.inc.forEach(i => rows.push('<div class="d-flex justify-content-between py-1 border-bottom"><span><span class="badge-soft green me-1">income</span>' + ST.esc(i.source || ST.catName(i.catId)) + '</span><span class="fw-bold text-success">+' + ST.fmt(i.amount) + '</span></div>'));
      en.exp.forEach(e => rows.push('<div class="d-flex justify-content-between py-1 border-bottom"><span><span class="badge-soft red me-1">expense</span>' + ST.esc(e.notes || ST.catName(e.catId)) + '</span><span class="fw-bold text-danger">\u2212' + ST.fmt(e.amount) + '</span></div>'));
      en.bills.forEach(r => rows.push('<div class="d-flex justify-content-between py-1 border-bottom"><span><span class="badge-soft amber me-1">bill</span>' + ST.esc(r.name) + '</span><span class="fw-bold">' + ST.fmt(r.amount) + '</span></div>'));
      ST.infoModal('Entries on ' + b.dataset.day,
        rows.length ? rows.join('') : '<p class="text-muted-2 small mb-0">No entries on this day.</p>');
    }));
  };
  render();
};