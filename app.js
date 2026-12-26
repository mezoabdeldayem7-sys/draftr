/* Draftr ERP — static build (HTML/CSS/JS + Supabase CDN) */
(function () {
  "use strict";

  var CFG = window.DRAFTR_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var money = function (v, lang) {
    var n = Number(v || 0);
    return n.toLocaleString(lang === "en" ? "en-US" : "ar-EG", { maximumFractionDigits: 2 }) + (lang === "en" ? " EGP" : " ج.م");
  };
  var icons = function () { if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); };

  var S = {
    lang: localStorage.getItem("draftr_lang") || "ar",
    user: null, companyId: null, companyName: "", role: "",
    module: "overview", authMode: "login", refs: {}
  };

  var STR = {
    ar: { login: "تسجيل الدخول", signup: "إنشاء حساب", create: "إنشاء جديد", search: "ابحث…", save: "حفظ",
      cancel: "إلغاء", del: "حذف", records: "سجل", empty: "لا توجد سجلات بعد. اضغط «إنشاء جديد» للبدء.",
      confirmDel: "تأكيد حذف السجل؟", saved: "تم الحفظ", deleted: "تم الحذف", error: "حدث خطأ",
      overview: "الرئيسية", workspace: "مساحة العمل", loading: "جارٍ التحميل…", editCompany: "اسم الشركة",
      noCompany: "لا توجد شركة مرتبطة بحسابك.", logout: "خروج" },
    en: { login: "Sign in", signup: "Create account", create: "Create new", search: "Search…", save: "Save",
      cancel: "Cancel", del: "Delete", records: "records", empty: "No records yet. Use “Create new” to start.",
      confirmDel: "Delete this record?", saved: "Saved", deleted: "Deleted", error: "Something went wrong",
      overview: "Overview", workspace: "Workspace", loading: "Loading…", editCompany: "Company name",
      noCompany: "No company linked to your account.", logout: "Sign out" }
  };
  var t = function (k) { return STR[S.lang][k] || k; };

  var MODULES = [
    { key: "overview", ar: "الرئيسية", en: "Overview", icon: "layout-dashboard", group: "main" },
    { key: "sales", ar: "المبيعات", en: "Sales", icon: "shopping-cart", group: "ops", table: "sales_invoices",
      cols: [["invoice_no", "رقم الفاتورة", "Invoice"], ["issue_date", "التاريخ", "Date"], ["customer_id", "العميل", "Customer", "ref:customers"], ["grand_total", "الإجمالي", "Total", "money"], ["status", "الحالة", "Status", "status"]],
      form: [["invoice_no", "رقم الفاتورة", "Invoice no.", "text", true], ["issue_date", "التاريخ", "Date", "date"], ["due_date", "تاريخ الاستحقاق", "Due date", "date"], ["customer_id", "العميل", "Customer", "ref:customers"], ["subtotal", "قبل الضريبة", "Subtotal", "number"], ["tax_total", "الضريبة", "Tax", "number"], ["grand_total", "الإجمالي", "Total", "number", true], ["status", "الحالة", "Status", "select:draft,pending,approved,paid,cancelled"], ["notes", "ملاحظات", "Notes", "textarea"]] },
    { key: "purchases", ar: "المشتريات", en: "Purchases", icon: "receipt-text", group: "ops", table: "purchase_orders",
      cols: [["order_no", "رقم الأمر", "Order no."], ["order_date", "التاريخ", "Date"], ["supplier_id", "المورد", "Supplier", "ref:suppliers"], ["total", "الإجمالي", "Total", "money"], ["status", "الحالة", "Status", "status"]],
      form: [["order_no", "رقم أمر الشراء", "Order no.", "text", true], ["order_date", "التاريخ", "Date", "date"], ["supplier_id", "المورد", "Supplier", "ref:suppliers"], ["total", "الإجمالي", "Total", "number"], ["status", "الحالة", "Status", "select:draft,pending,approved,paid,cancelled"]] },
    { key: "inventory", ar: "المخزون", en: "Inventory", icon: "boxes", group: "ops", table: "stock_movements",
      cols: [["movement_type", "نوع الحركة", "Movement"], ["quantity_delta", "الكمية", "Qty"], ["created_at", "التاريخ", "Date", "date"], ["notes", "ملاحظات", "Notes"]],
      form: [["warehouse_id", "المخزن", "Warehouse", "ref:warehouses", true], ["product_id", "المنتج", "Product", "ref:products", true], ["movement_type", "نوع الحركة", "Movement", "select:opening,purchase,sale,return_in,return_out,transfer_in,transfer_out,adjustment", true], ["quantity_delta", "الكمية (+/-)", "Qty (+/-)", "number", true], ["notes", "ملاحظات", "Notes", "textarea"]] },
    { key: "customers", ar: "العملاء", en: "Customers", icon: "users", group: "rel", table: "customers",
      cols: [["name", "الاسم", "Name"], ["phone", "الهاتف", "Phone"], ["email", "البريد", "Email"], ["opening_balance", "الرصيد", "Balance", "money"]],
      form: [["name", "الاسم", "Name", "text", true], ["phone", "الهاتف", "Phone", "text"], ["email", "البريد الإلكتروني", "Email", "email"], ["address", "العنوان", "Address", "text"], ["tax_number", "الرقم الضريبي", "Tax no.", "text"], ["opening_balance", "الرصيد الافتتاحي", "Opening balance", "number"]] },
    { key: "suppliers", ar: "الموردون", en: "Suppliers", icon: "truck", group: "rel", table: "suppliers",
      cols: [["name", "الاسم", "Name"], ["phone", "الهاتف", "Phone"], ["email", "البريد", "Email"]],
      form: [["name", "الاسم", "Name", "text", true], ["phone", "الهاتف", "Phone", "text"], ["email", "البريد الإلكتروني", "Email", "email"], ["address", "العنوان", "Address", "text"], ["tax_number", "الرقم الضريبي", "Tax no.", "text"]] },
    { key: "products", ar: "المنتجات", en: "Products", icon: "package", group: "rel", table: "products",
      cols: [["name", "المنتج", "Product"], ["sku", "الكود", "SKU"], ["selling_price", "سعر البيع", "Price", "money"], ["cost_price", "التكلفة", "Cost", "money"]],
      form: [["name", "اسم المنتج", "Product name", "text", true], ["sku", "كود المنتج", "SKU", "text"], ["unit", "الوحدة", "Unit", "text"], ["cost_price", "سعر التكلفة", "Cost price", "number"], ["selling_price", "سعر البيع", "Selling price", "number"], ["tax_rate", "نسبة الضريبة %", "Tax rate %", "number"]] },
    { key: "accounting", ar: "الحسابات", en: "Accounting", icon: "wallet", group: "fin", table: "chart_of_accounts",
      cols: [["account_code", "الكود", "Code"], ["account_name", "الحساب", "Account"], ["account_type", "النوع", "Type"]],
      form: [["account_code", "كود الحساب", "Code", "text", true], ["account_name", "اسم الحساب", "Name", "text", true], ["account_type", "النوع", "Type", "select:asset,liability,equity,revenue,expense", true]] },
    { key: "journals", ar: "القيود", en: "Journals", icon: "book-open", group: "fin", table: "journal_entries",
      cols: [["entry_no", "رقم القيد", "Entry"], ["entry_date", "التاريخ", "Date"], ["description", "البيان", "Description"], ["status", "الحالة", "Status", "status"]],
      form: [["entry_no", "رقم القيد", "Entry no.", "text", true], ["entry_date", "التاريخ", "Date", "date"], ["description", "البيان", "Description", "text", true], ["status", "الحالة", "Status", "select:draft,posted,reversed"]] },
    { key: "expenses", ar: "المصروفات", en: "Expenses", icon: "banknote", group: "fin", table: "expenses",
      cols: [["category", "البند", "Category"], ["description", "البيان", "Description"], ["amount", "المبلغ", "Amount", "money"], ["expense_date", "التاريخ", "Date"]],
      form: [["category", "البند", "Category", "text", true], ["description", "البيان", "Description", "text"], ["amount", "المبلغ", "Amount", "number", true], ["expense_date", "التاريخ", "Date", "date"]] },
    { key: "hr", ar: "الموارد البشرية", en: "HR", icon: "user-round-cog", group: "adm", table: "employees",
      cols: [["full_name", "الاسم", "Name"], ["job_title", "الوظيفة", "Job"], ["phone", "الهاتف", "Phone"], ["employment_status", "الحالة", "Status"]],
      form: [["full_name", "الاسم الكامل", "Full name", "text", true], ["employee_no", "رقم الموظف", "Employee no.", "text"], ["job_title", "الوظيفة", "Job title", "text"], ["phone", "الهاتف", "Phone", "text"], ["email", "البريد", "Email", "email"], ["hire_date", "تاريخ التعيين", "Hire date", "date"], ["employment_status", "الحالة", "Status", "select:active,inactive,terminated"]] },
    { key: "settings", ar: "الإعدادات", en: "Settings", icon: "settings", group: "adm", table: "branches",
      cols: [["name", "الفرع", "Branch"], ["code", "الكود", "Code"], ["address", "العنوان", "Address"]],
      form: [["name", "اسم الفرع", "Branch name", "text", true], ["code", "الكود", "Code", "text"], ["address", "العنوان", "Address", "text"]] }
  ];
  var byKey = function (k) { for (var i = 0; i < MODULES.length; i++) if (MODULES[i].key === k) return MODULES[i]; return null; };
  var label = function (m) { return S.lang === "en" ? m.en : m.ar; };

  /* ---------- client ---------- */
  var sb = null;
  function client() {
    if (!sb) {
      if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || CFG.supabaseUrl.indexOf("YOUR_") === 0) {
        throw new Error("Supabase غير مضبوط في config.js");
      }
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    }
    return sb;
  }

  function toast(msg, isErr) {
    var el = document.createElement("div");
    el.className = "toast" + (isErr ? " err" : "");
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }

  /* ---------- auth screen ---------- */
  function showAuth() {
    $("#boot").hidden = true;
    $("#appView").hidden = true;
    $("#authView").hidden = false;
    var isLogin = S.authMode === "login";
    $("#authTitle").textContent = "مرحباً بعودتك";
    $("#authSub").textContent = "سجّل الدخول إلى مساحة عمل شركتك.";
    $("#companyWrap").hidden = true;
    $("#authSubmit").innerHTML = 'تسجيل الدخول <i data-lucide="arrow-left"></i>';
    $("#switchText").textContent = "الدخول بالحساب الذي أرسلته لك الإدارة فقط.";
    $("#switchMode").hidden = true;
    $("#authMessage").hidden = true;
    icons();
  }
  function authError(msg) {
    var box = $("#authMessage");
    box.hidden = false; box.textContent = msg;
  }


  $("#authForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = $("#authSubmit");
    btn.disabled = true;
    try {
      var c = client();
      var email = $("#fEmail").value.trim();
      var password = $("#fPassword").value;
      var res = await c.auth.signInWithPassword({ email: email, password: password });
      if (res.error) throw res.error;
      S.user = res.data.user;
      await boot();
    } catch (err) {
      authError(err && err.message ? err.message : "حدث خطأ غير متوقع.");
    } finally { btn.disabled = false; }
  });

  async function loadCompany() {
    var c = client();
    var res = await c.from("company_members")
      .select("company_id,role,companies(name)")
      .eq("user_id", S.user.id).eq("is_active", true).limit(1).maybeSingle();
    if (res.error) throw res.error;
    if (!res.data) return false;
    S.companyId = res.data.company_id;
    S.role = res.data.role || "member";
    S.companyName = (res.data.companies && res.data.companies.name) || "شركتي";
    return true;
  }

  $("#logoutBtn").addEventListener("click", async function () {
    await client().auth.signOut();
    location.reload();
  });

  /* ---------- app shell ---------- */
  function buildNav() {
    var groups = { main: "مساحة العمل", ops: "العمليات", rel: "العلاقات", fin: "المالية", adm: "الإدارة" };
    var groupEn = { main: "WORKSPACE", ops: "OPERATIONS", rel: "RELATIONS", fin: "FINANCE", adm: "ADMIN" };
    var html = "";
    var extras = [];
    if (S.isAdmin) extras.push({ key: "platform", ar: "الشركات", en: "Companies", icon: "building-2" });
    if (S.role === "owner" || S.role === "admin" || S.role === "manager") extras.push({ key: "members", ar: "المستخدمون", en: "Users", icon: "user-plus" });
    var order = ["main", "ops", "rel", "fin", "adm"];
    order.forEach(function (g) {
      html += '<div class="nav-caption' + (g === "main" ? "" : " lower") + '">' + (S.lang === "en" ? groupEn[g] : groups[g]) + "</div>";
      var list = MODULES.filter(function (m) { return m.group === g; });
      if (g === "adm") list = list.concat(extras);
      list.forEach(function (m) {
        html += '<button class="nav-item' + (S.module === m.key ? " active" : "") + '" data-mod="' + m.key + '">' +
          '<i data-lucide="' + m.icon + '"></i><span>' + esc(label(m)) + "</span></button>";
      });
    });
    $("#navList").innerHTML = html;
    $$("#navList .nav-item").forEach(function (b) {
      b.addEventListener("click", function () { go(b.getAttribute("data-mod")); });
    });
    icons();
  }

  function go(key) {
    S.module = key;
    $("#sidebar").classList.remove("open");
    $("#scrim").hidden = true;
    buildNav();
    render();
  }

  function shellInfo() {
    $("#companyName").textContent = S.companyName;
    $("#companyRole").textContent = S.role === "owner" ? "مالك الشركة" : S.role;
    $("#userEmail").textContent = S.user ? S.user.email : "";
    $("#userAvatar").textContent = (S.user && S.user.email ? S.user.email[0] : "م").toUpperCase();
    $("#topAvatar").textContent = (S.user && S.user.email ? S.user.email[0] : "م").toUpperCase();
    $("#crumbRoot").textContent = t("workspace");
    $("#langLabel").textContent = S.lang === "ar" ? "EN" : "AR";
    document.documentElement.dir = S.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = S.lang;
    $("#appView").className = "app-shell" + (S.lang === "en" ? " english" : "");
  }

  $("#langBtn").addEventListener("click", function () {
    S.lang = S.lang === "ar" ? "en" : "ar";
    localStorage.setItem("draftr_lang", S.lang);
    shellInfo(); buildNav(); render();
  });
  $("#openMenu").addEventListener("click", function () { $("#sidebar").classList.add("open"); $("#scrim").hidden = false; });
  $("#closeMenu").addEventListener("click", function () { $("#sidebar").classList.remove("open"); $("#scrim").hidden = true; });
  $("#scrim").addEventListener("click", function () { $("#sidebar").classList.remove("open"); $("#scrim").hidden = true; });

  /* ---------- modal ---------- */
  var modalSubmit = null;
  function openModal(title, fieldsHtml, onSubmit) {
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = fieldsHtml;
    $("#modal").hidden = false;
    modalSubmit = onSubmit;
    icons();
  }
  function closeModal() { $("#modal").hidden = true; $("#modalBody").innerHTML = ""; modalSubmit = null; }
  $("#modalClose").addEventListener("click", closeModal);
  $("#modalCancel").addEventListener("click", closeModal);
  $("#modalForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!modalSubmit) return;
    var btn = $("#modalSave");
    btn.disabled = true;
    try { await modalSubmit(); closeModal(); }
    catch (err) { toast((err && err.message) || t("error"), true); }
    finally { btn.disabled = false; }
  });

  /* ---------- helpers ---------- */
  function nameCol(tb) { return tb === "employees" ? "full_name" : (tb === "chart_of_accounts" ? "account_name" : "name"); }
  function orderCol(m) { return m.order || (m.table === "chart_of_accounts" ? "account_code" : "created_at"); }
  var STATUS = { draft: ["مسودة", "Draft"], pending: ["قيد الانتظار", "Pending"], approved: ["معتمدة", "Approved"], paid: ["مدفوعة", "Paid"], partially_paid: ["مدفوعة جزئيًا", "Partially paid"], cancelled: ["ملغاة", "Cancelled"], overdue: ["متأخرة", "Overdue"], posted: ["مُرحّل", "Posted"], reversed: ["معكوس", "Reversed"], active: ["نشط", "Active"], inactive: ["موقوف", "Inactive"], terminated: ["منتهي", "Terminated"] };
  function statusLabel(v) { var x = STATUS[String(v || "")]; return x ? (S.lang === "en" ? x[1] : x[0]) : (v || "—"); }
  function statusClass(v) {
    v = String(v || "");
    if (v === "paid" || v === "approved" || v === "active" || v === "posted") return "paid";
    if (v === "cancelled" || v === "reversed" || v === "terminated" || v === "inactive") return "cancelled";
    return "pending";
  }
  function fmtCell(val, type) {
    if (val == null || val === "") return "—";
    if (type === "money") return money(val, S.lang);
    if (type === "date") return String(val).slice(0, 10);
    if (type === "status") return '<span class="status ' + statusClass(val) + '">' + esc(statusLabel(val)) + "</span>";
    return esc(val);
  }
  function heading(m, extraBtn) {
    var d = new Date();
    var dateStr = d.toLocaleDateString(S.lang === "en" ? "en-GB" : "ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return '<div class="page-heading"><div><div class="eyebrow">' + esc(dateStr) + "</div><h1>" + esc(label(m)) + "</h1>" +
      "<p>" + (S.lang === "en" ? "Manage " + m.en.toLowerCase() + " for your company." : "إدارة ومتابعة " + m.ar + " الخاصة بشركتك.") + "</p></div>" +
      '<div class="heading-actions">' + (extraBtn || "") +
      '<button class="primary-btn" id="createBtn"><i data-lucide="plus"></i>' + t("create") + "</button></div></div>";
  }

  /* ---------- generic table module ---------- */
  async function renderTable(m) {
    var c = client();
    $("#crumb").textContent = label(m);
    var extra = m.table === "branches"
      ? '<button class="outline-btn" id="renameCompany"><i data-lucide="building-2"></i>' + t("editCompany") + "</button>" : "";
    $("#pageContent").innerHTML = heading(m, extra) +
      '<section class="panel"><div class="table-tools"><div class="table-search"><i data-lucide="search"></i>' +
      '<input id="modSearch" placeholder="' + t("search") + '"></div><span class="count" id="rowCount"></span></div>' +
      '<div id="tableWrap"><div class="empty-state">' + t("loading") + "</div></div></section>";
    icons();
    $("#createBtn").addEventListener("click", function () { openCreate(m); });
    if ($("#renameCompany")) $("#renameCompany").addEventListener("click", renameCompany);

    var rows;
    try {
      var res = await c.from(m.table).select("*").eq("company_id", S.companyId)
        .order(orderCol(m), { ascending: false }).limit(300);
      if (res.error) throw res.error;
      rows = res.data || [];
    } catch (err) {
      $("#tableWrap").innerHTML = '<div class="empty-state">' + esc(err.message || t("error")) + "</div>";
      return;
    }
    await loadRefs(m);
    paintTable(m, rows);
    var q = $("#modSearch");
    q.addEventListener("input", function () {
      var v = q.value.toLowerCase();
      paintTable(m, rows.filter(function (r) {
        return Object.keys(r).some(function (k) { return String(r[k] || "").toLowerCase().indexOf(v) > -1; });
      }));
    });
  }

  async function loadRefs(m) {
    var c = client();
    var needed = {};
    (m.cols || []).concat(m.form || []).forEach(function (f) {
      if (f[3] && String(f[3]).indexOf("ref:") === 0) needed[String(f[3]).slice(4)] = true;
    });
    for (var tb in needed) {
      if (S.refs[tb]) continue;
      var res = await c.from(tb).select("id," + nameCol(tb)).eq("company_id", S.companyId).limit(300);
      if (!res.error) S.refs[tb] = res.data || [];
    }
  }

  function refName(tb, id) {
    var list = S.refs[tb] || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i][nameCol(tb)];
    return null;
  }

  function paintTable(m, rows) {
    $("#rowCount").textContent = rows.length + " " + t("records");
    if (!rows.length) { $("#tableWrap").innerHTML = '<div class="empty-state">' + t("empty") + "</div>"; return; }
    var head = (m.cols || []).map(function (c) { return "<th>" + esc(S.lang === "en" ? c[2] : c[1]) + "</th>"; }).join("");
    var body = rows.map(function (r) {
      var tds = (m.cols || []).map(function (c) {
        var type = c[3] || "";
        var val = r[c[0]];
        if (type.indexOf("ref:") === 0) { val = refName(type.slice(4), val) || "—"; type = ""; }
        var cls = type === "money" ? ' class="amount"' : "";
        return "<td" + cls + ">" + fmtCell(val, type) + "</td>";
      }).join("");
      return "<tr>" + tds + '<td style="text-align:end"><button class="row-del" data-id="' + esc(r.id) + '">' + t("del") + "</button></td></tr>";
    }).join("");
    $("#tableWrap").innerHTML = '<div class="table-scroll"><table><thead><tr>' + head + "<th></th></tr></thead><tbody>" + body + "</tbody></table></div>";
    $$("#tableWrap .row-del").forEach(function (b) {
      b.addEventListener("click", async function () {
        if (!confirm(t("confirmDel"))) return;
        var del = await client().from(m.table).delete().eq("id", b.getAttribute("data-id"));
        if (del.error) { toast(del.error.message, true); return; }
        toast(t("deleted"));
        render();
      });
    });
  }

  function openCreate(m) {
    var html = '<div class="grid-2">';
    (m.form || []).forEach(function (f, i) {
      var key = f[0], ar = f[1], en = f[2], type = f[3] || "text", req = f[4];
      var lb = S.lang === "en" ? en : ar;
      var input;
      if (type.indexOf("ref:") === 0) {
        var tb = type.slice(4);
        var opts = '<option value="">—</option>' + (S.refs[tb] || []).map(function (o) {
          return '<option value="' + esc(o.id) + '">' + esc(o[nameCol(tb)]) + "</option>";
        }).join("");
        input = '<select name="' + key + '"' + (req ? " required" : "") + ">" + opts + "</select>";
      } else if (type.indexOf("select:") === 0) {
        var list = type.slice(7).split(",");
        input = '<select name="' + key + '">' + list.map(function (o) {
          return '<option value="' + esc(o) + '">' + esc(o) + "</option>";
        }).join("") + "</select>";
      } else if (type === "textarea") {
        input = '<textarea name="' + key + '"></textarea>';
      } else {
        input = '<input name="' + key + '" type="' + (type === "number" ? "number" : type) + '"' +
          (type === "number" ? ' step="0.01"' : "") + (req ? " required" : "") + ">";
      }
      html += '<label class="field"><span>' + esc(lb) + "</span>" + input + "</label>";
    });
    html += "</div>";
    openModal((S.lang === "en" ? "New " : "إضافة ") + label(m), html, async function () {
      var form = $("#modalForm");
      var payload = { company_id: S.companyId };
      (m.form || []).forEach(function (f) {
        var type = f[3] || "text";
        var el = form.elements[f[0]];
        if (!el) return;
        var v = el.value;
        if (v === "") { if (f[4]) throw new Error("الحقل مطلوب: " + (S.lang === "en" ? f[2] : f[1])); return; }
        payload[f[0]] = type === "number" ? Number(v) : v;
      });
      if (m.table === "stock_movements") payload.quantity_delta = Number(payload.quantity_delta);
      var ins = await client().from(m.table).insert(payload);
      if (ins.error) throw ins.error;
      toast(t("saved"));
      render();
    });
  }

  async function renameCompany() {
    openModal(t("editCompany"), '<label class="field"><span>' + t("editCompany") + '</span><input name="name" required value="' + esc(S.companyName) + '"></label>', async function () {
      var v = $("#modalForm").elements.name.value.trim();
      if (v.length < 2) throw new Error("اسم الشركة قصير جدًا");
      var up = await client().from("companies").update({ name: v }).eq("id", S.companyId);
      if (up.error) throw up.error;
      S.companyName = v; shellInfo(); toast(t("saved")); render();
    });
  }

  /* ---------- overview ---------- */
  async function renderOverview() {
    var m = byKey("overview");
    $("#crumb").textContent = label(m);
    $("#pageContent").innerHTML = heading(m, "") + '<div id="ovBody"><div class="empty-state">' + t("loading") + "</div></div>";
    icons();
    $("#createBtn").addEventListener("click", function () { go("sales"); });
    var c = client();
    var out = {};
    try {
      var r1 = await c.from("sales_invoices").select("invoice_no,issue_date,grand_total,status,customer_id,created_at").eq("company_id", S.companyId).order("created_at", { ascending: false }).limit(500);
      if (r1.error) throw r1.error;
      out.invoices = r1.data || [];
      var r2 = await c.from("customers").select("id", { count: "exact", head: true }).eq("company_id", S.companyId);
      out.customers = r2.count || 0;
      var r3 = await c.from("products").select("id", { count: "exact", head: true }).eq("company_id", S.companyId);
      out.products = r3.count || 0;
      var r4 = await c.from("expenses").select("amount").eq("company_id", S.companyId).limit(1000);
      out.expenses = (r4.data || []).reduce(function (s, r) { return s + Number(r.amount || 0); }, 0);
      var r5 = await c.from("purchase_orders").select("order_no,order_date,total,status,created_at").eq("company_id", S.companyId).order("created_at", { ascending: false }).limit(10);
      out.orders = r5.data || [];
      var r6 = await c.from("customers").select("id,name").eq("company_id", S.companyId).limit(300);
      out.custList = r6.data || []; S.refs.customers = out.custList;
    } catch (err) {
      $("#ovBody").innerHTML = '<div class="empty-state">' + esc(err.message || t("error")) + "</div>";
      return;
    }
    var totalSales = out.invoices.reduce(function (s, r) { return s + Number(r.grand_total || 0); }, 0);
    var paid = out.invoices.filter(function (r) { return r.status === "paid"; }).reduce(function (s, r) { return s + Number(r.grand_total || 0); }, 0);

    // last 12 months buckets
    var months = [], now = new Date();
    for (var i = 11; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), label: d.toLocaleDateString(S.lang === "en" ? "en-GB" : "ar-EG", { month: "short" }), value: 0 });
    }
    out.invoices.forEach(function (r) {
      if (!r.issue_date) return;
      var k = String(r.issue_date).slice(0, 7);
      for (var j = 0; j < months.length; j++) if (months[j].key === k) months[j].value += Number(r.grand_total || 0);
    });
    var maxV = Math.max.apply(null, months.map(function (x) { return x.value; }).concat([1]));

    var stats = [
      { l: S.lang === "en" ? "Total sales" : "إجمالي المبيعات", v: money(totalSales, S.lang), ic: "shopping-cart", sub: out.invoices.length + (S.lang === "en" ? " invoices" : " فاتورة") },
      { l: S.lang === "en" ? "Paid" : "المحصّل", v: money(paid, S.lang), ic: "banknote", sub: (S.lang === "en" ? "of " : "من ") + money(totalSales, S.lang) },
      { l: S.lang === "en" ? "Customers" : "العملاء", v: String(out.customers), ic: "users", sub: S.lang === "en" ? "registered" : "مسجل" },
      { l: S.lang === "en" ? "Products" : "المنتجات", v: String(out.products), ic: "package", sub: S.lang === "en" ? "in catalog" : "في الكتالوج" }
    ];

    var statHtml = stats.map(function (s) {
      return '<div class="stat-card"><div class="stat-top"><span>' + esc(s.l) + '</span><div class="stat-icon"><i data-lucide="' + s.ic + '"></i></div></div>' +
        '<div class="stat-value">' + esc(s.v) + "</div><div class=\"stat-foot\"><span>" + esc(s.sub) + "</span></div></div>";
    }).join("");

    var bars = months.map(function (x) {
      var h = Math.round((x.value / maxV) * 100);
      return '<div class="bar-group"><div class="bar revenue" style="height:' + Math.max(h, 2) + '%" title="' + esc(money(x.value, S.lang)) + '"></div><small>' + esc(x.label) + "</small></div>";
    }).join("");

    var tx = out.invoices.slice(0, 5).map(function (r) {
      return { ref: r.invoice_no, entity: refName("customers", r.customer_id) || (S.lang === "en" ? "Cash customer" : "عميل نقدي"), kind: S.lang === "en" ? "Sales invoice" : "فاتورة بيع", date: String(r.issue_date || "").slice(0, 10), amount: money(r.grand_total, S.lang), status: r.status };
    }).concat(out.orders.slice(0, 5).map(function (r) {
      return { ref: r.order_no, entity: S.lang === "en" ? "Supplier order" : "طلب شراء", kind: S.lang === "en" ? "Purchase order" : "أمر شراء", date: String(r.order_date || "").slice(0, 10), amount: money(r.total, S.lang), status: r.status };
    }));

    var rowsHtml = tx.length ? tx.map(function (r) {
      return '<tr><td class="ref">' + esc(r.ref) + '</td><td class="entity-cell"><span class="entity-avatar">' + esc(String(r.entity).slice(0, 1)) + "</span>" + esc(r.entity) + "</td><td>" + esc(r.kind) + "</td><td>" + esc(r.date) + '</td><td class="amount">' + esc(r.amount) + '</td><td><span class="status ' + statusClass(r.status) + '">' + esc(statusLabel(r.status)) + "</span></td></tr>";
    }).join("") : '<tr><td colspan="6"><div class="empty-state">' + t("empty") + "</div></td></tr>";

    $("#ovBody").innerHTML =
      '<div class="stats-grid">' + statHtml + "</div>" +
      '<div class="dashboard-grid"><section class="panel chart-panel"><div class="panel-head"><div><h3>' +
      (S.lang === "en" ? "Revenue overview" : "نظرة عامة على الإيرادات") + "</h3><p>" +
      (S.lang === "en" ? "Sales over the last 12 months" : "المبيعات خلال آخر ١٢ شهرًا") + '</p></div></div>' +
      '<div class="chart-wrap"><div class="chart-bars">' + bars + "</div></div></section>" +
      '<section class="panel quick-panel"><div class="panel-head"><div><h3>' + (S.lang === "en" ? "Quick actions" : "إجراءات سريعة") + "</h3><p>" +
      (S.lang === "en" ? "Get things done faster" : "نفّذ مهامك اليومية بسهولة") + '</p></div></div><div class="quick-grid">' +
      '<button class="quick-action" data-go="sales"><span><i data-lucide="file-plus"></i></span><b>' + (S.lang === "en" ? "Create invoice" : "إنشاء فاتورة") + "</b></button>" +
      '<button class="quick-action" data-go="customers"><span><i data-lucide="user-plus"></i></span><b>' + (S.lang === "en" ? "Add customer" : "إضافة عميل") + "</b></button>" +
      '<button class="quick-action" data-go="products"><span><i data-lucide="package-plus"></i></span><b>' + (S.lang === "en" ? "Add product" : "إضافة منتج") + "</b></button>" +
      '<button class="quick-action" data-go="expenses"><span><i data-lucide="receipt"></i></span><b>' + (S.lang === "en" ? "Add expense" : "إضافة مصروف") + "</b></button>" +
      "</div></section></div>" +
      '<section class="panel transactions-panel"><div class="panel-head"><div><h3>' + (S.lang === "en" ? "Recent transactions" : "أحدث المعاملات") + "</h3><p>" +
      (S.lang === "en" ? "Latest activity on your account" : "ملخص آخر العمليات على حسابك") + "</p></div></div>" +
      '<div class="table-scroll"><table><thead><tr><th>' + (S.lang === "en" ? "Reference" : "رقم المعاملة") + "</th><th>" + (S.lang === "en" ? "Entity" : "الجهة") + "</th><th>" + (S.lang === "en" ? "Type" : "النوع") + "</th><th>" + (S.lang === "en" ? "Date" : "التاريخ") + "</th><th>" + (S.lang === "en" ? "Amount" : "المبلغ") + "</th><th>" + (S.lang === "en" ? "Status" : "الحالة") + "</th></tr></thead><tbody>" + rowsHtml + "</tbody></table></div></section>" +
      '<footer class="footer"><span>© 2026 Draftr. All rights reserved.</span><span>' + (S.lang === "en" ? "Cloud business management" : "منصة إدارة الأعمال السحابية") + " · v1.0</span></footer>";
    $$("#ovBody .quick-action").forEach(function (b) { b.addEventListener("click", function () { go(b.getAttribute("data-go")); }); });
    icons();
  }


  /* ---------- invited user: set password ---------- */
  function showPasswordScreen() {
    $("#boot").hidden = true; $("#appView").hidden = true; $("#authView").hidden = true; $("#pwView").hidden = false;
    icons();
  }
  var pwForm = $("#pwForm");
  if (pwForm) pwForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = $("#pwSubmit"); btn.disabled = true;
    var box = $("#pwMsg");
    try {
      var v = $("#pwNew").value;
      if (String(v).length < 8) throw new Error("كلمة المرور ٨ أحرف على الأقل.");
      var c = client();
      var up = await c.auth.updateUser({ password: v });
      if (up.error) throw up.error;
      await c.auth.updateUser({ data: { must_change_password: false } });
      var g = await c.auth.getUser();
      if (g.data && g.data.user) S.user = g.data.user;
      await boot();
    } catch (err) { box.hidden = false; box.textContent = err.message || "تعذر حفظ كلمة المرور."; }
    finally { btn.disabled = false; }
  });

  /* ---------- edge function ---------- */
  async function callFn(action, payload) {
    var c = client();
    var sess = await c.auth.getSession();
    var token = sess.data && sess.data.session ? sess.data.session.access_token : "";
    var res = await fetch(CFG.supabaseUrl + "/functions/v1/draftr-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + token },
      body: JSON.stringify(Object.assign({ action: action }, payload || {}))
    });
    var data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || data.error) throw new Error(data.error || ("فشل الاتصال (" + res.status + ")"));
    return data;
  }

  function showInviteLink(title, link, who) {
    if (!link) { toast("تم الحفظ، لكن مفيش لينك دعوة (الإيميل موجود بالفعل)."); return; }
    openModal(title,
      '<p class="mini-note">ابعت اللينك ده لـ ' + esc(who || "") + ' على الإيميل أو واتساب. يفتحه، يحط كلمة المرور بتاعته، ويدخل على شركته. اللينك صالح مرة واحدة.</p>' +
      '<label class="field"><span>لينك الدعوة</span><input name="link" readonly value="' + esc(link) + '"></label>',
      async function () { });
  }

  /* ---------- platform admin: companies ---------- */
  async function renderPlatform() {
    var c = client();
    var m = { key: "platform", ar: "الشركات", en: "Companies" };
    $("#crumb").textContent = label(m);
    $("#pageContent").innerHTML = heading(m, "") + '<div id="pfBody"><div class="empty-state">' + t("loading") + "</div></div>";
    icons();
    $("#createBtn").addEventListener("click", addCompanyModal);
    try {
      var r = await c.from("companies").select("id,name,created_at").order("created_at", { ascending: false }).limit(200);
      if (r.error) throw r.error;
      var mem = await c.from("company_members").select("company_id,role,full_name,email").limit(1000);
      var members = mem.data || [];
      var rows = (r.data || []).map(function (co) {
        var list = members.filter(function (x) { return x.company_id === co.id; });
        var who = list.map(function (x) { return x.email || x.full_name || ""; }).filter(Boolean).join(" · ") || "—";
        return '<tr><td class="entity-cell"><span class="entity-avatar">' + esc(String(co.name).slice(0, 1)) + "</span>" + esc(co.name) + "</td><td>" + list.length + "</td><td>" + esc(who) + "</td><td>" + esc(String(co.created_at || "").slice(0, 10)) + "</td></tr>";
      }).join("");
      $("#pfBody").innerHTML = '<section class="panel"><div class="table-tools"><div class="table-search"><i data-lucide="search"></i><input placeholder="' + t("search") + '"></div><span class="count">' + (r.data || []).length + ' شركة</span></div>' +
        (rows ? '<div class="table-scroll"><table><thead><tr><th>الشركة</th><th>الأعضاء</th><th>الحسابات</th><th>تاريخ الإنشاء</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
              : '<div class="empty-state">لا توجد شركات بعد. اضغط «إنشاء جديد» لإضافة أول شركة.</div>') + "</section>";
      icons();
    } catch (err) { $("#pfBody").innerHTML = '<div class="empty-state">' + esc(err.message) + "</div>"; }
  }

  function addCompanyModal() {
    openModal("إضافة شركة جديدة",
      '<div class="grid-2"><label class="field"><span>اسم الشركة</span><input name="company_name" required></label>' +
      '<label class="field"><span>اسم صاحب الشركة</span><input name="owner_name" required></label></div>' +
      '<label class="field"><span>إيميل صاحب الشركة</span><input name="owner_email" type="email" required></label>' +
      '<p class="mini-note">هيتعمل حساب لصاحب الشركة وتتولد له دعوة يحدد فيها كلمة المرور، ويدخل على شركته بس.</p>',
      async function () {
        var f = $("#modalForm");
        var body = {
          company_name: f.elements.company_name.value.trim(),
          owner_name: f.elements.owner_name.value.trim(),
          owner_email: f.elements.owner_email.value.trim()
        };
        if (body.company_name.length < 2) throw new Error("اسم الشركة قصير جدًا.");
        var res = await callFn("create_company", body);
        toast("تم إنشاء الشركة");
        render();
        showInviteLink("دعوة صاحب الشركة", res.invite_link, body.owner_name + " — " + body.owner_email);
      });
  }

  /* ---------- company members ---------- */
  async function renderMembers() {
    var c = client();
    var m = { key: "members", ar: "المستخدمون", en: "Users" };
    $("#crumb").textContent = label(m);
    $("#pageContent").innerHTML = heading(m, "") + '<div id="mbBody"><div class="empty-state">' + t("loading") + "</div></div>";
    icons();
    $("#createBtn").addEventListener("click", addMemberModal);
    try {
      var r = await c.from("company_members").select("id,role,full_name,email,is_active,created_at").eq("company_id", S.companyId).order("created_at", { ascending: true }).limit(200);
      if (r.error) throw r.error;
      var rows = (r.data || []).map(function (x) {
        var opts = ["owner", "admin", "manager", "accountant", "sales", "warehouse", "viewer"].map(function (r) {
          return '<option value="' + r + '"' + (r === x.role ? " selected" : "") + ">" + roleLabel(r) + "</option>";
        }).join("");
        return "<tr><td>" + esc(x.full_name || "—") + "</td><td>" + esc(x.email || "—") + '</td><td><select class="role-select" data-id="' + esc(x.id) + '"' + (x.role === "owner" ? " disabled" : "") + ">" + opts + "</select></td><td>" + esc(String(x.created_at || "").slice(0, 10)) + "</td></tr>";
      }).join("");
      $("#mbBody").innerHTML = '<section class="panel"><div class="table-tools"><div class="table-search"><i data-lucide="search"></i><input placeholder="' + t("search") + '"></div><span class="count">' + (r.data || []).length + ' حساب</span></div>' +
        (rows ? '<div class="table-scroll"><table><thead><tr><th>الاسم</th><th>الإيميل</th><th>الدور</th><th>تاريخ الإضافة</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
              : '<div class="empty-state">لا يوجد أعضاء بعد.</div>') + "</section>";
      icons();
      $$("#mbBody .role-select").forEach(function (sel) {
        sel.addEventListener("change", async function () {
          var up = await client().from("company_members").update({ role: sel.value }).eq("id", sel.getAttribute("data-id"));
          if (up.error) { toast(up.error.message, true); render(); return; }
          toast("تم تحديث الصلاحيات");
        });
      });
    } catch (err) { $("#mbBody").innerHTML = '<div class="empty-state">' + esc(err.message) + "</div>"; }
  }

  function roleLabel(r) {
    var map = { owner: "صاحب الشركة", admin: "أدمن", manager: "مدير", accountant: "محاسب", sales: "مبيعات", warehouse: "مخزن", viewer: "مشاهدة" };
    return map[r] || r;
  }

  function addMemberModal() {
    openModal("إضافة حساب",
      '<div class="grid-2"><label class="field"><span>الاسم</span><input name="full_name" required></label>' +
      '<label class="field"><span>الصلاحيات</span><select name="role"><option value="accountant">محاسب — كل صلاحيات الحسابات</option><option value="manager">مدير</option><option value="sales">مبيعات</option><option value="warehouse">مخزن</option><option value="admin">أدمن الشركة</option><option value="viewer">مشاهدة فقط</option></select></label></div>' +
      '<label class="field"><span>الإيميل</span><input name="email" type="email" required></label>' +
      '<p class="mini-note">هتتولد دعوة على الإيميل ده. صاحب الحساب يحدد كلمة المرور ويدخل على شركتك بس. تقدر تغيّر الصلاحيات بعدين من نفس الشاشة.</p>',
      async function () {
        var f = $("#modalForm");
        var body = { company_id: S.companyId, full_name: f.elements.full_name.value.trim(), email: f.elements.email.value.trim(), role: f.elements.role.value };
        var res = await callFn("invite_member", body);
        render();
        showInviteLink("دعوة حساب جديد", res.invite_link, body.full_name + " — " + body.email);
      });
  }

  /* ---------- render ---------- */
  function render() {
    S.refs = {};
    shellInfo();
    if (!S.companyId && S.isAdmin && (S.module === "overview" || !byKey(S.module))) S.module = "platform";
    if (S.module === "platform") { renderPlatform(); return; }
    if (S.module === "members") { renderMembers(); return; }
    var m = byKey(S.module) || MODULES[0];
    if (m.key === "overview") renderOverview();
    else renderTable(m);
  }

  async function boot() {
    $("#authView").hidden = true;
    $("#pwView").hidden = true;
    if (S.user && S.user.user_metadata && S.user.user_metadata.must_change_password) { showPasswordScreen(); return; }
    var ok = await loadCompany();
    try {
      var adm = await client().from("platform_admins").select("user_id").eq("user_id", S.user.id).maybeSingle();
      S.isAdmin = !!adm.data;
    } catch (e) { S.isAdmin = false; }
    if (!ok && !S.isAdmin) {
      $("#boot").hidden = true;
      $("#appView").hidden = true;
      $("#authView").hidden = false;
      authError(t("noCompany"));
      return;
    }
    $("#boot").hidden = true;
    $("#appView").hidden = false;
    $("#authView").hidden = true;
    $("#pwView").hidden = true;
    if (!ok && S.isAdmin) S.module = "platform";
    shellInfo();
    buildNav();
    render();
  }

  async function init() {
    try {
      var c = client();
      var sess = await c.auth.getSession();
      if (sess.data && sess.data.session) { S.user = sess.data.session.user; await boot(); return; }
    } catch (err) {
      $("#boot").hidden = true;
      $("#authView").hidden = false;
      authError(err.message || t("error"));
      return;
    }
    showAuth();
  }

  init();
})();
