import { AppNav, type AppNavItem } from "@clawnify/app/client";
import type { Route } from "@/hooks/use-router";

interface NavItem extends AppNavItem {
  match?: (r: Route) => boolean;
}

// One <AppNav>: inside Clawnify the dashboard draws this navigation, and
// anywhere else the SDK draws it as the app's own sidebar (a strip on phones).
// The app's name opens the home screen, the agenda at "/".
const sections: { label?: string; items: NavItem[] }[] = [
  {
    label: "Practice",
    items: [
      { id: "home",      label: "Agenda",    href: "/", home: true },
      { id: "/agenda",   label: "Agenda",    href: "/agenda",   icon: "calendar-days", match: (r) => r.name === "agenda" },
      { id: "/patients", label: "Patients",  href: "/patients", icon: "users",         match: (r) => r.name === "patients" || r.name === "patient" },
      { id: "/lab",      label: "Lab cases", href: "/lab",      icon: "package",       match: (r) => r.name === "lab" },
    ],
  },
  {
    label: "Admin",
    items: [
      { id: "/reports",  label: "Reports",   href: "/reports",  icon: "bar-chart-3",   match: (r) => r.name === "reports" },
      { id: "/settings", label: "Settings",  href: "/settings", icon: "settings",      match: (r) => r.name === "settings" },
    ],
  },
];

export function Sidebar({
  route,
  navigate,
}: {
  route: Route;
  navigate: (to: string) => void;
}) {
  const active = sections.flatMap((section) => section.items).find((item) => item.match?.(route))?.id;
  return (
    <AppNav
      title="Dentist"
      icon="calendar-days"
      active={active}
      groups={sections.map((section) => ({
        label: section.label,
        items: section.items.map(({ match: _match, ...item }) => item),
      }))}
      onNavigate={(item) => navigate(item.href ?? "/agenda")}
    />
  );
}
