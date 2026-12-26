/* Draftr platform admin page — companies only. */
(function () {
  "use strict";
  var CFG = window.DRAFTR_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var icons = function () { if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); };
  var sb = null;
  function client() {
    if (!sb) sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    return sb;
  }
  function toast(msg, err) {
    var el = document.createElement("div");
    el.className = "toast" + (err ? " err" : "");
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }
  function show(id) {
    ["boot", "authView", "denyView", "appView"].forEach(function (k) { $("#" + k).hidden = (k !== id); });
    icons();
  }

  $("#authForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = $("#authSubmit"); btn.disabled = true;
    try {
      var r = await client().auth.signInWithPassword({ email: $("#fEmail").value.trim(), password: $("#fPassword").value });
      if (r.error) throw r.error;
      await start();
    } catch (err) {
      var m = $("#authMessage"); m.hidden = false; m.textContent = err.message || "تعذر الدخول";
    } finally { btn.disabled = false; }
  });
  $("#logoutBtn").addEventListener("click", signOut);
  $("#denyOut").addEventListener("click", signOut);
  async function signOut() { await client().auth.signOut(); location.reload(); }

  var modalSubmit = null;
  function openModal(title, html, fn) {
    $("#modalTitle").textContent = title; $("#modalBody").innerHTML = html; $("#modal").hidden = false; modalSubmit = fn; icons();
  }
  function closeModal() { $("#modal").hidden = true; modalSubmit = null; }
  $("#modalClose").addEventListener("click", closeModal);
  $("#modalCancel").addEventListener("click", closeModal);
  $("#modalForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!modalSubmit) return;
    var b = $("#modalSave"); b.disabled = true;
    try { await modalSubmit(); closeModal(); }
    catch (err) { toast(err.message || "خطأ", true); }
    finally { b.disabled = false; }
  });

  async function callFn(action, payload) {
    var s = await client().auth.getSession();
    var token = s.data && s.data.session ? s.data.session.access_token : "";
    var res = await fetch(CFG.supabaseUrl + "/functions/v1/draftr-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + token },
      body: JSON.stringify(Object.assign({ action: action }, payload || {}))
    });
    var d = {};
    try { d = await res.json(); } catch (e) {}
    if (!res.ok || d.error) throw new Error(d.error || ("فشل الاتصال (" + res.status + ")"));
    return d;
  }

  async function start() {
    var c = client();
    var g = await c.auth.getUser();
    var user = g.data && g.data.user;
    if (!user) { show("authView"); return; }
    if (user.user_metadata && user.user_metadata.must_change_password) {
      location.replace("index.html");
      return;
    }
    var pa = await c.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!pa.data) { $("#denyText").textContent = "الحساب " + (user.email || "") + " مش أدمن منصة. مفيش أي بيانات معروضة."; show("denyView"); return; }
    $("#whoami").textContent = user.email || "";
    show("appView");
    renderCompanies();
  }

  async function renderCompanies() {
    var c = client();
    $("#pageContent").innerHTML = '<div class="page-heading"><div><div class="eyebrow">إدارة المنصة</div><h1>الشركات</h1>' +
      '<p>إضافة ومتابعة الشركات المشتركة في Draftr.</p></div><div class="heading-actions">' +
      '<button class="primary-btn" id="createBtn"><i data-lucide="plus"></i> إضافة شركة</button></div></div>' +
      '<div id="pfBody"><div class="empty-state">جارٍ التحميل…</div></div>';
    icons();
    $("#createBtn").addEventListener("click", addCompany);
    try {
      var r = await c.from("companies").select("id,name,created_at").order("created_at", { ascending: false }).limit(200);
      if (r.error) throw r.error;
      var mem = await c.from("company_members").select("company_id,role,full_name,email").limit(1000);
      var members = mem.data || [];
      var rows = (r.data || []).map(function (co) {
        var list = members.filter(function (x) { return x.company_id === co.id; });
        var who = list.map(function (x) { return x.email || x.full_name || ""; }).filter(Boolean).join(" · ") || "—";
        return '<tr><td class="entity-cell"><span class="entity-avatar">' + esc(String(co.name).slice(0, 1)) + "</span>" + esc(co.name) +
          "</td><td>" + list.length + "</td><td>" + esc(who) + "</td><td>" + esc(String(co.created_at || "").slice(0, 10)) + "</td></tr>";
      }).join("");
      $("#pfBody").innerHTML = '<section class="panel"><div class="table-tools"><div class="table-search"><i data-lucide="search"></i><input id="q" placeholder="ابحث…"></div>' +
        '<span class="count">' + (r.data || []).length + ' شركة</span></div>' +
        (rows ? '<div class="table-scroll"><table><thead><tr><th>الشركة</th><th>الحسابات</th><th>الإيميلات</th><th>تاريخ الإنشاء</th></tr></thead><tbody>' + rows + "</tbody></table></div>"
              : '<div class="empty-state">لا توجد شركات بعد. اضغط «إضافة شركة» للبدء.</div>') + "</section>";
      icons();
    } catch (err) { $("#pfBody").innerHTML = '<div class="empty-state">' + esc(err.message) + "</div>"; }
  }

  function addCompany() {
    openModal("إضافة شركة جديدة",
      '<div class="grid-2"><label class="field"><span>اسم الشركة</span><input name="company_name" required></label>' +
      '<label class="field"><span>اسم صاحب الشركة</span><input name="owner_name" required></label></div>' +
      '<label class="field"><span>إيميل صاحب الشركة</span><input name="owner_email" type="email" required></label>' +
      '<p class="mini-note">هيتعمل حساب لصاحب الشركة وتتولد له دعوة يحدد فيها كلمة المرور، ويدخل على شركته بس. هو اللي يضيف باقي الحسابات والصلاحيات.</p>',
      async function () {
        var f = $("#modalForm");
        var body = {
          company_name: f.elements.company_name.value.trim(),
          owner_name: f.elements.owner_name.value.trim(),
          owner_email: f.elements.owner_email.value.trim()
        };
        var res = await callFn("create_company", body);
        renderCompanies();
        if (res.invite_link) {
          openModal("دعوة صاحب الشركة",
            '<p class="mini-note">ابعت اللينك ده لـ ' + esc(body.owner_name + " — " + body.owner_email) + ' على الإيميل أو واتساب.</p>' +
            '<label class="field"><span>لينك الدعوة</span><input name="link" readonly value="' + esc(res.invite_link) + '"></label>',
            async function () { });
        } else { toast("اتعملت الشركة، لكن الحساب موجود بالفعل — مفيش لينك دعوة جديد."); }
      });
  }

  (async function init() {
    try {
      var s = await client().auth.getSession();
      if (s.data && s.data.session) await start();
      else show("authView");
    } catch (e) { show("authView"); }
  })();
})();
