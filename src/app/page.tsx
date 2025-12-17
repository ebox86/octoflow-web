import Link from "next/link";

import {
  formatDateTime,
  formatDuration,
  getStatusLabel,
  refLabel,
  shortSha,
  statusBadgeClass
} from "@/lib/display";
import { loadSnapshot } from "@/lib/snapshot";

type PipelineEntry = {
  deploymentId: number;
  ref: string;
  sha: string;
  statusState: string;
  statusDescription: string | null;
  updatedAt: string;
};

async function getSnapshot() {
  const snapshot = await loadSnapshot();
  return snapshot;
}

const badgeBase =
  "inline-flex items-center justify-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em]";

function getBranchLabel(runHeadBranch: string | null, headSha: string) {
  if (runHeadBranch) return runHeadBranch;
  return `sha/${headSha.slice(0, 7)}`;
}

export default async function Page() {
  const snapshot = await getSnapshot();
  const { repo, runs, workflows, environments, deployments, generatedAt } = snapshot;

  const workflowMap = new Map(workflows.map((workflow) => [workflow.id, workflow]));
  const sortedRuns = [...runs].sort((a, b) => {
    const aDate = Date.parse(a.run_started_at ?? a.created_at);
    const bDate = Date.parse(b.run_started_at ?? b.created_at);
    return bDate - aDate;
  });
  const runCards = sortedRuns.slice(0, 25);

  const environmentNames = Array.from(
    new Set([
      ...environments.map((env) => env.name),
      ...deployments.map((deployment) => deployment.environment)
    ])
  );

  const deploymentsByEnvironment = environmentNames.reduce<Record<string, typeof deployments>>(
    (acc, name) => {
      const matched = deployments
        .filter((deployment) => deployment.environment === name)
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      acc[name] = matched;
      return acc;
    },
    {}
  );

  const pipeline = environmentNames.map((name) => {
    const timelineEntries: PipelineEntry[] = (deploymentsByEnvironment[name] ?? [])
      .flatMap((deployment) =>
        deployment.statuses.map((status) => ({
          deploymentId: deployment.id,
          ref: deployment.ref,
          sha: deployment.sha,
          statusState: status.state,
          statusDescription: status.description,
          updatedAt: status.updated_at
        }))
      )
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .slice(0, 4);

    return { name, timeline: timelineEntries };
  });

  const environmentLookup = new Map(environments.map((env) => [env.name, env]));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10">
        <header className="space-y-2">
          <p className="text-xs uppercase tracking-[0.6em] text-slate-500">OctoFlow viewer template</p>
          <h1 className="text-3xl font-semibold text-white">
            {repo.owner}/{repo.repo}
          </h1>
          <p className="text-sm text-slate-400">
            Snapshot {formatDateTime(generatedAt)} · static GitHub Pages export
          </p>
        </header>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.5em] text-slate-500">Recent runs</p>
              <h2 className="text-2xl font-semibold text-white">Latest workflow activity</h2>
            </div>
            <span className="text-xs uppercase tracking-[0.4em] text-slate-500">
              showing {runCards.length} runs
            </span>
          </div>
          <div className="grid gap-4">
            {runCards.map((run) => (
              <article
                key={run.id}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-[0px_20px_40px_rgba(8,13,26,0.65)] backdrop-blur"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
                      {workflowMap.get(run.workflow_id)?.name ?? "Workflow"}
                    </p>
                    <h3 className="text-xl font-semibold text-white">
                      <Link
                        href={`/run/${repo.owner}/${repo.repo}/${run.id}`}
                        className="hover:text-slate-200"
                      >
                        {run.name ?? `Run ${run.id}`}
                      </Link>
                    </h3>
                  </div>
                  <span
                    className={`${badgeBase} ${statusBadgeClass(
                      (run.conclusion ?? run.status)?.toLowerCase() ?? "queued"
                    )}`}
                  >
                    {getStatusLabel(run)}
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <span className="text-xs uppercase tracking-[0.4em] text-slate-500">branch</span>
                    <strong className="text-slate-100">{getBranchLabel(run.head_branch, run.head_sha)}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="text-xs uppercase tracking-[0.4em] text-slate-500">event</span>
                    <span>{run.event}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="text-xs uppercase tracking-[0.4em] text-slate-500">duration</span>
                    <span>{formatDuration(run.run_started_at, run.updated_at)}</span>
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs uppercase tracking-[0.4em] text-slate-400">
                  <a
                    href={run.html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white"
                  >
                    View on GitHub
                  </a>
                </div>
              </article>
            ))}
            {!runCards.length && (
              <div className="rounded-2xl border border-dashed border-white/20 p-6 text-center text-sm text-slate-400">
                No runs captured yet. Run the snapshot script to populate data.
              </div>
            )}
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.5em] text-slate-500">Environments</p>
              <h2 className="text-2xl font-semibold text-white">Deployment health</h2>
            </div>
            <span className="text-xs uppercase tracking-[0.4em] text-slate-500">
              {environmentNames.length} tracked
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {environmentNames.map((environmentName) => {
              const deploymentsForEnv = deploymentsByEnvironment[environmentName] ?? [];
              const latestDeployment = deploymentsForEnv[0];
              const latestStatusEntry = latestDeployment?.statuses
                .slice()
                .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))[0];
              const statusText = latestStatusEntry?.state ?? "idle";
              const timestamp =
                latestStatusEntry?.updated_at ?? latestDeployment?.created_at ?? null;
              const envInfo = environmentLookup.get(environmentName);
              const targetLink =
                latestStatusEntry?.target_url ??
                envInfo?.html_url ??
                latestDeployment?.creator?.html_url ??
                null;

              return (
                <article
                  key={environmentName}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.5em] text-slate-500">
                        environment
                      </p>
                      <h3 className="text-xl font-semibold text-white">{environmentName}</h3>
                    </div>
                    <div className="self-stretch text-right">
                      <span className={`${badgeBase} ${statusBadgeClass(statusText)}`}>{statusText}</span>
                      <p className="mt-1 text-xs text-slate-400">
                        {timestamp ? formatDateTime(timestamp) : "No deployments yet"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-300">
                    {latestStatusEntry?.description ??
                      (latestDeployment
                        ? `deployed ${refLabel(latestDeployment.ref)} • sha/${shortSha(
                            latestDeployment.sha
                          )}`
                        : "No deployments recorded")}
                  </p>
                  {targetLink && (
                    <a
                      href={targetLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 block text-xs uppercase tracking-[0.5em] text-slate-400 underline-offset-4 transition hover:text-white"
                    >
                      View deployment
                    </a>
                  )}
                </article>
              );
            })}
            {!environmentNames.length && (
              <div className="rounded-2xl border border-dashed border-white/20 p-6 text-center text-sm text-slate-400">
                No environments discovered yet.
              </div>
            )}
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.5em] text-slate-500">Pipeline</p>
              <h2 className="text-2xl font-semibold text-white">Deployments grouped by environment</h2>
            </div>
            <span className="text-xs uppercase tracking-[0.4em] text-slate-500">Historical states</span>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {pipeline.map(({ name, timeline }) => (
              <article
                key={name}
                className="rounded-2xl border border-white/10 bg-slate-900/30 p-5 backdrop-blur"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-white">{name}</h3>
                  <span className="text-xs uppercase tracking-[0.4em] text-slate-500">
                    {timeline[0]?.updatedAt ? formatDateTime(timeline[0].updatedAt) : "idle"}
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {timeline.length === 0 && (
                    <p className="text-sm text-slate-400">
                      No deployment status events captured yet.
                    </p>
                  )}
                  {timeline.map((entry, index) => (
                    <div
                      key={`${name}-${entry.deploymentId}-${index}`}
                      className="rounded-2xl border border-white/10 bg-white/5 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`${badgeBase} ${statusBadgeClass(entry.statusState)}`}
                        >
                          {entry.statusState}
                        </span>
                        <span className="text-xs uppercase tracking-[0.4em] text-slate-500">
                          {formatDateTime(entry.updatedAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-200">
                        {refLabel(entry.ref)} • sha/{shortSha(entry.sha)}
                      </p>
                      {entry.statusDescription && (
                        <p className="text-xs text-slate-400">{entry.statusDescription}</p>
                      )}
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
