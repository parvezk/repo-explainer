import { readCache } from "@/lib/cache";
import Explorer from "./Explorer";

// A shared link carries ?repo=owner/name&sha=…, so it opens straight from the cache.
export default async function Page({ searchParams }: PageProps<"/">) {
  const { repo, sha } = await searchParams;
  const valid = typeof repo === "string" && typeof sha === "string" && /^[\w-]+\/[\w.-]+$/.test(repo) && /^[0-9a-f]{40}$/.test(sha);
  const explainer = valid ? await readCache(repo, sha) : null;
  return <Explorer initial={explainer && valid ? { repo, sha, explainer } : null} />;
}
