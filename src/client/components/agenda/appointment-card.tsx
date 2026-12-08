import { Coffee, Utensils, Lock } from "lucide-react";
import { cn, colorClasses, formatTime } from "@/lib/utils";
import type { Appointment } from "@/types";

interface Props {
  appointment: Appointment;
  onClick: () => void;
  topPx: number;
  heightPx: number;
}

/** "10:20 AM" style */
function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function AppointmentCard({ appointment, onClick, topPx, heightPx }: Props) {
  const isBlock = appointment.kind !== "patient";

  if (isBlock) {
    const Icon =
      appointment.kind === "lunch" ? Utensils :
      appointment.kind === "break" ? Coffee :
      Lock;
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ top: topPx, height: heightPx }}
        className="absolute inset-x-1.5 flex items-center justify-center gap-2 rounded-sm bg-secondary text-xs font-medium text-muted-foreground transition-colors hover:bg-accent"
      >
        <Icon className="h-3.5 w-3.5" />
        {appointment.title || appointment.kind.charAt(0).toUpperCase() + appointment.kind.slice(1)}
      </button>
    );
  }

  const palette = colorClasses(appointment.treatment_color || "sky");
  const patientName =
    appointment.patient_first_name || appointment.patient_last_name
      ? `${appointment.patient_first_name ?? ""} ${appointment.patient_last_name ?? ""}`.trim()
      : appointment.title || "Unnamed";

  const isCompact = heightPx < 56;
  const isVeryCompact = heightPx < 36;

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ top: topPx, height: heightPx }}
      className={cn(
        "absolute inset-x-1.5 flex flex-col items-start overflow-hidden rounded-sm py-1.5 pl-3.5 pr-2.5 text-left transition-[filter] hover:brightness-[0.97] focus-visible:outline-none focus-visible:ring-2",
        // A finished or cancelled visit goes quiet on the sunken fill rather than
        // fading, so its text keeps AA contrast; the bar still names the treatment.
        appointment.status === "completed" || appointment.status === "cancelled"
          ? "bg-secondary text-muted-foreground"
          : [palette.bg, palette.text],
        palette.ring,
        appointment.status === "cancelled" && "line-through",
      )}
      aria-label={`${patientName} · ${appointment.treatment_name ?? ""}`}
    >
      {/* The treatment's category bar (DESIGN.md signature 5). */}
      <span aria-hidden className={cn("absolute inset-y-1.5 left-1 w-[3px] rounded-full", palette.dot)} />
      {!isVeryCompact && (
        <span className="text-xs font-medium tabular-nums">
          {timeLabel(appointment.start_time)}
        </span>
      )}
      <span className={cn("truncate font-semibold leading-tight", isCompact ? "text-xs" : "text-sm")}>
        {patientName}
      </span>
      {!isCompact && appointment.treatment_name && (
        <span className="mt-0.5 max-w-full truncate text-xs">
          {appointment.treatment_name}
        </span>
      )}
    </button>
  );
}

void formatTime;
