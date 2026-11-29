import { NextResponse } from "next/server";
import { requireActiveTenant } from "@/lib/requireActiveTenant";

// See app/api/pos/[tenantId]/status/route.js for why this opts out of Next's default fetch
// caching — requireActiveTenant's read must reflect the tenant's current status, not a cached one.
export const dynamic = "force-dynamic";

// Proxies the in-app help chatbot to the Claude API. The original prototype (src/pos.jsx) called
// api.anthropic.com directly from the browser — that only ever worked inside the Claude-artifact
// sandbox, which injects the auth for you. A real deployment needs a server-side API key (never
// shippable to the browser) and a real backend to hold it, which is exactly what this route is:
// a thin, tenant-gated pass-through. sendHelpMessage() in pos.jsx posts { system, messages } here
// instead of straight to Anthropic; the model id is fixed server-side rather than trusted from
// the client.
export async function POST(req, { params }) {
  const gate = await requireActiveTenant(params.tenantId);
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: 403 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Help chat isn't configured on this server yet." }, { status: 503 });

  const body = await req.json().catch(() => null);
  if (!body?.system || !Array.isArray(body?.messages)) {
    return NextResponse.json({ error: "Body must be { system, messages }" }, { status: 400 });
  }
  // This route is reachable by anyone who has the restaurant's link, so keep it from being used as a free general-
  // purpose model: bound what a request may carry. (The real fix is a signed-in session; see the security notes.)
  const textOf = (c) => (typeof c === "string" ? c : Array.isArray(c) ? c.map((p) => (typeof p?.text === "string" ? p.text : "")).join("") : "");
  const tooBig =
    typeof body.system !== "string" ||
    body.system.length > 400000 ||
    body.messages.length < 1 ||
    body.messages.length > 40 ||
    body.messages.some((m) => !m || (m.role !== "user" && m.role !== "assistant") || textOf(m.content).length > 6000);
  if (tooBig) return NextResponse.json({ error: "Request too large or malformed" }, { status: 400 });

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: (process.env.ANTHROPIC_MODEL || "claude-sonnet-5").trim(),
      max_tokens: 600,
      system: body.system,
      messages: body.messages,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    return NextResponse.json({ error: `Anthropic API error: ${response.status} ${detail}` }, { status: 502 });
  }

  const data = await response.json();
  return NextResponse.json(data);
}
