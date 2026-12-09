import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/Card";
import { CreateProjectForm } from "@/components/admin/CreateProjectForm";
import { ProjectRow } from "@/components/admin/ProjectRow";
import { Profile, ProjectStats } from "@/lib/types";

export const dynamic = "force-dynamic";

const SORTS = [
  { key: "recent", label: "פעילות אחרונה" },
  { key: "name", label: "א-ב" },
  { key: "usage", label: "ניצול חבילה" },
] as const;
type SortKey = (typeof SORTS)[number]["key"];

// Share of the active package already used (0..1). Retainer / build / no
// package → -1, so they sort after every project that has a package.
function usage(p: ProjectStats): number {
  const total = Number(p.total_hours_allocated) || 0;
  if (p.is_retainer || p.is_build || total <= 0) return -1;
  return (Number(p.hours_used) || 0) / total;
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string }>;
}) {
  const { sort: sortParam } = await searchParams;
  const sort: SortKey = SORTS.some((s) => s.key === sortParam) ? (sortParam as SortKey) : "recent";
  const supabase = await createClient();
  const db = supabase as unknown as { from: (t: string) => any };

  const [{ data: projects }, { data: clients }, { data: tickets }] = await Promise.all([
    supabase.from("project_stats").select("*").order("name"),
    supabase.from("profiles").select("*").eq("role", "client").order("name"),
    // Last activity per project = newest of: task opened / completed, time
    // logged, message. ponytail: reads every task with its logs and messages
    // (a few hundred rows today); move to a SQL view if it grows into thousands.
    db.from("tickets").select("project_id, created_at, completed_at, time_logs(start_time), messages(created_at)"),
  ]);

  const lastActivity = new Map<string, number>();
  type ActRow = {
    project_id: string;
    created_at: string;
    completed_at: string | null;
    time_logs: { start_time: string }[] | null;
    messages: { created_at: string }[] | null;
  };
  for (const t of (tickets ?? []) as ActRow[]) {
    const times = [
      t.created_at,
      t.completed_at,
      ...(t.time_logs ?? []).map((l) => l.start_time),
      ...(t.messages ?? []).map((m) => m.created_at),
    ]
      .filter(Boolean)
      .map((d) => new Date(d as string).getTime());
    lastActivity.set(t.project_id, Math.max(lastActivity.get(t.project_id) ?? 0, ...times));
  }

  const rows = [...((projects ?? []) as ProjectStats[])];
  if (sort === "recent") rows.sort((a, b) => (lastActivity.get(b.id) ?? 0) - (lastActivity.get(a.id) ?? 0));
  else if (sort === "usage") rows.sort((a, b) => usage(b) - usage(a));
  else rows.sort((a, b) => a.name.localeCompare(b.name, "he"));
  const clientList = (clients ?? []) as Profile[];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">ניהול פרויקטים</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card>
            <h2 className="mb-4 font-semibold text-slate-900">פרויקט חדש</h2>
            <CreateProjectForm clients={clientList} />
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">מיון:</span>
            <div className="flex items-center gap-1 rounded-lg bg-slate-50 p-1">
              {SORTS.map((s) => (
                <Link
                  key={s.key}
                  href={s.key === "recent" ? "/admin/projects" : `/admin/projects?sort=${s.key}`}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                    sort === s.key ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
          {rows.length === 0 && (
            <Card>
              <p className="text-sm text-slate-400">עדיין אין פרויקטים.</p>
            </Card>
          )}
          {rows.map((p) => (
            <ProjectRow key={p.id} project={p} clients={clientList} />
          ))}
        </div>
      </div>
    </div>
  );
}
