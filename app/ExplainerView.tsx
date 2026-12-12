"use client";

import { useState, type ReactNode } from "react";
import Diagram from "./Diagram";
import type { Result } from "./Explorer";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-8 text-2xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default function ExplainerView({ repo, sha, explainer: x }: Result) {
  const [flow, setFlow] = useState(0);
  const [copied, setCopied] = useState(false);

  // GitHub redirects /blob/ to /tree/ when the path is a folder.
  const File = ({ path }: { path: string }) => (
    <a
      href={`https://github.com/${repo}/blob/${sha}/${path}`}
      target="_blank"
      rel="noreferrer"
      className="font-mono text-sm break-all text-route underline-offset-4 hover:underline"
    >
      {path}
    </a>
  );

  async function share() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  }

  return (
    <article className="space-y-24 pt-20 pb-28">
      <header>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{x.name}</h1>
          <button onClick={share} className="rounded-md border border-rule px-4 py-2 hover:bg-sheet">
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
        <p className="mt-5 max-w-3xl text-xl leading-relaxed">{x.oneLiner}</p>
        <p className="mt-3 max-w-3xl leading-relaxed text-soft">{x.whoItsFor}</p>
      </header>

      <Section title="How it fits together">
        <Diagram architecture={x.architecture} />
      </Section>

      <Section title="Key flows">
        <div role="tablist" className="flex flex-wrap gap-2">
          {x.keyFlows.map((f, i) => (
            <button
              key={f.title}
              role="tab"
              aria-selected={i === flow}
              onClick={() => setFlow(i)}
              className={`rounded-md px-4 py-2 text-left ${i === flow ? "bg-ink font-semibold text-ground" : "bg-sheet text-soft hover:text-ink"}`}
            >
              {f.title}
            </button>
          ))}
        </div>
        <ol role="tabpanel" className="mt-10 ml-4 border-l-2 border-route">
          {x.keyFlows[flow]?.steps.map((step, i) => (
            <li key={i} className="relative pb-8 pl-10 last:pb-0">
              <span className="absolute top-0 -left-[0.95rem] grid size-7 place-items-center rounded-full bg-route text-sm font-semibold text-ground">
                {i + 1}
              </span>
              <p className="max-w-2xl leading-relaxed">{step.what}</p>
              <File path={step.file} />
            </li>
          ))}
        </ol>
      </Section>

      <div className="grid gap-x-20 gap-y-24 lg:grid-cols-2">
        <Section title="Start here">
          <ol className="space-y-7">
            {x.startHere.map((s, i) => (
              <li key={s.file} className="flex gap-4">
                <span className="w-4 text-xl font-semibold text-soft">{i + 1}</span>
                <div>
                  <File path={s.file} />
                  <p className="mt-1 leading-relaxed text-soft">{s.why}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Folders">
          <dl className="divide-y divide-rule border-y border-rule">
            {x.folderMap.map((f) => (
              <div key={f.path} className="py-4">
                <dt><File path={f.path} /></dt>
                <dd className="mt-1 leading-relaxed text-soft">{f.purpose}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Built with">
          <ul className="space-y-4">
            {x.stack.map((s) => (
              <li key={s.name} className="leading-relaxed">
                <strong className="font-semibold">{s.name}</strong> <span className="text-soft">{s.role}</span>
              </li>
            ))}
          </ul>
        </Section>

        {x.caveats.length > 0 && (
          <Section title="Not sure about">
            <ul className="list-disc space-y-4 rounded-lg bg-sheet py-7 pr-8 pl-11 leading-relaxed">
              {x.caveats.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </Section>
        )}
      </div>
    </article>
  );
}
