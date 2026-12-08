import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** A stored colour name (operatories, practitioners, treatment types keep
 *  "sky", "teal"…) mapped to the nearest category family from DESIGN.md:
 *  tint (fill) / text / solid (dot, bar), generated at fixed lightness and
 *  chroma per role so every family reads equally vivid and every text-on-tint
 *  pair passes contrast. The names stay, so saved rows keep their colour. */
const family = (n: string) => ({
  bg: `bg-cat-${n}-tint`,
  border: `border-cat-${n}-solid`,
  text: `text-cat-${n}-text`,
  ring: `ring-cat-${n}-solid`,
  dot: `bg-cat-${n}-solid`,
});

export const colorPalette = {
  sky:     family("9"),
  emerald: family("7"),
  amber:   family("5"),
  rose:    family("3"),
  violet:  family("1"),
  fuchsia: family("2"),
  teal:    family("8"),
  orange:  family("4"),
  slate:   family("neutral"),
} as const;

export type ColorToken = keyof typeof colorPalette;

export function colorClasses(token: string | null | undefined): typeof colorPalette[ColorToken] {
  return colorPalette[(token as ColorToken)] ?? colorPalette.sky;
}

/** Format an ISO date string 'YYYY-MM-DD' or full datetime to a short date label. */
export function formatDate(iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return "";
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, opts ?? { year: "numeric", month: "short", day: "numeric" });
}

/** Format an ISO datetime to HH:MM. */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** YYYY-MM-DD for a given Date in local time. */
export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Build a local-time ISO datetime 'YYYY-MM-DDTHH:MM:00' for a given date + minutes-from-midnight. */
export function localDateTime(date: string, minutesFromMidnight: number): string {
  const h = Math.floor(minutesFromMidnight / 60);
  const m = minutesFromMidnight % 60;
  return `${date}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
}

/** Minutes-from-midnight of a local datetime ISO string. */
export function minutesOfDay(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}
