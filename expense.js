// js/expense.js
// Expense CRUD, categories, and helper functions.
// Comments in မြန်မာ included.

const FB2 = window.__FB;
const auth2 = FB2?.auth;
const db2 = FB2?.db;
const storage2 = FB2?.storage;

// Utilities
const el = (id) => document.getElementById(id);
const currencySymbols = { MMK: "Ks", USD: "$", THB: "฿", SGD: "S$", EUR: "€" };

// Fetch and populate category list (merge user custom)
async function loadCategories() {
  const selectEls = document.querySelectorAll("#expense-category, #filter-category");
  selectEls.forEach(s => s.innerHTML = "");
  // Default categories
  const defaultCats = ["Shopping","Food","Transport","Bills","Salary","Investment","Gift","Education","Pet","Health","Other"];
  defaultCats.forEach(c => {
    const opt = document.createElement("option"); opt.value = c; opt.textContent = c; selectEls.forEach(s=>s.appendChild(opt.cloneNode(true)));
  });
  // load user categories from Firestore (optional)
  const user = auth.currentUser;
  if (!user) return;
  const uDoc = await db.collection("users").doc(user.uid).get();
  const data = uDoc.data() || {};
  if (data.customCategories && Array.isArray(data.customCategories)) {
    data.customCategories.forEach(c => selectEls.forEach(s => s.appendChild(new Option(c, c))));
  }
}

if (location.pathname.endsWith("/add-expense.html")) {
  // setup default date
  const today = new Date().toISOString().split("T")[0];
  el("expense-date").value = today;
  loadCategories();

  // Add category
  el("add-category").addEventListener("click", async (e) => {
    e.preventDefault();
    const val = el("new-category").value.trim();
    if (!val) return;
    const user = auth.currentUser;
    if (!user) return alert("Sign in first");
    const uRef = db.collection("users").doc(user.uid);
    await uRef.set({ customCategories: firebase.firestore.FieldValue.arrayUnion(val) }, { merge: true });
    await loadCategories();
    el("new-category").value = "";
  });

  // Submit expense
  el("expense-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const amt = parseFloat(el("expense-amount").value);
    const category = el("expense-category").value;
    const note = el("expense-note").value;
    const date = el("expense-date").value;
    const currency = el("expense-currency").value || "MMK";
    const file = el("expense-file").files[0];
    const editingId = el("editing-id").value || null;

    if (!amt || !date || !category) return alert("Enter amount, date, category");

    const user = auth.currentUser;
    if (!user) return alert("Sign in first");

    try {
      // If file exists upload
      let fileURL = "";
      if (file) {
        const ref = storage2.ref().child(`receipts/${user.uid}/${Date.now()}_${file.name}`);
        await ref.put(file);
        fileURL = await ref.getDownloadURL();
      }

      const payload = {
        amount: amt,
        category,
        note: note || "",
        date: firebase.firestore.Timestamp.fromDate(new Date(date)),
        currency,
        receipt: fileURL,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      const exRef = db.collection("users").doc(user.uid).collection("expenses");
      if (editingId) {
        await exRef.doc(editingId).update(payload);
        alert("Updated");
      } else {
        await exRef.add(payload);
        alert("Saved");
      }
      // redirect to dashboard
      location.href = "dashboard.html";
    } catch (err) {
      alert("Save error: " + err.message);
    }
  });

  // Support editing via query param ?edit=id
  const params = new URLSearchParams(location.search);
  const editId = params.get("edit");
  if (editId) {
    const user = auth.currentUser;
    if (!user) {
      auth.onAuthStateChanged(u => u && loadForEdit(u.uid, editId));
    } else {
      loadForEdit(user.uid, editId);
    }
  }

  async function loadForEdit(uid, id) {
    try {
      const doc = await db.collection("users").doc(uid).collection("expenses").doc(id).get();
      if (!doc.exists) return;
      const data = doc.data();
      el("expense-amount").value = data.amount;
      el("expense-category").value = data.category;
      el("expense-note").value = data.note;
      el("expense-date").value = data.date.toDate().toISOString().split("T")[0];
      el("expense-currency").value = data.currency || "MMK";
      el("editing-id").value = id;
    } catch (err) {
      console.error(err);
    }
  }
}

/* -----------------------
   Expense listing, edit and delete used on history & dashboard
   ----------------------- */
async function fetchRecent(limit = 10) {
  const user = auth.currentUser;
  if (!user) return [];
  const snap = await db.collection("users").doc(user.uid).collection("expenses")
    .orderBy("createdAt", "desc").limit(limit).get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function fetchAllExpenses() {
  const user = auth.currentUser;
  if (!user) return [];
  const snap = await db.collection("users").doc(user.uid).collection("expenses")
    .orderBy("date", "desc").get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function deleteExpense(id) {
  if (!confirm("Delete this expense?")) return;
  const user = auth.currentUser;
  if (!user) return alert("Sign in first");
  await db.collection("users").doc(user.uid).collection("expenses").doc(id).delete();
  alert("Deleted");
  // refresh page
  location.reload();
}

// Exports for other modules
window.EXP = {
  loadCategories,
  fetchRecent,
  fetchAllExpenses,
  deleteExpense
};

// History page wiring
if (location.pathname.endsWith("/history.html")) {
  loadCategories();
  const body = el("history-body");
  const filterCat = el("filter-category");
  const searchInput = el("search-input");
  const fromDate = el("filter-from");
  const toDate = el("filter-to");

  async function render() {
    const all = await fetchAllExpenses();
    const filtered = all.filter(e => {
      // Filter category
      if (filterCat.value && e.category !== filterCat.value) return false;
      // Filter date
      const d = e.date.toDate();
      if (fromDate.value) {
        const f = new Date(fromDate.value);
        if (d < f) return false;
      }
      if (toDate.value) {
        const t = new Date(toDate.value);
        t.setHours(23,59,59,999);
        if (d > t) return false;
      }
      // Search
      const q = searchInput.value.trim().toLowerCase();
      if (q && !(e.note || "").toLowerCase().includes(q) && !(e.category || "").toLowerCase().includes(q)) return false;
      return true;
    });

    body.innerHTML = "";
    filtered.forEach(e => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${e.date.toDate().toLocaleDateString()}</td>
        <td>${escapeHtml(e.note||"")}</td>
        <td>${escapeHtml(e.category)}</td>
        <td>${formatCurrency(e.amount, e.currency)}</td>
        <td>${e.currency || "MMK"}</td>
        <td class="actions">
          <a class="btn small" href="add-expense.html?edit=${e.id}">Edit</a>
          <button class="btn small danger" data-id="${e.id}">Delete</button>
        </td>
      `;
      body.appendChild(tr);
    });

    // Wire delete buttons
    body.querySelectorAll("button[data-id]").forEach(b => {
      b.addEventListener("click", async () => {
        await deleteExpense(b.dataset.id);
        render();
      });
    });
  }

  function escapeHtml(s){ return (s||"").replace(/[&<>"']/g, (m)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function formatCurrency(amount, currency) {
    const sym = currencySymbols[currency] || currency;
    return `${sym} ${amount}`;
  }

  document.getElementById("apply-filters").addEventListener("click", render);
  document.getElementById("export-csv").addEventListener("click", async () => {
    const all = await fetchAllExpenses();
    const csv = all.map(e => {
      const d = e.date.toDate().toISOString().split("T")[0];
      return `"${d}","${e.category}","${e.note || ""}","${e.amount}","${e.currency || "MMK"}"`;
    });
    const header = `"date","category","note","amount","currency"\n`;
    const blob = new Blob([header + csv.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `expenses_${Date.now()}.csv`; a.click(); URL.revokeObjectURL(url);
  });

  // initial populate categories filter
  (async () => {
    await loadCategories();
    const selects = document.querySelectorAll("#filter-category");
    selects.forEach(s => {
      // add default 'All' option already present
    });
    render();
  })();
}