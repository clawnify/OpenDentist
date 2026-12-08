import { useEffect, useState } from "react";
import { useApp } from "@/context";
import { cn, toIsoDate } from "@/lib/utils";
import type { Appointment } from "@/types";
import { DayToolbar } from "./day-toolbar";
import { DayGrid } from "./day-grid";
import { AppointmentDialog } from "./appointment-dialog";
import { AgendaSidePanel } from "./side-panel";

// A phone shows one pane at a time: the side panel starts folded there, and
// while it is open it takes the screen instead of squeezing the day grid.
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

export function AgendaPage() {
  const app = useApp();
  const [date, setDate] = useState<string>(() => toIsoDate(new Date()));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [defaults, setDefaults] = useState<{ operatoryId: number; minutesFromMidnight: number } | undefined>();
  const [panelOpen, setPanelOpen] = useState(() => !isPhone());

  // Reload appointments whenever the day or operatory list changes.
  useEffect(() => {
    if (!app.operatories.length) return;
    app.refreshDay(date).catch((err) => app.setError((err as Error).message));
  }, [date, app.operatories.length]);

  function openCreate(operatoryId?: number, minutesFromMidnight?: number) {
    setEditing(null);
    setDefaults(
      operatoryId !== undefined && minutesFromMidnight !== undefined
        ? { operatoryId, minutesFromMidnight }
        : undefined,
    );
    setDialogOpen(true);
  }

  function openEdit(appt: Appointment) {
    setEditing(appt);
    setDefaults(undefined);
    setDialogOpen(true);
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <div className={cn("flex min-w-0 flex-1 flex-col overflow-hidden", panelOpen && "hidden md:flex")}>
        <DayToolbar date={date} onChange={setDate} onCreate={() => openCreate()} />
        <DayGrid
          date={date}
          operatories={app.operatories}
          appointments={app.appointments}
          onSlotClick={(opId, min) => openCreate(opId, min)}
          onAppointmentClick={openEdit}
        />
      </div>
      <AgendaSidePanel open={panelOpen} onOpenChange={setPanelOpen} />
      <AppointmentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        appointment={editing}
        date={date}
        defaults={defaults}
      />
    </div>
  );
}
