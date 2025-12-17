import type { NextConfig } from "next";

const repoName = process.env.GITHUB_REPOSITORY?.split("/").pop() ?? "";
const isGitHubPagesBuild = process.env.GITHUB_PAGES === "true" && Boolean(repoName);
const basePath = isGitHubPagesBuild ? `/${repoName}` : "";
const assetPrefix = isGitHubPagesBuild ? basePath : "";

const nextConfig: NextConfig = {
  reactCompiler: true,
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  basePath,
  assetPrefix,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
