import * as React from "react";
import { Button } from "./button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog";

interface ConfirmOptions {
  /** Names the object: "Delete Jamie Rivera?" */
  title: string;
  /** What is lost. */
  description?: string;
  confirmLabel?: string;
}

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = React.createContext<Confirm>(() => Promise.resolve(false));

/** Destructive actions confirm in a dialog that names the object and says what
 *  is lost (DESIGN.md → Interaction), never `window.confirm`. Call
 *  `const ask = useConfirm()` and `await ask({ title, description })`. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = React.useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);

  const confirm = React.useCallback<Confirm>(
    (options) => new Promise<boolean>((resolve) => setRequest({ ...options, resolve })),
    [],
  );

  const close = (ok: boolean) => {
    request?.resolve(ok);
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={!!request} onOpenChange={(open) => { if (!open) close(false); }}>
        <DialogContent role="alertdialog" className="sm:max-w-md">
          <form
            className="min-w-0 space-y-4"
            onSubmit={(e) => { e.preventDefault(); close(true); }}
          >
            <DialogHeader>
              <DialogTitle>{request?.title}</DialogTitle>
              {request?.description && <DialogDescription>{request.description}</DialogDescription>}
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => close(false)}>Cancel</Button>
              <Button type="submit" variant="destructive" autoFocus>{request?.confirmLabel ?? "Delete"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): Confirm {
  return React.useContext(ConfirmContext);
}
