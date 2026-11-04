import { BarChart3 } from "lucide-react";
import { SCENE_LABELS, type Scene } from "@/lib/sessions/schema";
import type { sessionInsights } from "@/lib/sessions/server";

type Insights = NonNullable<Awaited<ReturnType<typeof sessionInsights>>>;

/**
 * Studio insights for one session: how far learners get, where they need
 * attempts or hints, and the wrong outcomes they hit most (the common
 * misconceptions to write better feedback for).
 */
export function SessionInsights({ insights, scenes }: { insights: Insights | null; scenes: Scene[] }) {
  if (!insights) return <p className="text-sm text-ink/60">Insights appear once the interactive sessions migration has been run.</p>;
  if (!insights.learners) return <p className="text-sm text-ink/60">No learners have opened this session yet.</p>;
  const byId = new Map(scenes.map((s) => [s.id, s]));
  return (
    <div className="card-brut space-y-4 p-5">
      <p className="flex items-center gap-2 font-display font-bold">
        <BarChart3 className="size-5" /> {insights.learners} learner{insights.learners === 1 ? "" : "s"} started · {insights.finished} finished
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b-[3px] border-ink font-mono text-[11px] uppercase tracking-wider text-ink/60">
              <th className="py-2 pr-3">Scene</th>
              <th className="py-2 pr-3">Reached</th>
              <th className="py-2 pr-3">Finished</th>
              <th className="py-2 pr-3">Avg attempts</th>
              <th className="py-2 pr-3">First try</th>
              <th className="py-2 pr-3">Used hints</th>
              <th className="py-2">Most common wrong outcomes</th>
            </tr>
          </thead>
          <tbody>
            {insights.scenes.map((s, i) => {
              const scene = byId.get(s.sceneId);
              return (
                <tr key={s.sceneId} className="border-b-2 border-ink/10 align-top last:border-0">
                  <td className="py-2 pr-3">
                    <span className="font-mono text-xs text-ink/50">{String(i + 1).padStart(2, "0")}</span>{" "}
                    <span className="font-semibold">{scene?.title ?? s.sceneId}</span>
                    {scene && <span className="block text-xs text-ink/50">{SCENE_LABELS[scene.type]}</span>}
                  </td>
                  <td className="py-2 pr-3 tabular-nums">{s.reached}</td>
                  <td className="py-2 pr-3 tabular-nums">{s.completed}</td>
                  <td className="py-2 pr-3 tabular-nums">{s.avgAttempts ?? "–"}</td>
                  <td className="py-2 pr-3 tabular-nums">{s.firstTryRate === null ? "–" : `${s.firstTryRate}%`}</td>
                  <td className="py-2 pr-3 tabular-nums">{s.hintRate === null ? "–" : `${s.hintRate}%`}</td>
                  <td className="py-2">
                    {s.topWrong.length ? (
                      <span className="flex flex-wrap gap-1">
                        {s.topWrong.map((w) => (
                          <span key={w.outcome} className="chip bg-yellow/60 text-[10px]">
                            {w.outcome} · {w.count}
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="text-ink/40">–</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
