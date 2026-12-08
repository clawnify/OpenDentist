import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { api } from "@/api";
import { useApp } from "@/context";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import type { Patient } from "@/types";
import { PatientOverview } from "./patient-overview";
import { ToothChart } from "./tooth-chart";
import { TreatmentPlan } from "./treatment-plan";
import { ClinicalNotes } from "./clinical-notes";
import { Billing } from "./billing";
import { InsuranceTab } from "./insurance-tab";
import { PatientDialog } from "./patient-dialog";

interface Props {
  id: number;
  navigate: (to: string) => void;
}

export function PatientPage({ id, navigate }: Props) {
  const app = useApp();
  const ask = useConfirm();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await api<{ patient: Patient }>("GET", `/api/patients/${id}`);
        if (!cancelled) setPatient(data.patient);
      } catch (err) {
        if (!cancelled) app.setError((err as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, app]);

  async function deletePatient() {
    if (!patient) return;
    if (!(await ask({
      title: `Delete ${patient.first_name} ${patient.last_name}?`,
      description: "This removes all their records.",
    }))) return;
    try {
      await api("DELETE", `/api/patients/${patient.id}`);
      navigate("/patients");
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  if (loading) {
    return <PageSkeleton rows={4} />;
  }

  if (!patient) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-[0.9375rem] font-semibold">Patient not found</p>
        <Button variant="outline" onClick={() => navigate("/patients")}>Back to patients</Button>
      </div>
    );
  }

  const alerts = (patient.medical_alerts ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex min-h-10 shrink-0 items-center border-b bg-background py-1.5 pl-2 pr-4 md:py-0">
        <div className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <IconButton label="Back to patients" onClick={() => navigate("/patients")}>
            <ArrowLeft />
          </IconButton>
          <div className="flex flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-sm font-semibold">
              {patient.first_name} {patient.last_name}
            </h1>
            <div className="tabular flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground">
              {patient.date_of_birth && <span>{formatDate(patient.date_of_birth)}</span>}
              {patient.email && <span>{patient.email}</span>}
              {patient.phone && <span>{patient.phone}</span>}
              {alerts.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {alerts.map((a) => (
                    <Badge key={a} variant="warning">
                      {a}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil />
              Edit
            </Button>
            <Button variant="destructive" onClick={deletePatient}>
              <Trash2 />
              Delete
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <Tabs defaultValue="overview" className="mx-auto w-full max-w-[1280px] p-4 md:p-6">
          <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="insurance">Insurance</TabsTrigger>
            <TabsTrigger value="chart">Tooth Chart</TabsTrigger>
            <TabsTrigger value="plan">Treatment Plan</TabsTrigger>
            <TabsTrigger value="notes">Clinical Notes</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="mt-4">
            <PatientOverview patient={patient} />
          </TabsContent>
          <TabsContent value="insurance" className="mt-4">
            <InsuranceTab patientId={patient.id} />
          </TabsContent>
          <TabsContent value="chart" className="mt-4">
            <ToothChart patientId={patient.id} />
          </TabsContent>
          <TabsContent value="plan" className="mt-4">
            <TreatmentPlan patientId={patient.id} />
          </TabsContent>
          <TabsContent value="notes" className="mt-4">
            <ClinicalNotes patientId={patient.id} />
          </TabsContent>
          <TabsContent value="billing" className="mt-4">
            <Billing patientId={patient.id} />
          </TabsContent>
        </Tabs>
      </div>

      <PatientDialog
        open={editing}
        onOpenChange={setEditing}
        patient={patient}
        onSaved={(p) => setPatient(p)}
      />
    </div>
  );
}
