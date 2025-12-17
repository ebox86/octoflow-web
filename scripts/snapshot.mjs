import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const owner = process.env.OCTOFLOW_OWNER;
const repo = process.env.OCTOFLOW_REPO;
const token = process.env.GITHUB_TOKEN;
const runsLimit = Math.min(Math.max(Number(process.env.OCTOFLOW_RUNS_LIMIT ?? 25), 1), 100);
const deploymentStatusesLimit = Math.min(Math.max(Number(process.env.OCTOFLOW_DEPLOYMENT_STATUS_LIMIT ?? 25), 1), 50);
const deploymentsFetchLimit = 50;

if (!owner || !repo) {
  console.error("OCTOFLOW_OWNER and OCTOFLOW_REPO are required");
  process.exit(1);
}

if (!token) {
  console.error("GITHUB_TOKEN is required for snapshot generation");
  process.exit(1);
}

const endpoint = "https://api.github.com";
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28"
};

async function ghFetch(pathname) {
  const url = `${endpoint}${pathname}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const payload = await res.text();
    throw new Error(`GitHub API error ${res.status} ${res.statusText} (${pathname}): ${payload}`);
  }
  return res.json();
}

async function main() {
  const [workflowData, runData, environmentData, deploymentData] = await Promise.all([
    ghFetch(`/repos/${owner}/${repo}/actions/workflows`),
    ghFetch(`/repos/${owner}/${repo}/actions/runs?per_page=${runsLimit}`),
    ghFetch(`/repos/${owner}/${repo}/environments?per_page=100`),
    ghFetch(`/repos/${owner}/${repo}/deployments?per_page=${deploymentsFetchLimit}`)
  ]);

  const workflows = Array.isArray(workflowData.workflows) ? workflowData.workflows : [];
  const runs = Array.isArray(runData.workflow_runs)
    ? runData.workflow_runs.slice(0, runsLimit)
    : [];
  const environments = Array.isArray(environmentData.environments) ? environmentData.environments : [];
  const deployments = Array.isArray(deploymentData) ? deploymentData : [];

  const limitedDeployments = [...deployments]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, deploymentsFetchLimit);

  const deploymentsNeedingStatuses = limitedDeployments.slice(0, deploymentStatusesLimit);

  const statusesByDeployment = new Map();
  for (const deployment of deploymentsNeedingStatuses) {
    const statusData = await ghFetch(
      `/repos/${owner}/${repo}/deployments/${deployment.id}/statuses?per_page=10`
    );
    const statusArray = Array.isArray(statusData) ? statusData : [];
    const normalized = (statusArray ?? []).map((status) => ({
      state: status.state,
      created_at: status.created_at,
      updated_at: status.updated_at,
      description: status.description ?? null,
      environment_url: status.environment_url ?? null,
      log_url: status.log_url ?? null,
      target_url: status.target_url ?? null
    }));
    statusesByDeployment.set(deployment.id, normalized);
  }

  const normalizedDeployments = limitedDeployments.map((deployment) => ({
    id: deployment.id,
    environment: deployment.environment ?? "unknown",
    created_at: deployment.created_at,
    sha: deployment.sha,
    ref: deployment.ref,
    creator: {
      login: deployment.creator?.login ?? "",
      html_url: deployment.creator?.html_url ?? ""
    },
    statuses: statusesByDeployment.get(deployment.id) ?? []
  }));

  const normalizedSnapshot = {
    version: 1,
    generatedAt: new Date().toISOString(),
    repo: { owner, repo },
    workflows: workflows.map((workflow) => ({
      id: workflow.id,
      name: workflow.name,
      path: workflow.path ?? "",
      state: workflow.state ?? "",
      html_url: workflow.html_url
    })),
    runs: runs.map((run) => ({
      id: run.id,
      name: run.name,
      workflow_id: run.workflow_id,
      event: run.event,
      status: run.status,
      conclusion: run.conclusion,
      created_at: run.created_at,
      updated_at: run.updated_at,
      run_started_at: run.run_started_at,
      head_branch: run.head_branch,
      head_sha: run.head_sha,
      html_url: run.html_url
    })),
    environments: environments.map((env) => ({
      name: env.name,
      url: env.url ?? null,
      html_url: env.html_url ?? null
    })),
    deployments: normalizedDeployments
  };

  const snapshotDir = path.join(process.cwd(), "public", "octoflow-data");
  await mkdir(snapshotDir, { recursive: true });
  await writeFile(
    path.join(snapshotDir, "snapshot.json"),
    JSON.stringify(normalizedSnapshot, null, 2)
  );

  const meta = {
    generatedAt: normalizedSnapshot.generatedAt,
    repo: normalizedSnapshot.repo
  };
  await writeFile(path.join(snapshotDir, "meta.json"), JSON.stringify(meta, null, 2));

  console.log("Snapshot generated at", normalizedSnapshot.generatedAt);
}

main().catch((error) => {
  console.error("Snapshot failed:", error.message ?? error);
  process.exit(1);
});
