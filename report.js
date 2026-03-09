// js/report.js
// Generate reports and exports using EXP.fetchAllExpenses and Charting.
// Includes CSV export and simple summary.

if (location.pathname.endsWith("/reports.html")) {
  const from = document.getElementById("report-from");
  const to = document.getElementById("report-to");
  const generate = document.getElementById("generate-report");
  const download = document.getElementById("download-pdf");
  const summary = document.getElementById("report-summary");

  function monthKey(m) {
    const d = new Date(m + "-01");
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
  }

  generate.addEventListener("click", async () => {
    const all = await EXP.fetchAllExpenses();
    const f = from.value ? monthKey(from.value) : null;
    const t = to.value ? monthKey(to.value) : null;

    // Filter by month range if provided
    const filtered = all.filter(e => {
      const k = `${e.date.toDate().getFullYear()}-${String(e.date.toDate().getMonth()+1).padStart(2,"0")}`;
      if (f && k < f) return false;
      if (t && k > t) return false;
      return true;
    });

    // Build category totals and monthly totals
    const catTotals = {};
    const monthTotals = {};
    let total = 0;
    filtered.forEach(e => {
      catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
      const k = `${e.date.toDate().getFullYear()}-${String(e.date.toDate().getMonth()+1).padStart(2,"0")}`;
      monthTotals[k] = (monthTotals[k] || 0) + e.amount;
      total += e.amount;
    });

    // Render charts
    Charting.renderPie("report-pie", catTotals);
    Charting.renderBarFromMap("report-bar", monthTotals);

    // summary
    const topCats = Object.entries(catTotals).sort((a,b)=>b[1]-a[1]).slice(0,5);
    summary.innerHTML = `<p>Total: ${total}</p><h4>Top Categories</h4><ul>${topCats.map(x=>`<li>${x[0]}: ${x[1]}</li>`).join("")}</ul>`;
  });

  download.addEventListener("click", async () => {
    const all = await EXP.fetchAllExpenses();
    const csvRows = [`"date","category","note","amount","currency"`];
    all.forEach(e => {
      const d = e.date.toDate().toISOString().split("T")[0];
      csvRows.push(`"${d}","${e.category}","${(e.note||"").replace(/"/g,'""')}","${e.amount}","${e.currency||"MMK"}"`);
    });
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `report_${Date.now()}.csv`; a.click(); URL.revokeObjectURL(url);
  });
}