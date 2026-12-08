import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/api";
import { useApp } from "@/context";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn, colorClasses } from "@/lib/utils";
import type { TreatmentPlanItem, TreatmentPlanStatus } from "@/types";

const STATUSES: TreatmentPlanStatus[] = ["planned", "accepted", "completed", "declined"];
// Status tones (DESIGN.md → status hues): tint fill, same-hue text.
const STATUS_STYLE: Record<TreatmentPlanStatus, string> = {
  planned:   "bg-info-tint text-info",
  accepted:  "bg-success-tint text-success",
  completed: "bg-secondary text-muted-foreground",
  declined:  "bg-destructive-tint text-destructive",
};

export function TreatmentPlan({ patientId }: { patientId: number }) {
  const app = useApp();
  const ask = useConfirm();
  const [items, setItems] = useState<TreatmentPlanItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state for the inline "add row".
  const [treatmentTypeId, setTreatmentTypeId] = useState<string>("none");
  const [tooth, setTooth] = useState("");
  const [fee, setFee] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await api<{ items: TreatmentPlanItem[] }>(
          "GET",
          `/api/patients/${patientId}/treatment-plan`,
        );
        setItems(data.items);
      } catch (err) {
        app.setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [patientId, app]);

  // Default the fee field when picking a treatment type.
  useEffect(() => {
    if (treatmentTypeId === "none") return;
    const tt = app.treatmentTypes.find((t) => t.id === parseInt(treatmentTypeId, 10));
    if (tt && !fee) setFee(String(tt.default_fee));
  }, [treatmentTypeId, app.treatmentTypes, fee]);

  const totals = useMemo(() => {
    const sum = (s: TreatmentPlanStatus) =>
      items.filter((i) => i.status === s).reduce((acc, i) => acc + i.fee, 0);
    return {
      planned: sum("planned"),
      accepted: sum("accepted"),
      completed: sum("completed"),
    };
  }, [items]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const tt = treatmentTypeId === "none" ? null : parseInt(treatmentTypeId, 10);
      const f = parseFloat(fee || "0") || 0;
      const res = await api<{ item: TreatmentPlanItem }>("POST", "/api/treatment-plan-items", {
        patient_id: patientId,
        treatment_type_id: tt,
        tooth: tooth.trim() || null,
        fee: f,
      });
      setItems((prev) => [...prev, res.item]);
      setTooth("");
      setFee("");
      setTreatmentTypeId("none");
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function setStatus(id: number, status: TreatmentPlanStatus) {
    try {
      const res = await api<{ item: TreatmentPlanItem }>("PUT", `/api/treatment-plan-items/${id}`, { status });
      setItems((prev) => prev.map((i) => (i.id === id ? res.item : i)));
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  async function remove(id: number) {
    const item = items.find((i) => i.id === id);
    const what = [item?.treatment_name ?? "this plan item", item?.tooth ? `on tooth ${item.tooth}` : ""].filter(Boolean).join(" ");
    if (!(await ask({ title: `Remove ${what} from the plan?`, confirmLabel: "Remove" }))) return;
    try {
      await api("DELETE", `/api/treatment-plan-items/${id}`);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Planned"   amount={totals.planned}   tone="sky" />
        <SummaryCard label="Accepted"  amount={totals.accepted}  tone="emerald" />
        <SummaryCard label="Completed" amount={totals.completed} tone="slate" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Treatment plan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={addItem} className="grid grid-cols-1 items-end gap-2 rounded-md bg-secondary p-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
            <div className="grid gap-1.5">
              <Label>Treatment</Label>
              <Select value={treatmentTypeId} onValueChange={setTreatmentTypeId}>
                <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {app.treatmentTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id.toString()}>{t.code} · {t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Tooth</Label>
              <Input value={tooth} onChange={(e) => setTooth(e.target.value)} placeholder="e.g. 14" />
            </div>
            <div className="grid gap-1.5">
              <Label>Fee</Label>
              <Input type="number" step="0.01" min="0" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="0.00" />
            </div>
            <Button type="submit" disabled={adding} size="lg">
              <Plus />
              Add
            </Button>
          </form>

          {loading ? (
            <div aria-busy="true" aria-label="Loading" className="space-y-3 py-2">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-3 w-full max-w-lg" />)}
            </div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No plan items yet. Add a treatment above to start the plan.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[0.8125rem]">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0">Treatment</th>
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0">Tooth</th>
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0 text-right">Fee</th>
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0">Status</th>
                    <th className="h-8 px-3 last:pr-0"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => {
                    const palette = colorClasses(i.treatment_color || "sky");
                    return (
                      <tr key={i.id} className="border-b border-rule last:border-0">
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0">
                          <div className="flex items-center gap-2">
                            <span className={cn("inline-block h-2 w-2 rounded-full", palette.dot)} />
                            <span className="font-medium">
                              {i.treatment_name ?? "—"}
                            </span>
                            {i.treatment_code && (
                              <Badge variant="secondary">{i.treatment_code}</Badge>
                            )}
                          </div>
                        </td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0">{i.tooth ?? "—"}</td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0 text-right tabular-nums">${i.fee.toFixed(2)}</td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0">
                          <Select value={i.status} onValueChange={(v) => setStatus(i.id, v as TreatmentPlanStatus)}>
                            <SelectTrigger aria-label="Status" className={cn("h-7 w-[140px] text-[0.8125rem] font-medium shadow-none", STATUS_STYLE[i.status])}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {STATUSES.map((s) => (
                                <SelectItem key={s} value={s}>{capitalize(s)}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0 text-right">
                          <IconButton label="Remove from plan" onClick={() => remove(i.id)}>
                            <Trash2 />
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** A stat tile (DESIGN.md signature 6): the value first, its label under it. */
function SummaryCard({ label, amount, tone }: { label: string; amount: number; tone: "sky" | "emerald" | "slate" }) {
  const palette = colorClasses(tone);
  return (
    <div className="rounded-md bg-card px-3 py-2.5 shadow-edge">
      <div className="tabular text-xl font-semibold leading-tight">${amount.toFixed(2)}</div>
      <div className="section-label mt-1 flex items-center gap-1.5">
        <span aria-hidden className={cn("size-2 rounded-full", palette.dot)} />
        {label}
      </div>
    </div>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
