import type { Explainer } from "@/agent/schema.ts";
import { readCache, writeCache } from "@/lib/cache";
import { checkRepo, parseRepo } from "@/lib/github";
import { explainInSandbox, type Progress } from "@/lib/sandbox";

export const maxDuration = 300;

export type ExplainEvent =
  | Progress
  | { stage: "done"; repo: string; sha: string; explainer: Explainer }
  | { stage: "error"; detail: string };

async function* explain(repoUrl: string): AsyncGenerator<ExplainEvent> {
  try {
    const { repo, sha } = await checkRepo(parseRepo(repoUrl));
    let explainer = await readCache(repo, sha);
    if (!explainer) {
      explainer = yield* explainInSandbox(repo);
      await writeCache(repo, sha, explainer);
    }
    yield { stage: "done", repo, sha, explainer };
  } catch (e) {
    console.error(e);
    yield { stage: "error", detail: e instanceof Error ? e.message : String(e) };
  }
}

// Streams one JSON event per line.
export async function POST(req: Request) {
  const { repoUrl } = (await req.json()) as { repoUrl: string };
  const events = explain(repoUrl);
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await events.next();
      if (done) controller.close();
      else controller.enqueue(encoder.encode(JSON.stringify(value) + "\n"));
    },
    // The visitor left: run explain()'s finally blocks, which stop the sandbox.
    async cancel() {
      await events.return(undefined);
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson" } });
}
