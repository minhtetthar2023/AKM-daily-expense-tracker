// js/dashboard.js
// Fetch totals (daily/weekly/monthly/yearly) and render small recent list.
// Uses EXP.fetchRecent + EXP.fetchAllExpenses

if (location.pathname.endsWith("/dashboard.html")) {
  const totalToday = document.getElementById("total-today");
  const totalWeek = document.getElementById("total-week");
  const totalMonth = document.getElementById("total-month");
  const totalYear = document.getElementById("total-year");
  const recentList = document.getElementById("recent-list");

  async function formatAmount(a,c){ return `${getCurrencySymbol(c)} ${a}`; }
  function getCurrencySymbol(c){ return {MMK:"Ks",USD:"$",THB:"฿",SGD:"S$",EUR:"€"}[c] || c; }

  async function update() {
    const all = await EXP.fetchAllExpenses();
    const now = new Date();
    let tToday=0,tWeek=0,tMonth=0,tYear=0;
    const categories = {};
    const monthlySums = {};

    all.forEach(e => {
      const d = e.date.toDate();
      // Year
      if (d.getFullYear() === now.getFullYear()) tYear += e.amount;
      // Month
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) tMonth += e.amount;
      // Week (ISO-week approx: 7-day range)
      const oneJan = new Date(now.getFullYear(),0,1);
      const nowWeek = Math.ceil( ((now - oneJan) / 86400000 + oneJan.getDay()+1) / 7 );
      const eWeek = Math.ceil( ((d - oneJan) / 86400000 + oneJan.getDay()+1) / 7 );
      if (eWeek === nowWeek && d.getFullYear() === now.getFullYear()) tWeek += e.amount;
      // Today
      if (d.toDateString() === now.toDateString()) tToday += e.amount;

      // categories for pie
      if (!categories[e.category]) categories[e.category] = 0;
      categories[e.category] += e.amount;

      // monthly sums
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
      monthlySums[key] = (monthlySums[key] || 0) + e.amount;
    });

    totalToday.innerText = `${getCurrencySymbol("MMK")} ${tToday.toFixed(2)}`;
    totalWeek.innerText = `${getCurrencySymbol("MMK")} ${tWeek.toFixed(2)}`;
    totalMonth.innerText = `${getCurrencySymbol("MMK")} ${tMonth.toFixed(2)}`;
    totalYear.innerText = `${getCurrencySymbol("MMK")} ${tYear.toFixed(2)}`;

    // recent
    const recent = await EXP.fetchRecent(8);
    recentList.innerHTML = "";
    recent.forEach(r => {
      const li = document.createElement("li");
      li.innerHTML = `<div>
        <strong>${r.category}</strong>
        <div class="meta">${r.note || ""}</div>
      </div>
      <div>
        <div>${getCurrencySymbol(r.currency)} ${r.amount}</div>
        <div class="meta">${r.date.toDate().toLocaleDateString()}</div>
      </div>`;
      recentList.appendChild(li);
    });

    // Build charts via window.Charting
    if (window.Charting) {
      // category pie
      Charting.renderPie("category-pie", categories);
      // monthly bar
      Charting.renderBarFromMap("monthly-bar", monthlySums);
    }
  }

  // initialize
  auth.onAuthStateChanged(u => u && update());
}