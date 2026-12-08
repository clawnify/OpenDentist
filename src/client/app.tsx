import { useEffect } from "react";
import { reportLocation } from "@clawnify/app/client";
import { useAppState } from "./hooks/use-app-state";
import { useRouter } from "./hooks/use-router";
import { AppContext } from "./context";
import { Sidebar } from "./components/sidebar";
import { ErrorBanner } from "./components/error-banner";
import { AgendaPage } from "./components/agenda/agenda-page";
import { PatientsList } from "./components/patients/patients-list";
import { PatientPage } from "./components/patients/patient-page";
import { ReportsPage } from "./components/reports/reports-page";
import { LabPage } from "./components/lab/lab-page";
import { SettingsPage } from "./components/settings/settings-page";
import { Button } from "./components/ui/button";
import { ConfirmProvider } from "./components/ui/confirm-dialog";
import { PageSkeleton } from "./components/ui/skeleton";
import { TooltipProvider } from "./components/ui/tooltip";

export function App() {
  const state = useAppState();
  const { path, route, navigate } = useRouter();
  useEffect(() => { reportLocation(window.location.pathname + window.location.search); }, [path]);

  return (
    <AppContext.Provider value={state}>
      <TooltipProvider delayDuration={300}>
        <ConfirmProvider>
          <div className="flex h-dvh min-h-0 flex-col overflow-hidden md:flex-row">
            <Sidebar route={route} navigate={navigate} />
            <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              {state.loading ? (
                <PageSkeleton />
              ) : (
                <>
                  {route.name === "agenda" && <AgendaPage />}
                  {route.name === "patients" && <PatientsList navigate={navigate} />}
                  {route.name === "patient" && <PatientPage id={route.id} navigate={navigate} />}
                  {route.name === "reports" && <ReportsPage />}
                  {route.name === "lab" && <LabPage navigate={navigate} />}
                  {route.name === "settings" && <SettingsPage />}
                  {route.name === "not-found" && (
                    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-12 text-center">
                      <h1 className="text-[0.9375rem] font-semibold">Not found</h1>
                      <p className="text-sm text-muted-foreground">That page doesn't exist.</p>
                      <Button variant="outline" onClick={() => navigate("/agenda")}>Go to the agenda</Button>
                    </div>
                  )}
                </>
              )}
            </main>
            <ErrorBanner />
          </div>
        </ConfirmProvider>
      </TooltipProvider>
    </AppContext.Provider>
  );
}
