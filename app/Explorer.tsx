"use client";

import { useState, type FormEvent } from "react";
import type { Explainer } from "@/agent/schema.ts";
import type { ExplainEvent } from "./api/explain/route";
import ExplainerView from "./ExplainerView";

export type Result = { repo: string; sha: string; explainer: Explainer };

const STAGES = { cloning: "Cloning", exploring: "Exploring", writing: "Writing", validating: "Validating" };
type Stage = keyof typeof STAGES;

export default function Explorer({ initial }: { initial: Result | null }) {
  const [url, setUrl] = useState(initial ? `https://github.com/${initial.repo}` : "");
  const [result, setResult] = useState(initial);
  const [stage, setStage] = useState<Stage | "checking" | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState("");

  function onEvent(event: ExplainEvent) {
    if (event.stage === "error") setError(event.detail);
    else if (event.stage === "done") {
      setResult(event);
      window.history.replaceState(null, "", `/?repo=${event.repo}&sha=${event.sha}`);
    } else {
      setStage(event.stage);
      if (event.detail) setLog((prev) => [...prev, event.detail!]);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setResult(null);
    setError("");
    setLog([]);
    setStage("checking");
    try {
      const res = await fetch("/api/explain", { method: "POST", body: JSON.stringify({ repoUrl: url }) });
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        lines.forEach((line) => onEvent(JSON.parse(line)));
      }
    } catch {
      setError("The connection dropped before the explainer was ready. Run it again.");
    }
    setStage(null);
  }

  const current = Object.keys(STAGES).indexOf(stage ?? "");

  return (
    <main className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="repo" className="sr-only">GitHub repository URL</label>
        <input
          id="repo"
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/owner/name"
          className="min-w-0 flex-1 rounded-md border border-rule bg-sheet px-4 py-3 placeholder:text-soft"
        />
        <button disabled={stage !== null} className="rounded-md bg-route px-6 py-3 font-semibold text-ground disabled:opacity-50">
          {stage ? "Explaining…" : "Explain repo"}
        </button>
      </form>

      {error && <p role="alert" className="mt-6 border-l-4 border-[#ff8577] pl-4">{error}</p>}

      {!result && !stage && !error && (
        <div className="max-w-2xl pt-24">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Find your way around any repo</h1>
          <p className="mt-5 text-lg leading-relaxed text-soft">
            Paste a public GitHub URL. Claude reads the code and draws you a map: how the parts connect, what happens in the main flows, and which files to open first. It takes a few minutes.
          </p>
        </div>
      )}

      {stage && (
        <section className="pt-16" aria-live="polite">
          <ol className="flex flex-wrap gap-x-8 gap-y-3 text-xl">
            {Object.values(STAGES).map((label, i) => (
              <li key={label} className={i === current ? "font-semibold text-route" : i < current ? "text-ink" : "text-soft/60"}>
                {label}{i < current && " ✓"}
              </li>
            ))}
          </ol>
          <ul className="mt-8 space-y-1 font-mono text-sm text-soft">
            {log.slice(-10).map((line, i) => <li key={log.length + i} className="truncate">{line}</li>)}
          </ul>
        </section>
      )}

      {result && <ExplainerView {...result} />}
    </main>
  );
}
