/* Landing, Login, Register */
ST.pages = ST.pages || {};

ST.pages.landing = function(root){
  root.innerHTML = `
  <div class="hero text-center px-3 pt-5 pb-5">
    <div class="container" style="max-width:960px">
      <span class="badge-soft mb-3 d-inline-block bg-transparent border border-light text-white">\u2605 Free forever \u2014 no card required</span>
      <h1>Know where every <span style="color:#c4b5fd">dollar</span> goes, every month</h1>
      <p class="lead-text mx-auto mt-3 mb-4">SpendTrack is a smart monthly expense tracker that turns your income and spending into clear budgets, savings goals, bill reminders and financial insights \u2014 all in one calm dashboard.</p>
      <a class="btn btn-light btn-lg fw-bold px-4 me-2 mb-2" href="#/register">Create free account <i class="bi bi-arrow-right ms-1"></i></a>
      <a class="btn btn-outline-light btn-lg px-4 mb-2" href="#/login">I already have one</a>
      <div class="row g-3 mt-4 justify-content-center">
        <div class="col-6 col-md-3"><div class="stat-chip"><div class="fw-bold fs-5">7</div><small>expense categories seeded</small></div></div>
        <div class="col-6 col-md-3"><div class="stat-chip"><div class="fw-bold fs-5">CSV + PDF</div><small>report exports</small></div></div>
        <div class="col-6 col-md-3"><div class="stat-chip"><div class="fw-bold fs-5">100%</div><small>private, user-scoped data</small></div></div>
        <div class="col-6 col-md-3"><div class="stat-chip"><div class="fw-bold fs-5">Dark mode</div><small>and full mobile support</small></div></div>
      </div>
    </div>
  </div>
  <section class="container py-5" style="max-width:1080px">
    <h2 class="text-center mb-1">Everything a personal finance app should do</h2>
    <p class="text-center text-muted-2 mb-4">Built for real monthly budgeting \u2014 not just a list of numbers.</p>
    <div class="row g-4" id="featGrid"></div>
  </section>
  <section class="container pb-5" style="max-width:960px">
    <h2 class="text-center mb-4">How it works</h2>
    <div class="row g-4 text-center">
      <div class="col-md-4"><div class="card feature-tile p-4"><span class="icon-chip bg-primary text-white mb-3 mx-auto"><i class="bi bi-1-circle"></i></span><h3 class="h6">1. Record</h3><p class="text-muted-2 small mb-0">Log expenses and income in seconds \u2014 category, amount, date, payment method.</p></div></div>
      <div class="col-md-4"><div class="card feature-tile p-4"><span class="icon-chip bg-primary text-white mb-3 mx-auto"><i class="bi bi-2-circle"></i></span><h3 class="h6">2. Budget</h3><p class="text-muted-2 small mb-0">Set an overall monthly budget and per-category limits with live progress bars.</p></div></div>
      <div class="col-md-4"><div class="card feature-tile p-4"><span class="icon-chip bg-primary text-white mb-3 mx-auto"><i class="bi bi-3-circle"></i></span><h3 class="h6">3. Improve</h3><p class="text-muted-2 small mb-0">Get reports, trend charts and rule-based insights with concrete saving tips.</p></div></div>
    </div>
    <div class="text-center mt-5">
      <h2 class="h4">Start tracking in under a minute</h2>
      <p class="text-muted-2">No credit card. No ads. Your data stays yours.</p>
      <a href="#/register" class="btn btn-primary btn-lg px-4">Get started free</a>
    </div>
  </section>
  <footer class="border-top py-4 text-center text-muted-2 small">
    <p class="mb-1">\u00A9 ${new Date().getFullYear()} SpendTrack \u2014 expense tracker, budgeting &amp; savings goals.</p>
    <p class="mb-0">Preview mode stores data in this browser only.</p>
  </footer>`;
  const feats = [
    ['bi-graph-up-arrow','Dashboard','Monthly income, expenses, balance and savings at a glance with interactive charts.'],
    ['bi-credit-card-2-front','Expenses &amp; Income','Full CRUD with categories, payment methods, search, filters and pagination.'],
    ['bi-pie-chart','Budgets','Overall and per-category monthly limits with over-budget warnings.'],
    ['bi-piggy-bank','Savings Goals','Target amounts, deadlines, contributions and progress rings.'],
    ['bi-calendar-check','Bills &amp; Calendar','Recurring bills with due dates, mark-as-paid and a financial calendar.'],
    ['bi-lightbulb','Smart Insights','Rule-based analysis of your real data with concrete saving suggestions.']
  ];
  root.querySelector('#featGrid').innerHTML = feats.map(f => `
    <div class="col-md-6 col-lg-4"><div class="card feature-tile p-4">
      <span class="icon-chip mb-3" style="background:var(--st-primary-soft);color:var(--st-primary)"><i class="bi ${f[0]}"></i></span>
      <h3 class="h6">${f[1]}</h3><p class="text-muted-2 small mb-0">${f[2]}</p>
    </div></div>`).join('');
};

ST.authForm = function(root, mode){
  const isLogin = mode === 'login';
  root.innerHTML = `
  <div class="row justify-content-center align-items-center" style="min-height:78vh">
    <div class="col-11 col-sm-9 col-md-7 col-lg-5 col-xl-4">
      <div class="card p-4 p-md-5 soft-card">
        <div class="text-center mb-4">
          <span class="brand-mark mb-2" style="width:52px;height:52px;font-size:1.5rem"><i class="bi bi-wallet2"></i></span>
          <h1 class="h4 mb-1">${isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p class="text-muted-2 small mb-0">${isLogin ? 'Log in to your SpendTrack dashboard.' : 'Start tracking expenses and budgets for free.'}</p>
        </div>
        <form id="authForm" novalidate>
          ${isLogin ? '' : `<div class="mb-3"><label class="form-label" for="fName">Full name</label>
            <input class="form-control" id="fName" required autocomplete="name">
            <div class="invalid-feedback">Please enter your name.</div></div>`}
          <div class="mb-3"><label class="form-label" for="fEmail">Email</label>
            <input type="email" class="form-control" id="fEmail" required autocomplete="email">
            <div class="invalid-feedback">Enter a valid email address.</div></div>
          <div class="mb-3"><label class="form-label" for="fPass">Password</label>
            <input type="password" class="form-control" id="fPass" required minlength="6" autocomplete="${isLogin ? 'current-password' : 'new-password'}">
            <div class="invalid-feedback">Password must be at least 6 characters.</div></div>
          <div class="alert alert-danger py-2 small d-none" id="authErr" role="alert"></div>
          <button class="btn btn-primary w-100 py-2" type="submit">${isLogin ? 'Log in' : 'Create account'}</button>
        </form>
        <p class="text-center small mt-3 mb-0">
          ${isLogin ? 'New here? <a href="#/register">Create an account</a>' : 'Already registered? <a href="#/login">Log in</a>'}
        </p>
      </div>
    </div>
  </div>`;
  root.querySelector('#authForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, err = root.querySelector('#authErr');
    f.classList.add('was-validated');
    if (!f.checkValidity()) return;
    const email = f.querySelector('#fEmail').value.trim().toLowerCase();
    const pass = f.querySelector('#fPass').value;
    let error;
    if (isLogin) error = ST.authenticate(email, pass);
    else error = ST.register(f.querySelector('#fName').value.trim(), email, pass);
    if (error){ err.textContent = error; err.classList.remove('d-none'); return; }
    ST.open(); ST.toast(isLogin ? 'Welcome back!' : 'Account created. Welcome to SpendTrack!', 'success');
    location.hash = '#/dashboard';
  });
};
ST.pages.login = r => ST.authForm(r, true);
ST.pages.register = r => ST.authForm(r, false);