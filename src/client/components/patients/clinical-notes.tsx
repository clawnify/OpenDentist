import { useEffect, useState } from "react";
import { Plus, Trash2, User } from "lucide-react";
import { api } from "@/api";
import { useApp } from "@/context";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/utils";
import type { ClinicalNote } from "@/types";

export function ClinicalNotes({ patientId }: { patientId: number }) {
  const app = useApp();
  const ask = useConfirm();
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [practitionerId, setPractitionerId] = useState<string>("none");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await api<{ notes: ClinicalNote[] }>("GET", `/api/patients/${patientId}/notes`);
        setNotes(data.notes);
      } catch (err) {
        app.setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [patientId, app]);

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setAdding(true);
    try {
      const res = await api<{ note: ClinicalNote }>("POST", "/api/clinical-notes", {
        patient_id: patientId,
        practitioner_id: practitionerId === "none" ? null : parseInt(practitionerId, 10),
        body: body.trim(),
      });
      setNotes((prev) => [res.note, ...prev]);
      setBody("");
    } catch (err) {
      app.setError((err as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function remove(id: number) {
    const note = notes.find((n) => n.id === id);
    if (!(await ask({
      title: `Delete the note from ${note ? formatDate(note.note_date, { year: "numeric", month: "short", day: "numeric" }) : "this visit"}?`,
      description: "The note's text is removed from the patient's record.",
    }))) return;
    try {
      await api("DELETE", `/api/clinical-notes/${id}`);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      app.setError((err as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Add note</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={addNote} className="space-y-2">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="Subjective, objective, assessment, plan…"
            />
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-full max-w-xs">
                <Select value={practitionerId} onValueChange={setPractitionerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Practitioner…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— No practitioner —</SelectItem>
                    {app.practitioners.map((p) => (
                      <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={adding || !body.trim()} className="ml-auto">
                <Plus />
                Add note
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div aria-busy="true" aria-label="Loading" className="space-y-3 px-1 py-2">
          {[0, 1].map((i) => <Skeleton key={i} className="h-3 w-full max-w-xl" />)}
        </div>
      ) : notes.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No clinical notes yet. Write the first one above.
        </p>
      ) : (
        <div className="space-y-2">
          {notes.map((n) => (
            <Card key={n.id}>
              <CardContent className="flex gap-3 py-4">
                <div className="shrink-0">
                  <div className="tabular text-[0.8125rem] font-medium">
                    {formatDate(n.note_date, { year: "numeric", month: "short", day: "numeric" })}
                  </div>
                  <div className="tabular mt-0.5 text-xs text-muted-foreground">
                    {new Date(n.note_date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="mb-1 flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
                    <User className="h-3.5 w-3.5" />
                    {n.practitioner_name || "Unattributed"}
                  </div>
                  <p className="whitespace-pre-wrap text-[0.9375rem]">{n.body}</p>
                </div>
                <IconButton label="Delete note" onClick={() => remove(n.id)} className="-mr-2 -mt-1">
                  <Trash2 />
                </IconButton>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
