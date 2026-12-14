/* Chart.js helpers: registry + theme-aware defaults. */
ST._charts = {};
ST.chartTheme = function(){
  const dark = document.documentElement.dataset.bsTheme === 'dark';
  Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
  Chart.defaults.color = dark ? '#a29dc0' : '#6b6784';
  Chart.defaults.borderColor = dark ? '#322c4d' : '#e6e2f2';
  return dark;
};
ST.makeChart = function(id, cfg){
  ST.dropChart(id);
  const el = document.getElementById(id); if (!el) return;
  ST.chartTheme();
  ST._charts[id] = new Chart(el, cfg);
};
ST.dropChart = function(id){ if (ST._charts[id]) { ST._charts[id].destroy(); delete ST._charts[id]; } };
ST.dropAllCharts = () => Object.keys(ST._charts).forEach(ST.dropChart);
ST.PALETTE = ['#6d28d9','#a78bfa','#f97316','#22c55e','#3b82f6','#ec4899','#eab308','#14b8a6','#ef4444','#06b6d4'];