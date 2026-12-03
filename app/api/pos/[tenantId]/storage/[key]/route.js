import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireActiveTenant } from "@/lib/requireActiveTenant";

// See app/api/pos/[tenantId]/status/route.js for why every route here opts out of Next's
// default fetch caching — reads must always reflect the latest write.
export const dynamic = "force-dynamic";

// The restaurant's short web address must stay unique across restaurants, so it can only be set
// through the site-slug route, which checks for clashes.
const PROTECTED_KEYS = new Set(["site-slug"]);

// Mirrors window.storage.get(key) — see lib/tenantStorage.js for the client shim that calls this.
export async function GET(req, { params }) {
  const gate = await requireActiveTenant(params.tenantId);
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: 403 });

  const db = supabaseAdmin();
  // A client that already holds this version (it passes the updated_at it has as ?since=) is told so
  // instead of being sent the whole value again — how screens stay fresh without re-downloading months
  // of receipts every few seconds. The version stamp is read FIRST, on its own: the value (months of receipts can be
  // megabytes) is only read from the database when the stamp shows it moved, so an "unchanged" answer costs the
  // database almost nothing, not just the browser.
  const since = new URL(req.url).searchParams.get("since");
  if (since) {
    const { data: meta, error: metaError } = await db
      .from("tenant_pos_kv")
      .select("updated_at")
      .eq("tenant_id", params.tenantId)
      .eq("key", params.key)
      .maybeSingle();
    if (metaError) return NextResponse.json({ error: metaError.message }, { status: 500 });
    if (meta?.updated_at && since === meta.updated_at) return NextResponse.json({ unchanged: true, updated_at: meta.updated_at });
  }

  // The value comes back with its own version stamp, so if the record moved between the two reads the caller
  // still gets a matching pair.
  const { data, error } = await db
    .from("tenant_pos_kv")
    .select("value, updated_at")
    .eq("tenant_id", params.tenantId)
    .eq("key", params.key)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ value: data?.value ?? null, updated_at: data?.updated_at ?? null });
}

// Mirrors window.storage.set(key, value) — upserts the row for this tenant+key.
export async function PUT(req, { params }) {
  if (PROTECTED_KEYS.has(params.key)) return NextResponse.json({ error: "Use the dedicated route" }, { status: 403 });
  const gate = await requireActiveTenant(params.tenantId);
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (typeof body?.value !== "string") {
    return NextResponse.json({ error: "Body must be { value: string }" }, { status: 400 });
  }

  const { error } = await supabaseAdmin()
    .from("tenant_pos_kv")
    .upsert({ tenant_id: params.tenantId, key: params.key, value: body.value }, { onConflict: "tenant_id,key" });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// Mirrors window.storage.delete(key).
export async function DELETE(req, { params }) {
  if (PROTECTED_KEYS.has(params.key)) return NextResponse.json({ error: "Use the dedicated route" }, { status: 403 });
  const gate = await requireActiveTenant(params.tenantId);
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: 403 });

  const { error } = await supabaseAdmin()
    .from("tenant_pos_kv")
    .delete()
    .eq("tenant_id", params.tenantId)
    .eq("key", params.key);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
