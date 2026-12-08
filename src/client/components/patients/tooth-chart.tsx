import { useEffect, useMemo, useState } from "react";
import { Odontogram, type ToothConditionGroup, type ToothDetail } from "react-odontogram";
import "react-odontogram/style.css";
import { Eraser, Lock, Unlock } from "lucide-react";
import { api } from "@/api";
import { useApp } from "@/context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ToothCondition, ToothConditionRow } from "@/types";

type Brush = ToothCondition | "erase";

// Each condition is a category family (DESIGN.md → Colors): the tooth takes
// its tint as the fill and its solid as the outline, so the chart follows the
// tokens in light and dark. The chart draws them as SVG colours, hence vars.
const family = (n: string) => ({ fill: `var(--cat-${n}-tint)`, outline: `var(--cat-${n}-solid)` });
const CONDITION_META: Record<ToothCondition, { label: string; fill: string; outline: string }> = {
  caries:      { label: "Caries",      ...family("3") },
  restoration: { label: "Restoration", ...family("5") },
  crown:       { label: "Crown",       ...family("1") },
  endo:        { label: "Endo",        ...family("2") },
  implant:     { label: "Implant",     ...family("8") },
  missing:     { label: "Missing",     ...family("neutral") },
};

const BRUSH_ORDER: ToothCondition[] = ["caries", "restoration", "crown", "endo", "implant", "missing"];

export function ToothChart({ patientId }: { patientId: number }) {
  const app = useApp();
  const [conditions, setConditions] = useState<ToothConditionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [brush, setBrush] = useState<Brush>("caries");
  const [readOnly, setReadOnly] = useState(false);
  // Bumped after each tooth click to remount the chart and clear its
  // internal "selected" ring (the library's selection state is uncontrolled).
  const [tick, setTick] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await api<{ conditions: ToothConditionRow[] }>(
          "GET",
          `/api/patients/${patientId}/tooth-chart`,
        );
        setConditions(data.conditions);
      } catch (err) {
        app.setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [patientId, app]);

  const teethConditions: ToothConditionGroup[] = useMemo(() => {
    return BRUSH_ORDER.map((c) => ({
      label: CONDITION_META[c].label,
      fillColor: CONDITION_META[c].fill,
      outlineColor: CONDITION_META[c].outline,
      teeth: conditions.filter((row) => row.condition === c && !row.surface).map((row) => `teeth-${row.tooth}`),
    })).filter((g) => g.teeth.length > 0);
  }, [conditions]);

  async function setToothCondition(fdi: string, next: ToothCondition | null) {
    try {
      // Replace any whole-tooth condition for this tooth.
      const existing = conditions.filter((c) => c.tooth === fdi && !c.surface);
      await Promise.all(existing.map((e) => api("DELETE", `/api/tooth-conditions/${e.id}`)));
      let nextLocal = conditions.filter((c) => !(c.tooth === fdi && !c.surface));

      if (next) {
        const res = await api<{ condition: ToothConditionRow }>("POST", "/api/tooth-conditions", {
          patient_id: patientId,
          tooth: fdi,
          condition: next,
        });
        nextLocal = [...nextLocal, res.condition];
      }
      setConditions(nextLocal);
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  function handleChange(selected: ToothDetail[]) {
    // singleSelect mode → either one tooth (newly clicked) or empty (re-click clears).
    if (!selected.length) return;
    const fdi = selected[0].notations.fdi;
    const existing = conditions.find((c) => c.tooth === fdi && !c.surface);

    // Toggle: clicking the same brush on an already-marked tooth clears it.
    // Erase brush always clears.
    if (brush === "erase" || (existing && existing.condition === brush)) {
      setToothCondition(fdi, null);
    } else {
      setToothCondition(fdi, brush);
    }

    // Force the library to drop its internal selection ring so the next click
    // is a fresh interaction rather than a deselect.
    setTick((t) => t + 1);
  }

  const counts = useMemo(() => {
    const out: Record<ToothCondition, number> = {
      caries: 0, restoration: 0, crown: 0, endo: 0, implant: 0, missing: 0,
    };
    for (const c of conditions) {
      if (!c.surface) out[c.condition]++;
    }
    return out;
  }, [conditions]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-baseline gap-3">
            <span>Tooth chart</span>
            <span className="ml-auto text-[0.8125rem] font-normal text-muted-foreground">FDI numbering</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="section-label mr-1">Brush</span>
            {BRUSH_ORDER.map((c) => (
              <BrushButton
                key={c}
                active={brush === c}
                disabled={readOnly}
                onClick={() => setBrush(c)}
                label={CONDITION_META[c].label}
                count={counts[c]}
                fill={CONDITION_META[c].fill}
                outline={CONDITION_META[c].outline}
              />
            ))}
            <button
              type="button"
              disabled={readOnly}
              onClick={() => setBrush("erase")}
              aria-pressed={brush === "erase"}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-sm pl-1.5 pr-2 text-sm font-medium transition-colors",
                brush === "erase"
                  ? "bg-secondary text-foreground shadow-raised"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
                readOnly && "cursor-not-allowed opacity-50",
              )}
            >
              <Eraser className="h-4 w-4" />
              Erase
            </button>
            <button
              type="button"
              onClick={() => setReadOnly((v) => !v)}
              className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-sm bg-card pl-1.5 pr-2 text-sm font-medium text-foreground shadow-raised hover:bg-secondary"
            >
              {readOnly ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
              {readOnly ? "Read-only" : "Editing"}
            </button>
          </div>

          {loading ? (
            <div aria-busy="true" aria-label="Loading" className="mx-auto aspect-[4/3] w-full max-w-md animate-pulse rounded-md bg-secondary" />
          ) : (
            <div className="odontogram-host mx-auto w-full max-w-md rounded-md p-2">
              <Odontogram
                key={`chart-${tick}-${readOnly ? "ro" : "rw"}`}
                singleSelect
                readOnly={readOnly}
                notation="FDI"
                showTooltip
                // Its own blues for an untouched, hovered and selected tooth, as tokens.
                colors={{ baseBlue: "var(--muted-foreground)", darkBlue: "var(--foreground)", lightBlue: "var(--secondary)" }}
                teethConditions={teethConditions}
                onChange={handleChange}
                styles={{ width: "100%", height: "auto" }}
              />
            </div>
          )}

          {!readOnly && (
            <p className="text-xs text-muted-foreground">
              Pick a brush above, then click any tooth to apply its condition. Click the same tooth again to clear it, or use <strong>Erase</strong>.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BrushButton({
  active, disabled, onClick, label, count, fill, outline,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
  count: number;
  fill: string;
  outline: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        // The chosen brush is a highlight (DESIGN.md → selection), its swatch says which colour it paints.
        "inline-flex h-7 items-center gap-1.5 rounded-sm px-2 text-sm font-medium transition-colors",
        active ? "bg-secondary text-foreground shadow-raised" : "text-muted-foreground hover:bg-accent hover:text-foreground",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span
        aria-hidden
        className="inline-block h-3 w-3 rounded-xs"
        style={{ background: fill, boxShadow: `inset 0 0 0 1.5px ${outline}` }}
      />
      {label}
      {count > 0 && (
        <span className="tabular text-[0.8125rem] text-muted-foreground">{count}</span>
      )}
    </button>
  );
}
