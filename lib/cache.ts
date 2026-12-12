import { get, put } from "@vercel/blob";
import type { Explainer } from "@/agent/schema.ts";

const path = (repo: string, sha: string) => `explainers/${repo.toLowerCase()}/${sha}.json`;

export async function readCache(repo: string, sha: string): Promise<Explainer | null> {
  const blob = await get(path(repo, sha), { access: "private" });
  return blob?.stream ? new Response(blob.stream).json() : null;
}

export async function writeCache(repo: string, sha: string, explainer: Explainer) {
  await put(path(repo, sha), JSON.stringify(explainer), {
    access: "private",
    contentType: "application/json",
    allowOverwrite: true,
  });
}
