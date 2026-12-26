// Draftr admin API: platform admin creates companies; company owners/managers invite members.
// SERVICE_ROLE_KEY is provided by Supabase runtime as SUPABASE_SERVICE_ROLE_KEY. Never hardcode it.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SITE = "https://mezoabdeldayem7-sys.github.io/draftr/";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

async function inviteUser(admin: any, email: string, fullName: string) {
  const { data, error } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: { redirectTo: SITE, data: { full_name: fullName, must_change_password: true } },
  });
  if (!error && data?.user) return { uid: data.user.id, link: data.properties?.action_link ?? null };
  const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const found = (list?.users ?? []).find((u: any) => (u.email ?? "").toLowerCase() === email);
  if (found) return { uid: found.id, link: null };
  throw new Error(error?.message ?? "تعذر إنشاء حساب للدعوة");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";
    const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return json({ error: "unauthorized" }, 401);

    const admin = createClient(url, svc, { auth: { persistSession: false } });
    const body = await req.json();
    const action = body.action;

    if (action === "create_company") {
      const { data: pa } = await caller.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle();
      if (!pa) return json({ error: "مش صلاحية أدمن منصة" }, 403);
      const companyName = String(body.company_name || "").trim();
      const ownerName = String(body.owner_name || "").trim();
      const ownerEmail = String(body.owner_email || "").trim().toLowerCase();
      if (companyName.length < 2 || ownerName.length < 2 || !ownerEmail.includes("@")) {
        return json({ error: "بيانات ناقصة" }, 400);
      }
      const { data: co, error: coErr } = await admin
        .from("companies").insert({ name: companyName, created_by: user.id }).select("id,name").single();
      if (coErr || !co) return json({ error: coErr?.message ?? "تعذر إنشاء الشركة" }, 400);
      await admin.from("branches").insert({ company_id: co.id, name: "الفرع الرئيسي", code: "MAIN" });
      let inv;
      try { inv = await inviteUser(admin, ownerEmail, ownerName); }
      catch (e) {
        await admin.from("companies").delete().eq("id", co.id);
        return json({ error: String((e as Error).message) }, 400);
      }
      const { error: memErr } = await admin.from("company_members")
        .insert({ company_id: co.id, user_id: inv.uid, role: "owner", full_name: ownerName, email: ownerEmail });
      if (memErr) return json({ error: memErr.message }, 400);
      return json({ ok: true, company_id: co.id, company_name: co.name, invite_link: inv.link });
    }

    if (action === "invite_member") {
      const companyId = String(body.company_id || "");
      const { data: mem } = await caller.from("company_members")
        .select("role").eq("company_id", companyId).eq("user_id", user.id).maybeSingle();
      if (!mem || !["owner", "admin", "manager"].includes(mem.role)) {
        return json({ error: "مش صلاحية إضافة أعضاء" }, 403);
      }
      const email = String(body.email || "").trim().toLowerCase();
      const fullName = String(body.full_name || "").trim();
      const role = ["viewer", "sales", "warehouse", "accountant", "manager", "admin"].includes(body.role) ? body.role : "viewer";
      if (fullName.length < 2 || !email.includes("@")) return json({ error: "بيانات ناقصة" }, 400);
      let inv;
      try { inv = await inviteUser(admin, email, fullName); }
      catch (e) { return json({ error: String((e as Error).message) }, 400); }
      const { error: insErr } = await admin.from("company_members")
        .insert({ company_id: companyId, user_id: inv.uid, role, full_name: fullName, email });
      if (insErr) return json({ error: insErr.message }, 400);
      return json({ ok: true, invite_link: inv.link });
    }


    if (action === "recovery_link") {
      const { data: pa } = await caller.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle();
      if (!pa) return json({ error: "مش صلاحية أدمن منصة" }, 403);
      const email = String(body.email || "").trim().toLowerCase();
      if (!email.includes("@")) return json({ error: "إيميل غير صحيح" }, 400);
      const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo: SITE } });
      if (error || !data) return json({ error: error?.message ?? "تعذر إنشاء اللينك" }, 400);
      return json({ ok: true, link: data.properties?.action_link ?? null });
    }

    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
