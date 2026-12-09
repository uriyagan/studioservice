"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { addProjectMember, removeProjectMember, setProjectOwner } from "@/app/actions/clients";
import { Button } from "@/components/ui/Button";
import { Trash2, Loader2 } from "@/components/icons";

const initial = { ok: false, error: undefined as string | undefined };

export interface MemberRow {
  id: string;
  name: string;
  email: string;
}

function AddBtn() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "מוסיף..." : "הוספה"}
    </Button>
  );
}

function MakeOwnerBtn() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" disabled={pending} className="px-2 py-1 text-xs">
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "הגדרה כלקוח ראשי"}
    </Button>
  );
}

function RemoveBtn() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" disabled={pending} title="הסרה" className="p-2 text-red-600 hover:bg-red-50">
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </Button>
  );
}

export function ProjectMembers({
  projectId,
  ownerId,
  members,
  clients,
}: {
  projectId: string;
  ownerId: string | null;
  members: MemberRow[];
  clients: MemberRow[];
}) {
  const [addState, addAction] = useActionState(addProjectMember, initial);
  const [removeState, removeAction] = useActionState(removeProjectMember, initial);
  const [ownerState, ownerAction] = useActionState(setProjectOwner, initial);
  const owner = ownerId ? clients.find((c) => c.id === ownerId) : undefined;
  const [pick, setPick] = useState("");

  // Candidates = clients who aren't already the owner or a member.
  const memberIds = new Set(members.map((m) => m.id));
  const candidates = clients.filter((c) => c.id !== ownerId && !memberIds.has(c.id));

  const inputCls =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/30";

  return (
    <div className="space-y-3">
      {owner && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-800">{owner.name || owner.email}</p>
            {owner.name && <p className="truncate text-xs text-slate-500">{owner.email}</p>}
          </div>
          <span className="text-xs text-primary">לקוח ראשי</span>
        </div>
      )}
      {members.length === 0 ? (
        <p className="text-sm text-slate-400">אין משתתפים נוספים. רק הלקוח הראשי רואה את הפרויקט.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">{m.name || m.email}</p>
                {m.name && <p className="truncate text-xs text-slate-500">{m.email}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <form action={ownerAction}>
                  <input type="hidden" name="project_id" value={projectId} />
                  <input type="hidden" name="profile_id" value={m.id} />
                  <MakeOwnerBtn />
                </form>
                <form action={removeAction}>
                  <input type="hidden" name="project_id" value={projectId} />
                  <input type="hidden" name="profile_id" value={m.id} />
                  <RemoveBtn />
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form action={addAction} className="flex items-center gap-2">
        <input type="hidden" name="project_id" value={projectId} />
        <select
          name="profile_id"
          value={pick}
          onChange={(e) => setPick(e.target.value)}
          className={inputCls}
          required
        >
          <option value="">הוספת משתתף…</option>
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name || c.email}
            </option>
          ))}
        </select>
        <AddBtn />
      </form>
      {[addState, removeState, ownerState].map(
        (st, i) => st.error && <p key={i} className="text-sm text-red-600">{st.error}</p>
      )}
    </div>
  );
}
