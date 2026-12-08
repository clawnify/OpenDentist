import { useEffect, useState } from "react";
import { Plus, Trash2, ChevronRight, ChevronLeft, ListChecks, CalendarPlus } from "lucide-react";
import { useApp } from "@/context";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn, colorClasses, formatDate } from "@/lib/utils";
import type { AppointmentToMake, Patient, ToMakeSource, WaitingListEntry } from "@/types";

const TO_MAKE_SOURCES: ToMakeSource[] = ["reception", "patient", "system"];

export function AgendaSidePanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  if (!open) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            className="flex w-8 shrink-0 items-center justify-center self-stretch border-l bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Expand side panel"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="left">Expand side panel</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <aside className="flex min-h-0 w-full shrink-0 flex-col bg-background md:w-80 md:border-l">
      <div className="flex h-10 shrink-0 items-center justify-between border-b pl-4 pr-2">
        <span className="text-sm font-semibold">Side panel</span>
        <IconButton label="Collapse side panel" onClick={() => onOpenChange(false)}>
          <ChevronRight />
        </IconButton>
      </div>
      <Tabs defaultValue="waiting" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-4 mt-3">
          <TabsTrigger value="waiting" className="flex-1">
            <ListChecks className="h-3.5 w-3.5" /> Waiting list
          </TabsTrigger>
          <TabsTrigger value="to-make" className="flex-1">
            <CalendarPlus className="h-3.5 w-3.5" /> To make
          </TabsTrigger>
        </TabsList>
        <TabsContent value="waiting" className="flex-1 overflow-auto px-4 pb-4">
          <WaitingListPanel />
        </TabsContent>
        <TabsContent value="to-make" className="flex-1 overflow-auto px-4 pb-4">
          <ToMakePanel />
        </TabsContent>
      </Tabs>
    </aside>
  );
}

// ── Waiting list ──────────────────────────────────────────────────

function WaitingListPanel() {
  const app = useApp();
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-3">
      <div className="text-xs text-muted-foreground">
        Patients ready to be slotted into a sooner opening.
      </div>
      <Button variant="outline" onClick={() => setAdding(true)} className="w-full has-[>svg:first-child]:pl-2">
        <Plus className="h-4 w-4" /> Add to waiting list
      </Button>
      {adding && <AddWaitingListForm onClose={() => setAdding(false)} />}

      {app.waitingList.length === 0 && !adding ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Waiting list is empty.
        </p>
      ) : (
        <div className="space-y-2">
          {app.waitingList.map((w) => (
            <WaitingListRow key={w.id} entry={w} />
          ))}
        </div>
      )}
    </div>
  );
}

function WaitingListRow({ entry }: { entry: WaitingListEntry }) {
  const app = useApp();
  const ask = useConfirm();
  const palette = colorClasses(entry.treatment_color || "sky");
  async function remove() {
    if (!(await ask({ title: `Remove ${entry.first_name} ${entry.last_name} from the waiting list?`, confirmLabel: "Remove" }))) return;
    try {
      await api("DELETE", `/api/waiting-list/${entry.id}`);
      await app.refreshSidePanels();
    } catch (err) {
      app.setError((err as Error).message);
    }
  }
  return (
    <Card>
      <CardContent className="space-y-1 p-3 text-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-medium">{entry.first_name} {entry.last_name}</div>
            {entry.date_of_birth && (
              <div className="text-xs text-muted-foreground">{formatDate(entry.date_of_birth)}</div>
            )}
          </div>
          <IconButton label="Remove" onClick={remove} className="-mr-1 -mt-1">
            <Trash2 />
          </IconButton>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {entry.treatment_name && (
            <span className={cn("inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-[0.8125rem] font-medium leading-5", palette.bg, palette.text)}>
              <span className={cn("inline-block h-1.5 w-1.5 rounded-full", palette.dot)} />
              {entry.treatment_name}
            </span>
          )}
          <span className="text-muted-foreground">{entry.duration_minutes} min</span>
          {entry.practitioner_name && (
            <span className="text-muted-foreground">· {entry.practitioner_name}</span>
          )}
        </div>
        {entry.notes && <p className="text-xs text-muted-foreground">{entry.notes}</p>}
      </CardContent>
    </Card>
  );
}

function AddWaitingListForm({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [patientLabel, setPatientLabel] = useState("");
  const [patientId, setPatientId] = useState<number | null>(null);
  const [results, setResults] = useState<Patient[]>([]);
  const [treatmentTypeId, setTreatmentTypeId] = useState<string>("none");
  const [practitionerId, setPractitionerId] = useState<string>("none");
  const [duration, setDuration] = useState("30");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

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
    if (!patientId && !patientLabel.trim()) {
      app.setError("Type a patient name");
      return;
    }
    setBusy(true);
    try {
      let pid = patientId;
      if (!pid) {
        const [first, ...rest] = patientLabel.trim().split(/\s+/);
        const created = await app.createPatient({
          first_name: first,
          last_name: rest.join(" ") || "(unknown)",
        });
        pid = created.id;
      }
      await api("POST", "/api/waiting-list", {
        patient_id: pid,
        treatment_type_id: treatmentTypeId === "none" ? null : parseInt(treatmentTypeId, 10),
        preferred_practitioner_id: practitionerId === "none" ? null : parseInt(practitionerId, 10),
        duration_minutes: parseInt(duration, 10) || 30,
        notes: notes.trim() || null,
      });
      await app.refreshSidePanels();
      onClose();
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-md bg-card p-3 shadow-edge">
      <FieldSm label="Patient">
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
      </FieldSm>
      <FieldSm label="Treatment">
        <Select value={treatmentTypeId} onValueChange={setTreatmentTypeId}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">— None —</SelectItem>
            {app.treatmentTypes.map((t) => <SelectItem key={t.id} value={t.id.toString()}>{t.code} · {t.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </FieldSm>
      <FieldSm label="Practitioner">
        <Select value={practitionerId} onValueChange={setPractitionerId}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">— Any —</SelectItem>
            {app.practitioners.map((p) => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </FieldSm>
      <FieldSm label="Duration (min)">
        <Input type="number" min="5" value={duration} onChange={(e) => setDuration(e.target.value)} />
      </FieldSm>
      <FieldSm label="Notes">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </FieldSm>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={busy}>Add</Button>
      </div>
    </form>
  );
}

// ── Appointments to make ──────────────────────────────────────────

function ToMakePanel() {
  const app = useApp();
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<ToMakeSource | "all">("all");

  const visible = filter === "all"
    ? app.appointmentsToMake
    : app.appointmentsToMake.filter((a) => a.source === filter);

  return (
    <div className="space-y-3">
      <div className="text-xs text-muted-foreground">
        Recall and follow-up bookings to schedule.
      </div>
      <div className="flex flex-wrap gap-1">
        <Pill active={filter === "all"} onClick={() => setFilter("all")}>All ({app.appointmentsToMake.length})</Pill>
        {TO_MAKE_SOURCES.map((s) => (
          <Pill key={s} active={filter === s} onClick={() => setFilter(s)}>
            {capitalize(s)} ({app.appointmentsToMake.filter((a) => a.source === s).length})
          </Pill>
        ))}
      </div>
      <Button variant="outline" onClick={() => setAdding(true)} className="w-full has-[>svg:first-child]:pl-2">
        <Plus className="h-4 w-4" /> New entry
      </Button>
      {adding && <AddToMakeForm onClose={() => setAdding(false)} />}

      {visible.length === 0 && !adding ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {filter === "all" ? "Nothing to schedule." : `Nothing from ${filter}.`}
        </p>
      ) : (
        <div className="space-y-2">
          {visible.map((a) => <ToMakeRow key={a.id} entry={a} />)}
        </div>
      )}
    </div>
  );
}

function ToMakeRow({ entry }: { entry: AppointmentToMake }) {
  const app = useApp();
  const ask = useConfirm();
  const palette = colorClasses(entry.treatment_color || "sky");
  async function remove() {
    if (!(await ask({ title: `Remove ${entry.first_name} ${entry.last_name} from appointments to make?`, confirmLabel: "Remove" }))) return;
    try {
      await api("DELETE", `/api/appointments-to-make/${entry.id}`);
      await app.refreshSidePanels();
    } catch (err) {
      app.setError((err as Error).message);
    }
  }
  return (
    <Card>
      <CardContent className="space-y-1 p-3 text-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-medium">{entry.first_name} {entry.last_name}</div>
            {entry.date_of_birth && (
              <div className="text-xs text-muted-foreground">{formatDate(entry.date_of_birth)}</div>
            )}
          </div>
          <IconButton label="Remove" onClick={remove} className="-mr-1 -mt-1">
            <Trash2 />
          </IconButton>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {entry.treatment_name && (
            <span className={cn("inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-[0.8125rem] font-medium leading-5", palette.bg, palette.text)}>
              <span className={cn("inline-block h-1.5 w-1.5 rounded-full", palette.dot)} />
              {entry.treatment_name}
            </span>
          )}
          <span className="text-muted-foreground">via {entry.source}</span>
          {entry.due_after && (
            <span className="text-muted-foreground">· due after {formatDate(entry.due_after)}</span>
          )}
        </div>
        {entry.notes && <p className="text-xs text-muted-foreground">{entry.notes}</p>}
      </CardContent>
    </Card>
  );
}

function AddToMakeForm({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [patientLabel, setPatientLabel] = useState("");
  const [patientId, setPatientId] = useState<number | null>(null);
  const [results, setResults] = useState<Patient[]>([]);
  const [treatmentTypeId, setTreatmentTypeId] = useState("none");
  const [source, setSource] = useState<ToMakeSource>("reception");
  const [dueAfter, setDueAfter] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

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
    if (!patientId && !patientLabel.trim()) {
      app.setError("Type a patient name");
      return;
    }
    setBusy(true);
    try {
      let pid = patientId;
      if (!pid) {
        const [first, ...rest] = patientLabel.trim().split(/\s+/);
        const created = await app.createPatient({
          first_name: first,
          last_name: rest.join(" ") || "(unknown)",
        });
        pid = created.id;
      }
      await api("POST", "/api/appointments-to-make", {
        patient_id: pid,
        treatment_type_id: treatmentTypeId === "none" ? null : parseInt(treatmentTypeId, 10),
        source,
        due_after: dueAfter || null,
        notes: notes.trim() || null,
      });
      await app.refreshSidePanels();
      onClose();
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-md bg-card p-3 shadow-edge">
      <FieldSm label="Patient">
        <div className="relative">
          <Input value={patientLabel} onChange={(e) => { setPatientLabel(e.target.value); setPatientId(null); }} placeholder="Type a name…" />
          {results.length > 0 && !patientId && (
            <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-md bg-popover p-1 shadow-float">
              {results.map((p) => (
                <button key={p.id} type="button" onClick={() => { setPatientId(p.id); setPatientLabel(`${p.first_name} ${p.last_name}`); setResults([]); }} className="block w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent">
                  <div className="font-medium">{p.first_name} {p.last_name}</div>
                  <div className="text-xs text-muted-foreground">{p.date_of_birth ?? p.email ?? p.phone ?? "—"}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </FieldSm>
      <FieldSm label="Treatment">
        <Select value={treatmentTypeId} onValueChange={setTreatmentTypeId}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">— None —</SelectItem>
            {app.treatmentTypes.map((t) => <SelectItem key={t.id} value={t.id.toString()}>{t.code} · {t.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </FieldSm>
      <FieldSm label="Source">
        <Select value={source} onValueChange={(v) => setSource(v as ToMakeSource)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {TO_MAKE_SOURCES.map((s) => <SelectItem key={s} value={s}>{capitalize(s)}</SelectItem>)}
          </SelectContent>
        </Select>
      </FieldSm>
      <FieldSm label="Due after">
        <Input type="date" value={dueAfter} onChange={(e) => setDueAfter(e.target.value)} />
      </FieldSm>
      <FieldSm label="Notes">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </FieldSm>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={busy}>Add</Button>
      </div>
    </form>
  );
}

function FieldSm({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <Label className="section-label">{label}</Label>
      {children}
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "tabular inline-flex h-6 items-center rounded-sm px-2 text-[0.8125rem] font-medium transition-colors",
        active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
