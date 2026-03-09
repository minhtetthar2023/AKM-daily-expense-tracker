// js/chart.js
// Wrapper for Chart.js charts used by dashboard and reports.

const Charting = (function(){
  let charts = {};

  function colors(n) {
    const palette = ['#4f46e5','#06b6d4','#fb7185','#f97316','#10b981','#a78bfa','#f59e0b','#3b82f6','#ef4444','#06b6d4'];
    const out = [];
    for(let i=0;i<n;i++) out.push(palette[i % palette.length]);
    return out;
  }

  function renderPie(canvasId, dataObj) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const labels = Object.keys(dataObj);
    const data = labels.map(k => dataObj[k]);
    const cfg = {
      type: 'pie',
      data: { labels, datasets: [{ data, backgroundColor: colors(labels.length) }]},
      options: { responsive:true, maintainAspectRatio:false }
    };
    if (charts[canvasId]) charts[canvasId].destroy();
    charts[canvasId] = new Chart(ctx, cfg);
  }

  function renderBarFromMap(canvasId, mapObj) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    const keys = Object.keys(mapObj).sort();
    const data = keys.map(k => mapObj[k]);
    const cfg = {
      type: 'bar',
      data: { labels: keys, datasets: [{ label: 'Amount', data, backgroundColor: colors(keys.length) }]},
      options: { responsive:true, maintainAspectRatio:false, scales:{ y:{ beginAtZero:true } } }
    };
    if (charts[canvasId]) charts[canvasId].destroy();
    charts[canvasId] = new Chart(ctx, cfg);
  }

  return { renderPie, renderBarFromMap };
})();

window.Charting = Charting;