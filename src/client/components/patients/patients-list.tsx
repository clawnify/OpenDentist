import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useApp } from "@/context";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import type { Patient } from "@/types";
import { PatientDialog } from "./patient-dialog";

export function PatientsList({ navigate }: { navigate: (to: string) => void }) {
  const app = useApp();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Debounced search
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api<{ patients: Patient[] }>(
          "GET",
          q.trim() ? `/api/patients?q=${encodeURIComponent(q.trim())}` : "/api/patients",
        );
        if (!cancelled) setPatients(res.patients);
      } catch (err) {
        if (!cancelled) app.setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, app]);

  const visible = useMemo(() => patients, [patients]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b bg-background px-4 py-1 md:py-0">
        <div className="flex min-w-0 items-baseline gap-2">
          <h1 className="text-sm font-semibold">Patients</h1>
          {!loading && (
            <span className="tabular text-[0.8125rem] text-muted-foreground">
              {visible.length} {visible.length === 1 ? "patient" : "patients"}
            </span>
          )}
        </div>
        <div className="ml-auto flex w-full items-center gap-1.5 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, email, phone…"
              aria-label="Search patients"
              className="h-7 pl-8"
            />
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus />
            New patient
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {!loading && visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            {q ? (
              <>
                <p className="text-sm text-muted-foreground">No patients match “{q.trim()}”.</p>
                <Button variant="outline" onClick={() => setQ("")}>Clear search</Button>
              </>
            ) : (
              <>
                <p className="text-[0.9375rem] font-semibold">No patients yet</p>
                <p className="text-sm text-muted-foreground">Add your first patient to book appointments and chart their teeth.</p>
                <Button variant="outline" onClick={() => setDialogOpen(true)}><Plus /> Add a patient</Button>
              </>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead>DOB</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Alerts</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && visible.length === 0 ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-3 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-3 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-3 w-36" /></TableCell>
                    <TableCell><Skeleton className="h-3 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-3 w-12" /></TableCell>
                  </TableRow>
                ))
              ) : (
                visible.map((p) => (
                  <TableRow
                    key={p.id}
                    onClick={() => navigate(`/patients/${p.id}`)}
                    className="cursor-pointer"
                  >
                    <TableCell className="whitespace-nowrap pl-4 font-medium">
                      {p.last_name}, {p.first_name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="tabular">{p.date_of_birth ? formatDate(p.date_of_birth) : "—"}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.email ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{p.phone ?? "—"}</TableCell>
                    <TableCell>
                      {p.medical_alerts ? (
                        <Badge variant="destructive">
                          {p.medical_alerts.split(",").length} alert{p.medical_alerts.split(",").length === 1 ? "" : "s"}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <PatientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        patient={null}
        onSaved={(p) => {
          setPatients((prev) => [p, ...prev]);
          navigate(`/patients/${p.id}`);
        }}
      />
    </div>
  );
}
