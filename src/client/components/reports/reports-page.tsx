import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays, CalendarRange, TrendingUp, Wallet, AlertTriangle, FlaskConical, Users, ListChecks,
} from "lucide-react";
import { api } from "@/api";
import { useApp } from "@/context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, colorClasses } from "@/lib/utils";
import type { ReportsSummary } from "@/types";

export function ReportsPage() {
  const app = useApp();
  const [data, setData] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api<ReportsSummary>("GET", "/api/reports/summary");
      setData(res);
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [app]);

  useEffect(() => { void load(); }, [load]);

  const toolbar = (
    <div className="flex min-h-10 shrink-0 items-center border-b bg-background px-4">
      <div className="flex min-w-0 items-baseline gap-2">
        <h1 className="text-sm font-semibold">Reports</h1>
        <p className="truncate text-[0.8125rem] text-muted-foreground">Practice KPIs · month-to-date</p>
      </div>
    </div>
  );

  if (loading || !data) {
    return (
      <div className="flex flex-1 flex-col overflow-hidden">
        {toolbar}
        {loading ? (
          // Loading is the shape of the answer: four tiles, then the cards.
          <div aria-busy="true" aria-label="Loading" className="mx-auto w-full max-w-[1280px] space-y-4 p-4 md:p-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[4.5rem] rounded-md" />)}
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {[0, 1].map((i) => <Skeleton key={i} className="h-44 rounded-md" />)}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-muted-foreground">The reports could not be loaded.</p>
            <Button variant="outline" onClick={() => void load()}>Try again</Button>
          </div>
        )}
      </div>
    );
  }

  const completedRate = data.month_appointments
    ? Math.round((data.month_completed / data.month_appointments) * 100)
    : 0;
  const noShowRate = data.month_appointments
    ? Math.round((data.month_no_shows / data.month_appointments) * 100)
    : 0;
  const collectionRate = data.month_production
    ? Math.round((data.month_collections / data.month_production) * 100)
    : 0;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {toolbar}

      <div className="flex-1 overflow-auto">
      <div className="mx-auto w-full max-w-[1280px] space-y-4 p-4 md:p-6">
        {/* KPI cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard icon={CalendarDays}  label="Today's appointments" value={data.today_appointments.toString()} />
          <KpiCard icon={CalendarRange} label="This week"             value={data.week_appointments.toString()} />
          <KpiCard icon={TrendingUp}    label="MTD production"        value={`$${data.month_production.toFixed(0)}`} sub={`${data.month_appointments} appts`} />
          <KpiCard icon={Wallet}        label="MTD collections"       value={`$${data.month_collections.toFixed(0)}`} sub={`${collectionRate}% of production`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Completion vs no-show */}
          <Card>
            <CardHeader>
              <CardTitle>Appointment outcomes (MTD)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Bar label="Completed" count={data.month_completed} total={data.month_appointments || 1} pct={completedRate} tone="emerald" />
              <Bar label="No-shows"  count={data.month_no_shows}  total={data.month_appointments || 1} pct={noShowRate}    tone="rose" />
              <Bar label="Cancelled" count={data.month_cancelled} total={data.month_appointments || 1} pct={Math.round((data.month_cancelled / (data.month_appointments || 1)) * 100)} tone="slate" />
            </CardContent>
          </Card>

          {/* Operational alerts */}
          <Card>
            <CardHeader>
              <CardTitle>Needs attention</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              <Alert icon={ListChecks} label="Patients on waiting list" value={data.waiting_list_count} tone={data.waiting_list_count > 0 ? "info" : "quiet"} />
              <Alert icon={FlaskConical} label="Overdue lab cases" value={data.overdue_lab_cases} tone={data.overdue_lab_cases > 0 ? "danger" : "quiet"} />
              <Alert icon={AlertTriangle} label="No-shows this month" value={data.month_no_shows} tone={data.month_no_shows > 0 ? "warning" : "quiet"} />
            </CardContent>
          </Card>
        </div>

        {/* Aged receivables */}
        <Card>
          <CardHeader>
            <CardTitle>Aged receivables</CardTitle>
            <p className="text-[0.8125rem] text-muted-foreground">Outstanding balances by days since invoice issue</p>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <ARBucket label="0–30 days"  amount={data.aged_receivables["0-30"]} />
            <ARBucket label="31–60 days" amount={data.aged_receivables["31-60"]} />
            <ARBucket label="61–90 days" amount={data.aged_receivables["61-90"]} tone="warning" />
            <ARBucket label="90+ days"   amount={data.aged_receivables["90+"]}   tone="danger" />
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* By treatment */}
          <Card>
            <CardHeader>
              <CardTitle>Top treatments (MTD)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.by_treatment.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">No appointments this month yet. Booked treatments show here.</p>
              ) : (
                data.by_treatment.slice(0, 8).map((row, i) => {
                  const max = data.by_treatment[0].n || 1;
                  return (
                    <Bar
                      key={`${row.name}-${i}`}
                      label={row.name}
                      count={row.n}
                      total={max}
                      pct={Math.round((row.n / max) * 100)}
                      tone="sky"
                    />
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* By marketing source */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" /> Patients by acquisition source
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.by_source.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">No patients yet. Each patient's source shows here.</p>
              ) : (
                data.by_source.slice(0, 8).map((row, i) => {
                  const max = data.by_source[0].n || 1;
                  return (
                    <Bar
                      key={`${row.source}-${i}`}
                      label={row.source}
                      count={row.n}
                      total={max}
                      pct={Math.round((row.n / max) * 100)}
                      tone="violet"
                    />
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </div>
  );
}

// A status tone (DESIGN.md → status hues): a tile or row is tinted only when
// the number is itself a status; a plain count stays white.
type Tone = "info" | "warning" | "danger" | "quiet";
const STATUS_TONE: Record<Tone, { bg: string; text: string }> = {
  info:    { bg: "bg-info-tint",        text: "text-info" },
  warning: { bg: "bg-warning-tint",     text: "text-warning" },
  danger:  { bg: "bg-destructive-tint", text: "text-destructive" },
  quiet:   { bg: "bg-secondary",        text: "text-muted-foreground" },
};

/** A stat tile (DESIGN.md signature 6): value first, the label under it, a
 *  14px icon top-right at half opacity. */
function KpiCard({ icon: Icon, label, value, sub }: {
  icon: typeof CalendarDays; label: string; value: string; sub?: string;
}) {
  return (
    <div className="relative rounded-md bg-card px-3 py-2.5 shadow-edge">
      <Icon aria-hidden className="absolute right-3 top-3 h-3.5 w-3.5 text-muted-foreground opacity-50" />
      <div className="tabular text-xl font-semibold leading-tight">{value}</div>
      <div className="mt-1 text-[0.8125rem] text-muted-foreground">{label}</div>
      <div className="tabular h-4 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

/** A horizontal bar in a category family: its solid on a sunken track. */
function Bar({ label, count, total, pct, tone }: { label: string; count: number; total: number; pct: number; tone: "sky" | "emerald" | "rose" | "slate" | "violet" }) {
  const palette = colorClasses(tone);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-[0.8125rem]">
        <span className="truncate font-medium">{label}</span>
        <span className="tabular text-muted-foreground">{count} · {pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", palette.dot)} style={{ width: `${Math.min(100, (count / Math.max(total, 1)) * 100)}%` }} />
      </div>
    </div>
  );
}

function Alert({ icon: Icon, label, value, tone }: { icon: typeof ListChecks; label: string; value: number; tone: Tone }) {
  const t = STATUS_TONE[tone];
  return (
    <div className={cn("flex h-9 items-center justify-between rounded-sm px-3", t.bg)}>
      <span className={cn("flex items-center gap-2 text-sm font-medium", tone === "quiet" ? "text-foreground" : t.text)}>
        <Icon className="h-4 w-4" />
        {label}
      </span>
      <span className={cn("tabular text-[0.9375rem] font-semibold", tone === "quiet" ? "text-muted-foreground" : t.text)}>{value}</span>
    </div>
  );
}

/** An aged-receivables tile: white while empty or young, tinted once an
 *  old balance is itself a warning. */
function ARBucket({ label, amount, tone }: { label: string; amount: number; tone?: "warning" | "danger" }) {
  const t = tone && amount > 0 ? STATUS_TONE[tone] : null;
  return (
    <div className={cn("rounded-md px-3 py-2.5", t ? t.bg : "bg-card shadow-edge")}>
      <div className={cn("tabular text-xl font-semibold leading-tight", t?.text)}>${amount.toFixed(0)}</div>
      <div className="mt-1 text-[0.8125rem] text-muted-foreground">{label}</div>
    </div>
  );
}
