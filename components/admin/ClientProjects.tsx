"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useActionState } from "react";
import { assignProjects } from "@/app/actions/clients";
import { Button } from "@/components/ui/Button";
import { formatHours } from "@/lib/format";

const initial = { ok: false, error: undefined as string | undefined };

export interface ProjectOpt {
  id: string;
  name: string;
  is_retainer: boolean;
  is_build?: boolean;
  hours_remaining: number;
  total_hours_allocated: number;
  client_id: string | null;
  ownerName: string;
}

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "שומר..." : "שמירת שיוך"}
    </Button>
  );
}

export function ClientProjects({
  clientId,
  projects,
  memberProjectIds,
}: {
  clientId: string;
  projects: ProjectOpt[];
  memberProjectIds: string[];
}) {
  const [state, action] = useActionState(assignProjects, initial);
  const [msg, setMsg] = useState(false);
  useEffect(() => {
    if (state.ok) {
      setMsg(true);
      const t = setTimeout(() => setMsg(false), 2500);
      return () => clearTimeout(t);
    }
  }, [state.ok]);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="client_id" value={clientId} />
      <div className="divide-y divide-slate-100">
        {projects.length === 0 && <p className="py-2 text-sm text-slate-400">אין פרויקטים.</p>}
        {projects.map((p) => {
          // Owner = primary client (changed only from the project page), so the
          // box is locked on. Otherwise the box is project membership.
          const isOwner = p.client_id === clientId;
          return (
            <label key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="project_ids"
                  value={p.id}
                  defaultChecked={isOwner || memberProjectIds.includes(p.id)}
                  disabled={isOwner}
                  className="h-4 w-4 rounded border-slate-300 text-primary"
                />
                <span className="font-medium text-slate-800">{p.name}</span>
                {isOwner ? (
                  <span className="text-xs text-primary">לקוח ראשי</span>
                ) : (
                  p.ownerName && <span className="text-xs text-slate-500">לקוח ראשי: {p.ownerName}</span>
                )}
              </span>
              <span className="text-xs text-slate-500">
                {p.is_build ? "פרוייקט הקמה" : p.is_retainer ? "ריטיינר" : `נותרו ${formatHours(p.hours_remaining)}`}
              </span>
            </label>
          );
        })}
      </div>
      <div className="flex items-center gap-3 pt-1">
        <Save />
        {msg && <span className="text-sm text-emerald-600">נשמר ✓</span>}
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
