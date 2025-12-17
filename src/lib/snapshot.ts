import { readFile } from "node:fs/promises";
import path from "node:path";

export type Workflow = {
  id: number;
  name: string;
  path: string;
  state: string;
  html_url: string;
};

export type Run = {
  id: number;
  name: string | null;
  workflow_id: number;
  event: string;
  status: string | null;
  conclusion: string | null;
  created_at: string;
  updated_at: string;
  run_started_at: string | null;
  head_branch: string | null;
  head_sha: string;
  html_url: string;
};

export type Environment = {
  name: string;
  url: string | null;
  html_url: string | null;
};

export type DeploymentStatus = {
  state: string;
  created_at: string;
  updated_at: string;
  description: string | null;
  environment_url: string | null;
  log_url: string | null;
  target_url: string | null;
};

export type Deployment = {
  id: number;
  environment: string;
  created_at: string;
  sha: string;
  ref: string;
  creator: {
    login: string;
    html_url: string;
  };
  statuses: DeploymentStatus[];
};

export type Snapshot = {
  version: number;
  generatedAt: string;
  repo: {
    owner: string;
    repo: string;
  };
  workflows: Workflow[];
  runs: Run[];
  environments: Environment[];
  deployments: Deployment[];
};

const SNAPSHOT_PATH = path.join(process.cwd(), "public", "octoflow-data", "snapshot.json");

const DEFAULT_SNAPSHOT: Snapshot = {
  version: 1,
  generatedAt: new Date(0).toISOString(),
  repo: { owner: "", repo: "" },
  workflows: [],
  runs: [],
  environments: [],
  deployments: []
};

export async function loadSnapshot(): Promise<Snapshot> {
  try {
    const raw = await readFile(SNAPSHOT_PATH, "utf8");
    return JSON.parse(raw) as Snapshot;
  } catch (error) {
    console.warn("Failed to read snapshot", error);
    return DEFAULT_SNAPSHOT;
  }
}
