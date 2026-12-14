/* Notifications and Settings */
ST.pages = ST.pages || {};

/* ---------- NOTIFICATIONS ---------- */
ST.pages.notifications = function(root){
  const d = ST._d;
  const render = () => {
    const list = d.notifications;
    const icon = t => t === 'budget' ? 'bi-sliders' : t === 'bill' ? 'bi-receipt' : 'bi-piggy-bank';
    root.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div><h1 class="page-title mb-0">Notifications</h1>
        <p class="text-muted-2 small mb-0">${list.filter(x => !x.read).length} unread of ${list.length} total</p></div>
      <div class="d-flex gap-2">
        <button class="btn btn-sm btn-outline-primary" id="markAll" ${list.length ? '' : 'disabled'}><i class="bi bi-check2-all me-1"></i>Mark all read</button>
        <button class="btn btn-sm btn-outline-danger" id="clearAll" ${list.length ? '' : 'disabled'}><i class="bi bi-trash me-1"></i>Clear all</button>
      </div></div>
    ${list.length ? list.map(nt => `
      <div class="card p-3 mb-2 notif-item ${nt.read ? '' : 'unread'}">
        <div class="d-flex align-items-start gap-3">
          <span class="icon-chip" style="background:var(--st-primary-soft);color:var(--st-primary)"><i class="bi ${icon(nt.type)}"></i></span>
          <div class="flex-grow-1 min-vw-0">
            <div class="fw-semibold">${ST.esc(nt.title)}</div>
            <div class="small text-muted-2">${ST.esc(nt.msg)}</div>
            <div class="small text-muted-2 mt-1">${new Date(nt.date).toLocaleString()}</div>
          </div>
          <div class="text-nowrap">
            <button class="btn btn-sm btn-icon" data-toggle="${nt.id}" aria-label="${nt.read ? 'Mark unread' : 'Mark read'}"><i class="bi ${nt.read ? 'bi-envelope' : 'bi-envelope-open'}"></i></button>
            <button class="btn btn-sm btn-icon text-danger" data-del="${nt.id}" aria-label="Delete notification"><i class="bi bi-trash"></i></button>
          </div>
        </div>
      </div>`).join('')`
    : `<div class="card"><div class="empty-state"><i class="bi bi-bell-slash"></i>
        <p class="mb-0">No notifications yet. Alerts appear when budgets hit 80/100%, bills come due, or savings milestones are reached.</p></div></div>`}`;

    const ma = root.querySelector('#markAll');
    if (ma) ma.addEventListener('click', () => {
      d.notifications.forEach(nt => { nt.read = true; });
      ST.save(); ST.toast('All notifications marked as read.', 'success'); ST.render();
    });
    const ca = root.querySelector('#clearAll');
    if (ca) ca.addEventListener('click', () => ST.confirm('Delete all notifications?', () => {
      d.notifications = []; ST.save(); ST.toast('Notifications cleared.', 'success'); ST.render();
    }));
    root.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
      const nt = d.notifications.find(x => x.id === b.dataset.toggle);
      if (nt){ nt.read = !nt.read; ST.save(); render(); }
    }));
    root.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      d.notifications = d.notifications.filter(x => x.id !== b.dataset.del);
      ST.save(); render();
    }));
  };
  render();
};

/* ---------- SETTINGS ---------- */
ST.pages.settings = function(root){
  const u = ST.current(), d = ST._d;
  root.innerHTML = `
  <div class="mb-4"><h1 class="page-title mb-0">Profile &amp; Settings</h1>
    <p class="text-muted-2 small mb-0">Manage your account, currency, theme and notifications.</p></div>
  <div class="row g-3">
    <div class="col-12 col-lg-6">
      <div class="card p-4 h-100">
        <h2 class="h6 mb-3">Profile</h2>
        <div class="mb-3"><label class="form-label" for="sName">Full name</label>
          <input class="form-control" id="sName" value="${ST.esc(u.name)}"></div>
        <div class="mb-3"><label class="form-label" for="sEmail">Email (login)</label>
          <input class="form-control" id="sEmail" value="${ST.esc(u.email)}" disabled></div>
        <div class="mb-3"><label class="form-label" for="sCur">Currency</label>
          <select class="form-select" id="sCur">${Object.keys(ST.CURRENCIES).map(c =>
            `<option ${u.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
          <div class="form-text">Applies to every amount in the app.</div></div>
        <button class="btn btn-primary btn-sm" id="saveProfile">Save profile</button>
      </div>
    </div>
    <div class="col-12 col-lg-6">
      <div class="card p-4 h-100">
        <h2 class="h6 mb-3">Change password</h2>
        <div class="mb-3"><label class="form-label" for="pCur">Current password</label>
          <input type="password" class="form-control" id="pCur" autocomplete="current-password"></div>
        <div class="mb-3"><label class="form-label" for="pNew">New password (min 6 chars)</label>
          <input type="password" class="form-control" id="pNew" minlength="6" autocomplete="new-password"></div>
        <div class="mb-3"><label class="form-label" for="pNew2">Repeat new password</label>
          <input type="password" class="form-control" id="pNew2" autocomplete="new-password"></div>
        <button class="btn btn-primary btn-sm" id="savePass">Update password</button>
      </div>
    </div>
    <div class="col-12 col-lg-6">
      <div class="card p-4 h-100">
        <h2 class="h6 mb-3">Appearance</h2>
        <div class="d-flex gap-2">
          <button class="btn btn-outline-primary btn-sm flex-grow-1" id="thLight"><i class="bi bi-sun me-1"></i>Light</button>
          <button class="btn btn-outline-primary btn-sm flex-grow-1" id="thDark"><i class="bi bi-moon-stars me-1"></i>Dark</button>
        </div>
        <h2 class="h6 mt-4 mb-2">Notification preferences</h2>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="npBudget" ${u.notifPrefs && u.notifPrefs.budget ? 'checked' : ''}><label class="form-check-label small" for="npBudget">Budget threshold alerts (80% / 100%)</label></div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="npBills" ${u.notifPrefs && u.notifPrefs.bills ? 'checked' : ''}><label class="form-check-label small" for="npBills">Upcoming bill reminders</label></div>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="npSav" ${u.notifPrefs && u.notifPrefs.savings ? 'checked' : ''}><label class="form-check-label small" for="npSav">Savings goal milestones</label></div>
      </div>
    </div>
    <div class="col-12 col-lg-6">
      <div class="card p-4 h-100">
        <h2 class="h6 mb-2">Data</h2>
        <p class="small text-muted-2">Preview mode stores everything in this browser only. Demo data is clearly labelled sample data you can remove at any time.</p>
        <div class="d-flex gap-2 flex-wrap">
          <button class="btn btn-outline-primary btn-sm" id="loadDemo"><i class="bi bi-magic me-1"></i>Load demo data</button>
          <button class="btn btn-outline-danger btn-sm" id="wipeData"><i class="bi bi-eraser me-1"></i>Clear all my data</button>
        </div>
      </div>
    </div>
  </div>`;

  root.querySelector('#saveProfile').addEventListener('click', () => {
    const name = root.querySelector('#sName').value.trim();
    if (!name){ ST.toast('Name cannot be empty.', 'danger'); return; }
    u.name = name;
    u.currency = root.querySelector('#sCur').value;
    d.settings.currency = u.currency;
    const users = ST.users(); users[u.email] = u; ST.saveUsers(users);
    ST.save(); ST.toast('Profile saved.', 'success'); ST.render();
  });

  root.querySelector('#savePass').addEventListener('click', () => {
    const cur = root.querySelector('#pCur').value, n1 = root.querySelector('#pNew').value, n2 = root.querySelector('#pNew2').value;
    if (ST.hash(cur) !== u.pass){ ST.toast('Current password is incorrect.', 'danger'); return; }
    if (n1.length < 6){ ST.toast('New password must be at least 6 characters.', 'danger'); return; }
    if (n1 !== n2){ ST.toast('New passwords do not match.', 'danger'); return; }
    u.pass = ST.hash(n1);
    const users = ST.users(); users[u.email] = u; ST.saveUsers(users);
    ST.toast('Password updated.', 'success');
  });

  root.querySelector('#thLight').addEventListener('click', () => ST.applyTheme('light'));
  root.querySelector('#thDark').addEventListener('click', () => ST.applyTheme('dark'));

  [['npBudget','budget'],['npBills','bills'],['npSav','savings']].forEach(([id, key]) => {
    root.querySelector('#' + id).addEventListener('change', e => {
      u.notifPrefs = u.notifPrefs || { budget:true, bills:true, savings:true };
      u.notifPrefs[key] = e.target.checked;
      const users = ST.users(); users[u.email] = u; ST.saveUsers(users);
      ST.toast('Notification preference saved.', 'success');
    });
  });

  root.querySelector('#loadDemo').addEventListener('click', () => ST.confirm('Load labelled demo data? It mixes sample records with your data; you can clear everything afterwards.', () => {
    ST.loadDemo(); ST.runChecks(); ST.toast('Demo data loaded.', 'success'); ST.render();
  }));
  root.querySelector('#wipeData').addEventListener('click', () => ST.confirm('This deletes ALL your expenses, income, budgets, goals and bills. This cannot be undone. Continue?', () => {
    ST.clearDemo(); ST.toast('All data cleared.', 'success'); ST.render();
  }));
};