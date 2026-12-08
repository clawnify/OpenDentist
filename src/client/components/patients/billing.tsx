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
import { cn, colorClasses, formatDate } from "@/lib/utils";
import type { Invoice } from "@/types";

// Status tones (DESIGN.md → status hues): tint fill, same-hue text.
const STATUS_STYLE: Record<Invoice["status"], string> = {
  open: "bg-warning-tint text-warning",
  paid: "bg-success-tint text-success",
  void: "bg-secondary text-muted-foreground",
};

export function Billing({ patientId }: { patientId: number }) {
  const app = useApp();
  const ask = useConfirm();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await api<{ invoices: Invoice[] }>("GET", `/api/patients/${patientId}/invoices`);
        setInvoices(data.invoices);
      } catch (err) {
        app.setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [patientId, app]);

  const summary = useMemo(() => {
    let billed = 0;
    let paid = 0;
    for (const i of invoices) {
      if (i.status === "void") continue;
      billed += i.total;
      paid += i.amount_paid;
    }
    return { billed, paid, balance: billed - paid };
  }, [invoices]);

  async function addInvoice(e: React.FormEvent) {
    e.preventDefault();
    const t = parseFloat(total || "0") || 0;
    if (t <= 0) {
      app.setError("Enter an amount greater than 0");
      return;
    }
    setAdding(true);
    try {
      const res = await api<{ invoice: Invoice }>("POST", "/api/invoices", {
        patient_id: patientId,
        total: t,
      });
      setInvoices((prev) => [res.invoice, ...prev]);
      setTotal("");
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function setStatus(id: number, status: Invoice["status"]) {
    try {
      const patch: Partial<Invoice> = { status };
      if (status === "paid") {
        const inv = invoices.find((i) => i.id === id);
        if (inv) patch.amount_paid = inv.total;
      }
      const res = await api<{ invoice: Invoice }>("PUT", `/api/invoices/${id}`, patch);
      setInvoices((prev) => prev.map((i) => (i.id === id ? res.invoice : i)));
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  async function remove(id: number) {
    const inv = invoices.find((i) => i.id === id);
    const when = inv ? formatDate(inv.issued_at, { year: "numeric", month: "short", day: "numeric" }) : "";
    if (!(await ask({
      title: inv ? `Delete the invoice from ${when} for $${inv.total.toFixed(2)}?` : "Delete this invoice?",
      description: "It no longer counts toward the patient's balance.",
    }))) return;
    try {
      await api("DELETE", `/api/invoices/${id}`);
      setInvoices((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryStat label="Billed"  amount={summary.billed}  tone="sky" />
        <SummaryStat label="Paid"    amount={summary.paid}    tone="emerald" />
        <SummaryStat label="Balance" amount={summary.balance} tone={summary.balance > 0 ? "rose" : "slate"} alarming={summary.balance > 0} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={addInvoice} className="grid grid-cols-1 items-end gap-2 rounded-md bg-secondary p-3 sm:grid-cols-[1fr_auto]">
            <div className="grid gap-1.5">
              <Label>Quick invoice total</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <Button type="submit" disabled={adding} size="lg">
              <Plus />
              Add invoice
            </Button>
          </form>

          {loading ? (
            <div aria-busy="true" aria-label="Loading" className="space-y-3 py-2">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-3 w-full max-w-lg" />)}
            </div>
          ) : invoices.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No invoices yet. Enter a total above to bill the patient.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[0.8125rem]">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0">Issued</th>
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0 text-right">Total</th>
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0 text-right">Paid</th>
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0 text-right">Balance</th>
                    <th className="h-8 px-3 font-medium first:pl-0 last:pr-0">Status</th>
                    <th className="h-8 px-3 last:pr-0"></th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((i) => {
                    const balance = i.total - i.amount_paid;
                    return (
                      <tr key={i.id} className="border-b border-rule last:border-0">
                        <td className="tabular h-9 px-3 py-1 first:pl-0">{formatDate(i.issued_at, { year: "numeric", month: "short", day: "numeric" })}</td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0 text-right tabular-nums">${i.total.toFixed(2)}</td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0 text-right tabular-nums text-success">${i.amount_paid.toFixed(2)}</td>
                        <td className={cn("h-9 px-3 py-1 first:pl-0 last:pr-0 text-right tabular-nums", balance > 0 ? "text-destructive" : "text-muted-foreground")}>
                          ${balance.toFixed(2)}
                        </td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0">
                          <Select value={i.status} onValueChange={(v) => setStatus(i.id, v as Invoice["status"])}>
                            <SelectTrigger aria-label="Status" className={cn("h-7 w-[110px] text-[0.8125rem] font-medium shadow-none", STATUS_STYLE[i.status])}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="open">Open</SelectItem>
                              <SelectItem value="paid">Paid</SelectItem>
                              <SelectItem value="void">Void</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="h-9 px-3 py-1 first:pl-0 last:pr-0 text-right">
                          <IconButton label="Delete invoice" onClick={() => remove(i.id)}>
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

/** A stat tile (DESIGN.md signature 6): the value first, its label under it.
 *  An outstanding balance is alarming data, so its value is danger text. */
function SummaryStat({ label, amount, tone, alarming }: { label: string; amount: number; tone: "sky" | "emerald" | "rose" | "slate"; alarming?: boolean }) {
  const palette = colorClasses(tone);
  return (
    <div className="rounded-md bg-card px-3 py-2.5 shadow-edge">
      <div className={cn("tabular text-xl font-semibold leading-tight", alarming && "text-destructive")}>${amount.toFixed(2)}</div>
      <div className="section-label mt-1 flex items-center gap-1.5">
        <span aria-hidden className={cn("size-2 rounded-full", palette.dot)} />
        {label}
      </div>
    </div>
  );
}
