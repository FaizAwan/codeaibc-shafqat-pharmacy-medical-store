// Pharmacy Medical Store System - single-page app, data in localStorage.
(function () {
  "use strict";

  var KEY = "pharmacy-ms-data";
  var CART_KEY = "pharmacy-ms-cart";

  /* ---------- Seed demo data ---------- */
  function seedData() {
    var d = new Date();
    function iso(days) {
      var t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
      return t.toISOString().slice(0, 10);
    }
    var meds = [
      { id: 1, name: "Paracetamol 500mg", category: "Analgesic", batch: "PCM-2311", price: 12.5, stock: 240, expiry: iso(140), supplier: "MedLife Pharma" },
      { id: 2, name: "Amoxicillin 250mg", category: "Antibiotic", batch: "AMX-8842", price: 48, stock: 6, expiry: iso(30), supplier: "BioCure Labs" },
      { id: 3, name: "Ibuprofen 400mg", category: "Analgesic", batch: "IBU-1102", price: 22, stock: 120, expiry: iso(420), supplier: "MedLife Pharma" },
      { id: 4, name: "Cetirizine 10mg", category: "Antihistamine", batch: "CTZ-5521", price: 15, stock: 8, expiry: iso(75), supplier: "AllerFree Ltd" },
      { id: 5, name: "Omeprazole 20mg", category: "Gastro", batch: "OMP-7703", price: 35, stock: 0, expiry: iso(200), supplier: "DigestCare" },
      { id: 6, name: "Metformin 500mg", category: "Diabetes", batch: "MET-3390", price: 28, stock: 90, expiry: iso(260), supplier: "GlucoHealth" },
      { id: 7, name: "Amlodipine 5mg", category: "Cardiac", batch: "AML-6614", price: 30, stock: 60, expiry: iso(45), supplier: "CardioPlus" },
      { id: 8, name: "Cough Syrup Benadryl", category: "Syrup", batch: "CFS-9910", price: 85, stock: 25, expiry: iso(85), supplier: "RespiRelief" },
      { id: 9, name: "Vitamin D3 Tablets", category: "Supplement", batch: "VTD-4477", price: 60, stock: 150, expiry: iso(500), supplier: "NutriWell" },
      { id: 10, name: "Azithromycin 500mg", category: "Antibiotic", batch: "AZI-2205", price: 65, stock: 40, expiry: iso(18), supplier: "BioCure Labs" },
      { id: 11, name: "Insulin Glargine", category: "Diabetes", batch: "INS-7781", price: 420, stock: 3, expiry: iso(120), supplier: "GlucoHealth" },
      { id: 12, name: "Salbutamol Inhaler", category: "Respiratory", batch: "SAL-3038", price: 210, stock: 18, expiry: iso(310), supplier: "RespiRelief" },
      { id: 13, name: "ORS Sachets", category: "Supplement", batch: "ORS-5120", price: 8, stock: 5, expiry: iso(-10), supplier: "NutriWell" },
      { id: 14, name: "Diclofenac Gel", category: "Topical", batch: "DCL-8891", price: 55, stock: 0, expiry: iso(-25), supplier: "MedLife Pharma" }
    ];
    var sales = [
      { id: 1, date: iso(0), customer: "Ahmed Khan", items: [{ medId: 1, name: "Paracetamol 500mg", qty: 2, price: 12.5 }], total: 25 },
      { id: 2, date: iso(0), customer: "Sara Malik", items: [{ medId: 9, name: "Vitamin D3 Tablets", qty: 1, price: 60 }], total: 60 },
      { id: 3, date: iso(-1), customer: "Walk-in customer", items: [{ medId: 6, name: "Metformin 500mg", qty: 3, price: 28 }], total: 84 }
    ];
    return { meds: meds, sales: sales, nextId: 15 };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var d = JSON.parse(raw); if (d && Array.isArray(d.meds)) return d; }
    } catch (e) { /* corrupted data -> reseed */ }
    var s = seedData();
    save(s);
    return s;
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { toast("Could not save data (storage full?)."); }
  }

  var data = load();
  var cart = (function () {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
  })();
  function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} }

  /* ---------- Helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "Rs " + Number(n).toFixed(2); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function daysUntil(isoDate) {
    return Math.round((new Date(isoDate) - new Date(today())) / 86400000);
  }
  var LOW_STOCK = 10, EXPIRY_DAYS = 90;
  function statusOf(m) {
    if (m.stock <= 0) return "out";
    if (daysUntil(m.expiry) < 0) return "expired";
    if (daysUntil(m.expiry) <= EXPIRY_DAYS) return "expiring";
    if (m.stock <= LOW_STOCK) return "low";
    return "in";
  }
  var STATUS = {
    in: { label: "In Stock", cls: "badge-ok" },
    low: { label: "Low Stock", cls: "badge-warn" },
    out: { label: "Out of Stock", cls: "badge-danger" },
    expiring: { label: "Expiring Soon", cls: "badge-warn" },
    expired: { label: "Expired", cls: "badge-danger" }
  };
  function badge(m) {
    var s = STATUS[statusOf(m)];
    return '<span class="badge ' + s.cls + '">' + s.label + "</span>";
  }
  function toast(msg) {
    var t = document.getElementById("out");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }
  function confirmDialog(msg) { return window.confirm(msg); }

  /* ---------- Navigation ---------- */
  var TITLES = { dashboard: "Dashboard", medicines: "Medicines", stock: "Stock Management", expiry: "Expiry Tracking", sales: "Sales / POS" };
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-link"));
  function showSection(name) {
    navLinks.forEach(function (b) {
      b.classList.toggle("active", b.dataset.section === name);
    });
    Object.keys(TITLES).forEach(function (k) {
      document.getElementById("view-" + k).hidden = k !== name;
    });
    document.getElementById("pageTitle").textContent = TITLES[name];
    closeSidebar();
    renderAll();
  }
  navLinks.forEach(function (b) {
    b.addEventListener("click", function () { showSection(b.dataset.section); });
  });
  var sidebar = document.getElementById("sidebar"), backdrop = document.getElementById("backdrop"), menuBtn = document.getElementById("menuBtn");
  function openSidebar() { sidebar.classList.add("open"); backdrop.hidden = false; menuBtn.setAttribute("aria-expanded", "true"); }
  function closeSidebar() { sidebar.classList.remove("open"); backdrop.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); }
  menuBtn.addEventListener("click", function () { sidebar.classList.contains("open") ? closeSidebar() : openSidebar(); });
  backdrop.addEventListener("click", closeSidebar);

  /* ---------- Medicine modal ---------- */
  var modal = document.getElementById("medModal");
  function openMedModal(med) {
    document.getElementById("medModalTitle").textContent = med ? "Edit medicine" : "Add medicine";
    document.getElementById("medId").value = med ? med.id : "";
    document.getElementById("medName").value = med ? med.name : "";
    document.getElementById("medCategory").value = med ? med.category : "";
    document.getElementById("medBatch").value = med ? med.batch : "";
    document.getElementById("medPrice").value = med ? med.price : "";
    document.getElementById("medStock").value = med ? med.stock : "";
    document.getElementById("medExpiry").value = med ? med.expiry : "";
    document.getElementById("medSupplier").value = med ? med.supplier : "";
    document.getElementById("medFormError").hidden = true;
    modal.hidden = false;
    document.getElementById("medName").focus();
  }
  function closeMedModal() { modal.hidden = true; }
  document.getElementById("addMedBtn").addEventListener("click", function () { openMedModal(null); });
  document.getElementById("medModalClose").addEventListener("click", closeMedModal);
  document.getElementById("medCancel").addEventListener("click", closeMedModal);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeMedModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeMedModal(); });

  document.getElementById("medForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = document.getElementById("medFormError");
    var name = document.getElementById("medName").value.trim();
    var category = document.getElementById("medCategory").value.trim();
    var batch = document.getElementById("medBatch").value.trim();
    var price = parseFloat(document.getElementById("medPrice").value);
    var stock = parseInt(document.getElementById("medStock").value, 10);
    var expiry = document.getElementById("medExpiry").value;
    var supplier = document.getElementById("medSupplier").value.trim();
    if (!name || !category || !batch || !supplier || isNaN(price) || price < 0 || isNaN(stock) || stock < 0 || !expiry) {
      err.textContent = "Please fill every field with valid values.";
      err.hidden = false;
      return;
    }
    var id = document.getElementById("medId").value;
    if (id) {
      var m = data.meds.find(function (x) { return x.id === Number(id); });
      if (m) { m.name = name; m.category = category; m.batch = batch; m.price = price; m.stock = stock; m.expiry = expiry; m.supplier = supplier; }
    } else {
      data.meds.push({ id: data.nextId++, name: name, category: category, batch: batch, price: price, stock: stock, expiry: expiry, supplier: supplier });
    }
    save(data);
    closeMedModal();
    toast(id ? "Medicine updated." : "Medicine added.");
    renderAll();
  });

  /* ---------- Render: Medicines ---------- */
  var searchInput = document.getElementById("search"), catFilter = document.getElementById("categoryFilter");
  function categories() {
    var set = {};
    data.meds.forEach(function (m) { set[m.category] = 1; });
    var cur = catFilter.value;
    catFilter.innerHTML = '<option value="">All categories</option>' + Object.keys(set).sort().map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + "</option>";
    }).join("");
    catFilter.value = set[cur] ? cur : "";
    document.getElementById("catList").innerHTML = Object.keys(set).sort().map(function (c) {
      return '<option value="' + esc(c) + '">';
    }).join("");
  }
  function renderMeds() {
    var q = searchInput.value.trim().toLowerCase();
    var cat = catFilter.value;
    var rows = data.meds.filter(function (m) {
      var okQ = !q || (m.name + " " + m.batch + " " + m.supplier).toLowerCase().indexOf(q) !== -1;
      return okQ && (!cat || m.category === cat);
    });
    var html = '<table><thead><tr><th>Name</th><th>Category</th><th>Batch</th><th>Price</th><th>Stock</th><th>Expiry</th><th>Supplier</th><th>Status</th><th>Actions</th></tr></thead><tbody>';
    if (!rows.length) html += '<tr><td colspan="9">No medicines match your search.</td></tr>';
    rows.forEach(function (m) {
      html += "<tr><td>" + esc(m.name) + "</td><td>" + esc(m.category) + "</td><td>" + esc(m.batch) +
        "</td><td>" + money(m.price) + "</td><td>" + m.stock + "</td><td>" + esc(m.expiry) + "</td><td>" + esc(m.supplier) +
        "</td><td>" + badge(m) + "</td><td class=\"actions\">" +
        '<button class="row-btn" data-edit="' + m.id + '">Edit</button> ' +
        '<button class="row-btn danger" data-del="' + m.id + '">Delete</button></td></tr>';
    });
    html += "</tbody></table>";
    document.getElementById("medTable").innerHTML = html;
    document.getElementById("medTable").querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function () {
        openMedModal(data.meds.find(function (m) { return m.id === Number(b.dataset.edit); }));
      });
    });
    document.getElementById("medTable").querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = Number(b.dataset.del);
        if (confirmDialog("Delete this medicine?")) {
          data.meds = data.meds.filter(function (m) { return m.id !== id; });
          save(data);
          toast("Medicine deleted.");
          renderAll();
        }
      });
    });
  }
  searchInput.addEventListener("input", renderMeds);
  catFilter.addEventListener("change", renderMeds);

  /* ---------- Render: Stock ---------- */
  function renderStock() {
    var low = data.meds.filter(function (m) { return m.stock > 0 && m.stock <= LOW_STOCK; });
    var out = data.meds.filter(function (m) { return m.stock <= 0; });
    function table(list, cls) {
      var html = '<table><thead><tr><th>Name</th><th>Category</th><th>Stock</th><th>Supplier</th><th>Restock</th></tr></thead><tbody>';
      if (!list.length) html += '<tr><td colspan="5">Nothing here. Good job.</td></tr>';
      list.forEach(function (m) {
        html += "<tr><td>" + esc(m.name) + "</td><td>" + esc(m.category) + "</td><td>" + m.stock + "</td><td>" + esc(m.supplier) +
          '</td><td class="actions"><input type="number" min="1" value="10" class="restock-qty" data-for="' + m.id + '" style="width:80px;min-height:0;padding:.25rem .4rem" aria-label="Restock quantity for ' + esc(m.name) + '"> ' +
          '<button class="row-btn" data-restock="' + m.id + '">Restock</button></td></tr>';
      });
      return html + "</tbody></table>";
    }
    document.getElementById("lowStock").innerHTML = table(low);
    document.getElementById("outStock").innerHTML = table(out);
    document.querySelectorAll("[data-restock]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = Number(b.dataset.restock);
        var qty = parseInt(document.querySelector('.restock-qty[data-for="' + id + '"]').value, 10);
        var m = data.meds.find(function (x) { return x.id === id; });
        if (m && !isNaN(qty) && qty > 0) {
          m.stock += qty;
          save(data);
          toast("Added " + qty + " units to " + m.name + ".");
          renderAll();
        }
      });
    });
  }

  /* ---------- Render: Expiry ---------- */
  function renderExpiry() {
    var expiring = data.meds.filter(function (m) { return daysUntil(m.expiry) >= 0 && daysUntil(m.expiry) <= EXPIRY_DAYS; })
      .sort(function (a, b) { return a.expiry < b.expiry ? -1 : 1; });
    var expired = data.meds.filter(function (m) { return daysUntil(m.expiry) < 0; })
      .sort(function (a, b) { return a.expiry < b.expiry ? -1 : 1; });
    function table(list) {
      var html = '<table><thead><tr><th>Name</th><th>Batch</th><th>Expiry</th><th>Days left</th><th>Stock</th></tr></thead><tbody>';
      if (!list.length) html += '<tr><td colspan="5">No medicines in this list.</td></tr>';
      list.forEach(function (m) {
        var d = daysUntil(m.expiry);
        html += "<tr><td>" + esc(m.name) + "</td><td>" + esc(m.batch) + "</td><td>" + esc(m.expiry) + "</td><td>" +
          (d < 0 ? "expired " + Math.abs(d) + " days ago" : d + " days") + "</td><td>" + m.stock + "</td></tr>";
      });
      return html + "</tbody></table>";
    }
    document.getElementById("expiring").innerHTML = table(expiring);
    document.getElementById("expired").innerHTML = table(expired);
  }

  /* ---------- Render: Dashboard ---------- */
  function renderDashboard() {
    var totalUnits = data.meds.reduce(function (s, m) { return s + m.stock; }, 0);
    var lowCount = data.meds.filter(function (m) { return m.stock > 0 && m.stock <= LOW_STOCK; }).length;
    var outCount = data.meds.filter(function (m) { return m.stock <= 0; }).length;
    var expCount = data.meds.filter(function (m) { return daysUntil(m.expiry) >= 0 && daysUntil(m.expiry) <= EXPIRY_DAYS; }).length;
    var todays = data.sales.filter(function (s) { return s.date === today(); });
    var todayTotal = todays.reduce(function (s, x) { return s + x.total; }, 0);
    var allTotal = data.sales.reduce(function (s, x) { return s + x.total; }, 0);
    var cards = [
      { label: "Total medicines", value: data.meds.length, cls: "" },
      { label: "Total stock units", value: totalUnits, cls: "" },
      { label: "Low stock alerts", value: lowCount + outCount, cls: "alert" },
      { label: "Expiring soon", value: expCount, cls: "warn" },
      { label: "Today's sales", value: money(todayTotal), cls: "" },
      { label: "Total revenue", value: money(allTotal), cls: "" }
    ];
    document.getElementById("stats").innerHTML = cards.map(function (c) {
      return '<div class="stat ' + c.cls + '"><div class="stat-label">' + c.label + '</div><div class="stat-value">' + c.value + "</div></div>";
    }).join("");
    var recent = data.sales.slice().sort(function (a, b) { return b.id - a.id; }).slice(0, 5);
    document.getElementById("recentSales").innerHTML = salesTable(recent);
  }

  /* ---------- Sales / POS ---------- */
  function salesTable(list) {
    var html = '<table><thead><tr><th>Date</th><th>Customer</th><th>Items</th><th>Total</th></tr></thead><tbody>';
    if (!list.length) html += '<tr><td colspan="4">No sales recorded yet.</td></tr>';
    list.forEach(function (s) {
      var items = s.items.map(function (i) { return i.name + " x" + i.qty; }).join(", ");
      html += "<tr><td>" + esc(s.date) + "</td><td>" + esc(s.customer) + "</td><td>" + esc(items) + "</td><td>" + money(s.total) + "</td></tr>";
    });
    return html + "</tbody></table>";
  }

  function renderPos() {
    var sel = document.getElementById("posMed");
    var cur = sel.value;
    sel.innerHTML = '<option value="">Select a medicine...</option>' + data.meds.map(function (m) {
      return '<option value="' + m.id + '">' + esc(m.name) + " (" + m.stock + " in stock, " + money(m.price) + ")</option>";
    }).join("");
    sel.value = cur;
    var html = '<table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Subtotal</th><th></th></tr></thead><tbody>';
    if (!cart.length) html += '<tr><td colspan="5">Cart is empty.</td></tr>';
    var total = 0;
    cart.forEach(function (c) {
      total += c.price * c.qty;
      html += "<tr><td>" + esc(c.name) + "</td><td>" + c.qty + "</td><td>" + money(c.price) + "</td><td>" + money(c.price * c.qty) +
        '</td><td class="actions"><button class="row-btn danger" data-remove="' + c.medId + '">Remove</button></td></tr>';
    });
    html += "</tbody></table>";
    document.getElementById("cartTable").innerHTML = html;
    document.getElementById("cartTotal").textContent = "Total: " + money(total);
    document.getElementById("cartTable").querySelectorAll("[data-remove]").forEach(function (b) {
      b.addEventListener("click", function () {
        cart = cart.filter(function (c) { return c.medId !== Number(b.dataset.remove); });
        saveCart();
        renderPos();
      });
    });
    document.getElementById("salesHistory").innerHTML = salesTable(data.sales.slice().sort(function (a, b) { return b.id - a.id; }));
  }

  document.getElementById("posForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var id = Number(document.getElementById("posMed").value);
    var qty = parseInt(document.getElementById("posQty").value, 10);
    var m = data.meds.find(function (x) { return x.id === id; });
    var existing = cart.find(function (c) { return c.medId === id; });
    if (!m) { toast("Please select a medicine."); return; }
    if (isNaN(qty) || qty < 1) { toast("Enter a valid quantity."); return; }
    var already = (existing ? existing.qty : 0) + qty;
    if (already > m.stock) { toast("Only " + m.stock + " units in stock."); return; }
    if (existing) existing.qty += qty;
    else cart.push({ medId: m.id, name: m.name, qty: qty, price: m.price });
    saveCart();
    document.getElementById("posQty").value = 1;
    renderPos();
    toast("Added to cart.");
  });

  document.getElementById("clearCart").addEventListener("click", function () {
    if (!cart.length) { toast("Cart is already empty."); return; }
    if (confirmDialog("Clear the cart?")) { cart = []; saveCart(); renderPos(); }
  });

  document.getElementById("checkout").addEventListener("click", function () {
    if (!cart.length) { toast("Cart is empty."); return; }
    var customer = document.getElementById("posCustomer").value.trim() || "Walk-in customer";
    // verify stock again for every cart line
    for (var i = 0; i < cart.length; i++) {
      var m = data.meds.find(function (x) { return x.id === cart[i].medId; });
      if (!m || cart[i].qty > m.stock) { toast("Stock changed for " + (m ? m.name : "an item") + ". Please review cart."); return; }
    }
    cart.forEach(function (c) {
      var m = data.meds.find(function (x) { return x.id === c.medId; });
      m.stock -= c.qty;
    });
    var total = cart.reduce(function (s, c) { return s + c.price * c.qty; }, 0);
    var sale = {
      id: data.sales.reduce(function (max, s) { return Math.max(max, s.id); }, 0) + 1,
      date: today(), customer: customer, items: cart.slice(), total: total
    };
    data.sales.push(sale);
    save(data);
    cart = [];
    saveCart();
    document.getElementById("posCustomer").value = "";
    renderAll();
    var items = sale.items.map(function (i) {
      return "<tr><td>" + esc(i.name) + "</td><td>" + i.qty + "</td><td>" + money(i.price * i.qty) + "</td></tr>";
    }).join("");
    var r = document.getElementById("receipt");
    r.hidden = false;
    r.innerHTML = '<h3>Receipt - Sale #' + sale.id + "</h3><p>Date: " + esc(sale.date) + " - Customer: " + esc(customer) +
      "</p><table><thead><tr><th>Item</th><th>Qty</th><th>Subtotal</th></tr></thead><tbody>" + items +
      "</tbody></table><p class=\"cart-total\">Total: " + money(total) + "</p><div class=\"cart-actions\"><button class=\"btn btn-ghost\" id=\"closeReceipt\" type=\"button\">Close receipt</button></div>";
    document.getElementById("closeReceipt").addEventListener("click", function () { r.hidden = true; });
    toast("Sale completed. Stock updated.");
  });

  /* ---------- Reset demo data ---------- */
  document.getElementById("resetBtn").addEventListener("click", function () {
    if (confirmDialog("Reset all data back to the demo sample? Your changes and sales will be lost.")) {
      data = seedData();
      save(data);
      cart = [];
      saveCart();
      renderAll();
      toast("Demo data restored.");
    }
  });

  /* ---------- Boot ---------- */
  function renderAll() {
    categories();
    renderDashboard();
    renderMeds();
    renderStock();
    renderExpiry();
    renderPos();
  }
  document.getElementById("today").textContent = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  renderAll();
})();