import Link from "next/link";
import { notFound } from "next/navigation";

import {
  formatDateTime,
  formatDuration,
  getStatusLabel,
  refLabel,
  shortSha,
  statusBadgeClass
} from "@/lib/display";
import { loadSnapshot } from "@/lib/snapshot";

const badgeBase =
  "inline-flex items-center justify-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em]";

export async function generateStaticParams() {
  const snapshot = await loadSnapshot();
  return snapshot.runs.map((run) => ({
    owner: snapshot.repo.owner,
    repo: snapshot.repo.repo,
    runId: String(run.id)
  }));
}

export default async function RunPage({
  params
}: {
  params: { owner: string; repo: string; runId: string };
}) {
  const snapshot = await loadSnapshot();
  const run = snapshot.runs.find((entry) => String(entry.id) === params.runId);
  if (!run) {
    notFound();
  }

  const workflow = snapshot.workflows.find((entry) => entry.id === run.workflow_id);
  const statusText = run.conclusion ?? run.status ?? "queued";
  const statusClass = statusBadgeClass(statusText?.toLowerCase());

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
          <Link href="/" className="text-slate-400 transition hover:text-white">
            ← Dashboard
          </Link>
          <span>
            {params.owner}/{params.repo} · run {run.id}
          </span>
        </div>

        <header className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-slate-400">Workflow run</p>
              <h1 className="text-3xl font-semibold text-white">
                {run.name ?? `Run ${run.id}`}
              </h1>
              <p className="text-sm text-slate-400">
                {workflow?.name ?? "Workflow"} · #{run.id}
              </p>
            </div>
            <span className={`${badgeBase} ${statusClass}`}>{getStatusLabel(run)}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs uppercase tracking-[0.4em] text-slate-400">
            {workflow?.html_url && (
              <a href={workflow.html_url} target="_blank" rel="noreferrer" className="transition hover:text-white">
                View workflow
              </a>
            )}
            <a href={run.html_url} target="_blank" rel="noreferrer" className="transition hover:text-white">
              View run on GitHub
            </a>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">Timeline</p>
            <div className="mt-3 space-y-3 text-sm text-slate-200">
              <div className="flex justify-between">
                <span>Event</span>
                <span className="text-slate-100">{run.event}</span>
              </div>
              <div className="flex justify-between">
                <span>Branch</span>
                <span className="text-slate-100">{refLabel(run.head_branch)}</span>
              </div>
              <div className="flex justify-between">
                <span>SHA</span>
                <span className="text-slate-100">{shortSha(run.head_sha)}</span>
              </div>
              <div className="flex justify-between">
                <span>Duration</span>
                <span className="text-slate-100">{formatDuration(run.run_started_at, run.updated_at)}</span>
              </div>
              <div className="flex justify-between">
                <span>Started</span>
                <span className="text-slate-100">{formatDateTime(run.run_started_at)}</span>
              </div>
              <div className="flex justify-between">
                <span>Updated</span>
                <span className="text-slate-100">{formatDateTime(run.updated_at)}</span>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="text-xs uppercase tracking-[0.4em] text-slate-400">Details</p>
            <div className="mt-3 space-y-3 text-sm text-slate-200">
              <div className="flex justify-between">
                <span>Created</span>
                <span className="text-slate-100">{formatDateTime(run.created_at)}</span>
              </div>
              <div className="flex justify-between">
                <span>Workflow</span>
                <span className="text-slate-100">{workflow?.path ?? "unknown"}</span>
              </div>
              <div className="flex justify-between">
                <span>Owner</span>
                <span className="text-slate-100">{params.owner}</span>
              </div>
              <div className="flex justify-between">
                <span>Repository</span>
                <span className="text-slate-100">{params.repo}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-5 text-sm text-slate-300">
          <h2 className="text-base font-semibold text-white">OctoFlow artifact</h2>
          <p className="mt-2">
            Artifact contents are not embedded in this static viewer yet. Generate a snapshot
            during the workflow to hydrate this section in future versions.
          </p>
        </section>
      </main>
    </div>
  );
}
