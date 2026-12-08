import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, FlaskConical, AlertTriangle } from "lucide-react";
import { api } from "@/api";
import { useApp } from "@/context";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatDate } from "@/lib/utils";
import type { LabCase, LabStatus, Patient } from "@/types";

const STATUSES: LabStatus[] = ["sent", "in_lab", "received", "seated", "cancelled"];
const CASE_TYPES = ["Crown", "Bridge", "Inlay/Onlay", "Veneer", "Denture", "Partial", "Aligner", "Night Guard", "Implant Abutment", "Other"];

// Status tones (DESIGN.md → status hues and category families): tint fill,
// same-hue text. Seated is done, cancelled is quiet.
const STATUS_STYLE: Record<LabStatus, string> = {
  sent:      "bg-warning-tint text-warning",
  in_lab:    "bg-info-tint text-info",
  received:  "bg-success-tint text-success",
  seated:    "bg-cat-1-tint text-cat-1-text",
  cancelled: "bg-secondary text-muted-foreground",
};

export function LabPage({ navigate }: { navigate: (to: string) => void }) {
  const app = useApp();
  const ask = useConfirm();
  const [cases, setCases] = useState<LabCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<LabStatus | "all">("all");
  const [editing, setEditing] = useState<LabCase | null>(null);
  const [creating, setCreating] = useState(false);

  async function load() {
    try {
      setLoading(true);
      const url = statusFilter === "all" ? "/api/lab-cases" : `/api/lab-cases?status=${statusFilter}`;
      const data = await api<{ cases: LabCase[] }>("GET", url);
      setCases(data.cases);
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const overdueCount = useMemo(() => {
    const now = new Date().toISOString();
    return cases.filter((c) => c.due_at && c.due_at < now && !c.received_at && c.status !== "cancelled").length;
  }, [cases]);

  async function setStatus(id: number, status: LabStatus) {
    try {
      const patch: Partial<LabCase> = { status };
      if (status === "received" && !cases.find((c) => c.id === id)?.received_at) {
        patch.received_at = new Date().toISOString();
      }
      if (status === "seated") {
        patch.seated_at = new Date().toISOString();
      }
      const res = await api<{ case: LabCase }>("PUT", `/api/lab-cases/${id}`, patch);
      setCases((prev) => prev.map((c) => (c.id === id ? res.case : c)));
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  async function remove(id: number) {
    const c = cases.find((x) => x.id === id);
    if (!(await ask({
      title: c ? `Delete the ${c.case_type.toLowerCase()} case for ${c.first_name} ${c.last_name}?` : "Delete this lab case?",
      description: "It is removed from the lab list.",
    }))) return;
    try {
      await api("DELETE", `/api/lab-cases/${id}`);
      setCases((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b bg-background px-4 py-1 md:py-0">
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="flex items-center gap-2 self-center text-sm font-semibold">
            <FlaskConical className="h-4 w-4 text-muted-foreground" /> Lab cases
          </h1>
          {!loading && (
            <span className="tabular text-[0.8125rem] text-muted-foreground">{cases.length}</span>
          )}
          {overdueCount > 0 && (
            <span className="tabular inline-flex h-5 items-center gap-1 self-center rounded-full bg-destructive-tint px-2 text-[0.8125rem] font-medium text-destructive">
              <AlertTriangle className="h-3 w-3" />
              {overdueCount} overdue
            </span>
          )}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as LabStatus | "all")}>
            <SelectTrigger aria-label="Filter by status" className="h-7 w-40 shadow-raised"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{labelFor(s)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={() => setCreating(true)}>
            <Plus /> New case
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
            {loading ? (
              <div aria-busy="true" aria-label="Loading" className="space-y-4 px-4 py-4">
                {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-3 w-full max-w-3xl" />)}
              </div>
            ) : cases.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                {statusFilter === "all" ? (
                  <>
                    <p className="text-[0.9375rem] font-semibold">No lab cases yet</p>
                    <p className="text-sm text-muted-foreground">Log a crown, bridge or aligner when it goes to the lab, and track it until it is seated.</p>
                    <Button variant="outline" onClick={() => setCreating(true)}><Plus /> Log a lab case</Button>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">No cases are {labelFor(statusFilter).toLowerCase()}.</p>
                    <Button variant="outline" onClick={() => setStatusFilter("all")}>Show all statuses</Button>
                  </>
                )}
              </div>
            ) : (
              <table className="w-full text-[0.8125rem]">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4">Patient</th>
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4">Lab</th>
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4">Case</th>
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4">Tooth</th>
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4">Sent</th>
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4">Due</th>
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4 text-right">Fee</th>
                    <th className="h-8 px-3 font-medium first:pl-4 last:pr-4">Status</th>
                    <th className="h-8 px-3 last:pr-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => {
                    const overdue = c.due_at && c.due_at < new Date().toISOString() && !c.received_at && c.status !== "cancelled";
                    return (
                      <tr key={c.id} className="border-b border-rule hover:bg-secondary">
                        <td className="h-8 px-3 py-1 first:pl-4 last:pr-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/patients/${c.patient_id}`)}
                            className="font-medium hover:underline"
                          >
                            {c.first_name} {c.last_name}
                          </button>
                        </td>
                        <td className="h-8 px-3 py-1 first:pl-4 last:pr-2">{c.lab_name}</td>
                        <td className="h-8 px-3 py-1 first:pl-4 last:pr-2">
                          <button type="button" onClick={() => setEditing(c)} className="text-foreground hover:underline">
                            {c.case_type}
                          </button>
                          {c.shade && <span className="ml-1 text-muted-foreground">· {c.shade}</span>}
                        </td>
                        <td className="tabular h-8 px-3 py-1 text-muted-foreground">{c.tooth ?? "—"}</td>
                        <td className="tabular h-8 px-3 py-1 text-muted-foreground">{c.sent_at ? formatDate(c.sent_at) : "—"}</td>
                        <td className={cn("tabular h-8 px-3 py-1", overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
                          {c.due_at ? formatDate(c.due_at) : "—"}
                        </td>
                        <td className="h-8 px-3 py-1 first:pl-4 last:pr-2 text-right tabular-nums">${c.fee.toFixed(2)}</td>
                        <td className="h-8 px-3 py-1 first:pl-4 last:pr-2">
                          <Select value={c.status} onValueChange={(v) => setStatus(c.id, v as LabStatus)}>
                            <SelectTrigger aria-label="Status" className={cn("h-7 w-[120px] text-[0.8125rem] font-medium shadow-none", STATUS_STYLE[c.status])}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {STATUSES.map((s) => <SelectItem key={s} value={s}>{labelFor(s)}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="h-8 px-3 py-1 first:pl-4 last:pr-2 text-right">
                          <IconButton label="Delete case" onClick={() => remove(c.id)}>
                            <Trash2 />
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
      </div>

      <LabCaseDialog
        open={creating || !!editing}
        onOpenChange={(o) => { if (!o) { setCreating(false); setEditing(null); } }}
        caseRow={editing}
        onSaved={(c) => {
          if (editing) {
            setCases((prev) => prev.map((x) => (x.id === c.id ? c : x)));
          } else {
            setCases((prev) => [c, ...prev]);
          }
          setCreating(false);
          setEditing(null);
        }}
      />
    </div>
  );
}

function labelFor(s: LabStatus): string {
  if (s === "in_lab") return "In lab";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── Lab case dialog ────────────────────────────────────────────────

function LabCaseDialog({
  open, onOpenChange, caseRow, onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  caseRow: LabCase | null;
  onSaved: (c: LabCase) => void;
}) {
  const app = useApp();
  const [patientId, setPatientId] = useState<number | null>(null);
  const [patientLabel, setPatientLabel] = useState("");
  const [results, setResults] = useState<Patient[]>([]);
  const [labName, setLabName] = useState("");
  const [caseType, setCaseType] = useState("Crown");
  const [tooth, setTooth] = useState("");
  const [shade, setShade] = useState("");
  const [fee, setFee] = useState("");
  const [sentAt, setSentAt] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [practitionerId, setPractitionerId] = useState<string>("none");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (caseRow) {
      setPatientId(caseRow.patient_id);
      setPatientLabel(`${caseRow.first_name ?? ""} ${caseRow.last_name ?? ""}`.trim());
      setLabName(caseRow.lab_name);
      setCaseType(caseRow.case_type);
      setTooth(caseRow.tooth ?? "");
      setShade(caseRow.shade ?? "");
      setFee(caseRow.fee.toString());
      setSentAt(caseRow.sent_at ? caseRow.sent_at.slice(0, 10) : "");
      setDueAt(caseRow.due_at ? caseRow.due_at.slice(0, 10) : "");
      setPractitionerId(caseRow.practitioner_id?.toString() ?? "none");
      setNotes(caseRow.notes ?? "");
    } else {
      setPatientId(null);
      setPatientLabel("");
      setLabName("");
      setCaseType("Crown");
      setTooth("");
      setShade("");
      setFee("");
      setSentAt(new Date().toISOString().slice(0, 10));
      setDueAt("");
      setPractitionerId("none");
      setNotes("");
    }
  }, [open, caseRow]);

  useEffect(() => {
    const q = patientLabel.trim();
    if (!q || patientId) { setResults([]); return; }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const r = await api<{ patients: Patient[] }>("GET", `/api/patients?q=${encodeURIComponent(q)}`);
        if (!cancelled) setResults(r.patients.slice(0, 5));
      } catch { /* ignore */ }
    }, 200);
    return () => { cancelled = true; clearTimeout(t); };
  }, [patientLabel, patientId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId) {
      app.setError("Pick a patient");
      return;
    }
    setBusy(true);
    try {
      const body = {
        patient_id: patientId,
        practitioner_id: practitionerId === "none" ? null : parseInt(practitionerId, 10),
        lab_name: labName.trim(),
        case_type: caseType,
        tooth: tooth.trim() || null,
        shade: shade.trim() || null,
        fee: parseFloat(fee) || 0,
        sent_at: sentAt ? `${sentAt}T00:00:00` : null,
        due_at: dueAt ? `${dueAt}T00:00:00` : null,
        notes: notes.trim() || null,
      };
      const res = caseRow
        ? await api<{ case: LabCase }>("PUT", `/api/lab-cases/${caseRow.id}`, body)
        : await api<{ case: LabCase }>("POST", "/api/lab-cases", body);
      onSaved(res.case);
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{caseRow ? "Edit lab case" : "New lab case"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-1.5">
            <Label>Patient *</Label>
            <div className="relative">
              <Input
                value={patientLabel}
                onChange={(e) => { setPatientLabel(e.target.value); setPatientId(null); }}
                placeholder="Type a name…"
              />
              {results.length > 0 && !patientId && (
                <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-md bg-popover p-1 shadow-float">
                  {results.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { setPatientId(p.id); setPatientLabel(`${p.first_name} ${p.last_name}`); setResults([]); }}
                      className="block w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                    >
                      <div className="font-medium">{p.first_name} {p.last_name}</div>
                      <div className="text-xs text-muted-foreground">{p.date_of_birth ?? p.email ?? p.phone ?? "—"}</div>
                    </button>
                  ))}
                </div>
              )}
              {patientLabel && !patientId && results.length === 0 && (
                <p className="mt-1 text-xs text-muted-foreground">A new patient will be created on save.</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Lab *">
              <Input value={labName} onChange={(e) => setLabName(e.target.value)} placeholder="e.g. Glidewell" required />
            </Field>
            <Field label="Case type">
              <Select value={caseType} onValueChange={setCaseType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CASE_TYPES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Tooth"><Input value={tooth} onChange={(e) => setTooth(e.target.value)} placeholder="e.g. 14" /></Field>
            <Field label="Shade"><Input value={shade} onChange={(e) => setShade(e.target.value)} placeholder="e.g. A2" /></Field>
            <Field label="Fee"><Input type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} /></Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Sent"><Input type="date" value={sentAt} onChange={(e) => setSentAt(e.target.value)} /></Field>
            <Field label="Due"><Input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></Field>
            <Field label="Practitioner">
              <Select value={practitionerId} onValueChange={setPractitionerId}>
                <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {app.practitioners.map((p) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Notes">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </Field>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : caseRow ? "Save" : "Create"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
