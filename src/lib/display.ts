import type { Run } from "./snapshot";

const STATUS_CLASSES: Record<string, string> = {
  success: "bg-emerald-100 text-emerald-800",
  failure: "bg-rose-100 text-rose-800",
  cancelled: "bg-slate-100 text-slate-800",
  skipped: "bg-slate-50 text-slate-700",
  pending: "bg-amber-100 text-amber-800",
  queued: "bg-amber-100 text-amber-800",
  in_progress: "bg-sky-100 text-sky-800",
  neutral: "bg-indigo-100 text-indigo-800",
  default: "bg-zinc-100 text-zinc-900"
};

export function getStatusLabel(run: Pick<Run, "status" | "conclusion">) {
  if (run.status === "completed" && run.conclusion) {
    return run.conclusion;
  }
  if (run.status) {
    return run.status;
  }
  return "unknown";
}

export function statusBadgeClass(state: string | undefined | null) {
  const key = (state ?? "default").toLowerCase();
  return STATUS_CLASSES[key] ?? STATUS_CLASSES.default;
}

export function formatDuration(start?: string | null, end?: string | null) {
  if (!start) return "—";
  const startMs = Date.parse(start);
  const endMs = end ? Date.parse(end) : Date.now();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return "—";
  const delta = Math.max(0, endMs - startMs);
  const minutes = Math.floor(delta / 60000);
  const seconds = Math.floor((delta % 60000) / 1000);
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

export function shortSha(sha?: string | null) {
  if (!sha) return "unknown";
  return sha.slice(0, 7);
}

export function refLabel(ref?: string | null) {
  return ref ?? "unknown";
}
