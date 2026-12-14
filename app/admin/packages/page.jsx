"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { Button, Card, Notice, Skeleton, Toggle } from "@/components/admin/ui";

const PACKAGE_LABELS = { basic: "Basic", standard: "Standard", premium: "Premium" };
const PACKAGES = ["basic", "standard", "premium"];

export default function PackagesPage() {
  const [features, setFeatures] = useState(null);
  const [matrix, setMatrix] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/packages");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load");
        setFeatures(data.features);
        setMatrix(data.matrix);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  // Turning a module on also turns on what it needs; turning one off also turns off whatever needs it.
  const toggle = (pkg, key) => {
    setMatrix((prev) => {
      const next = { ...prev[pkg], [key]: !prev[pkg][key] };
      const f = features.find((x) => x.key === key);
      if (next[key]) {
        (f.requires || []).forEach((k) => { next[k] = true; });
        if (f.requiresAny && !f.requiresAny.some((k) => next[k])) next[f.requiresAny[0]] = true;
      } else {
        let changed = true;
        while (changed) {
          changed = false;
          features.forEach((g) => {
            if (next[g.key] && ((g.requires || []).some((k) => !next[k]) || (g.requiresAny && !g.requiresAny.some((k) => next[k])))) {
              next[g.key] = false;
              changed = true;
            }
          });
        }
      }
      return { ...prev, [pkg]: next };
    });
  };
  const nameOf = (k) => features.find((x) => x.key === k)?.label || k;
  const needsText = (f) => {
    const parts = [];
    if (f.requires?.length) parts.push(f.requires.map(nameOf).join(" + "));
    if (f.requiresAny?.length) parts.push(f.requiresAny.map(nameOf).join(" or "));
    return parts.length ? "Needs: " + parts.join(", ") : "";
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/packages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matrix }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      eyebrow="Plans"
      title="Packages"
      subtitle="Choose which modules each package includes. Order taking, the menu editor, receipts, staff sign-in, shifts, discounts, VAT & service charge, settings and the setup aids (AI menu scan, Excel import, help assistant) are always on for every package. A module that needs another one switches it on too. Assign a restaurant to a package from its customer page."
      narrow
      actions={<Button onClick={save} disabled={saving || !matrix}>{saving ? "Saving…" : savedFlash ? "Saved ✓" : "Save changes"}</Button>}
    >
      {error && <Notice tone="bad" style={{ marginBottom: 16 }}>{error}</Notice>}

      {!matrix ? (
        <Skeleton rows={6} height={54} />
      ) : (
        <Card pad={false} style={{ overflow: "hidden" }}>
          <div className="ad-matrix">
            <div className="head">Feature</div>
            {PACKAGES.map((pkg) => (
              <div key={pkg} className="head center">{PACKAGE_LABELS[pkg]}</div>
            ))}
            {features.map((f, i) => {
              const last = i === features.length - 1 ? " last" : "";
              return (
                <React.Fragment key={f.key}>
                  <div className={last.trim()}>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{f.label}</div>
                    {f.detail && <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{f.detail}</div>}
                    {needsText(f) && <div style={{ fontSize: 11.5, color: "var(--text-faint)", marginTop: 2 }}>{needsText(f)}</div>}
                  </div>
                  {PACKAGES.map((pkg) => (
                    <div key={pkg} className={`cell${last}`}>
                      <Toggle on={matrix[pkg][f.key]} onClick={() => toggle(pkg, f.key)} label={`${f.label} — ${PACKAGE_LABELS[pkg]}`} />
                    </div>
                  ))}
                </React.Fragment>
              );
            })}
          </div>
        </Card>
      )}
    </AdminShell>
  );
}
