import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Sandbox } from "@vercel/sandbox";
import type { Explainer } from "@/agent/schema.ts";
import pkg from "@/package.json";

export type Progress = { stage: "cloning" | "exploring" | "writing" | "validating"; detail?: string };

const agentFile = async (name: string) => ({
  path: `/vercel/sandbox/agent/${name}`,
  content: await readFile(join(process.cwd(), "agent", name)),
});

// Clones the repo in a fresh sandbox and runs agent/explain.ts there. Yields progress, returns the explainer.
export async function* explainInSandbox(repo: string): AsyncGenerator<Progress, Explainer> {
  yield { stage: "cloning" };
  const sandbox = await Sandbox.create({
    timeout: 290_000,
    persistent: false,
    // The real key is added to requests on their way out, so code in the sandbox never sees it.
    env: { ANTHROPIC_API_KEY: "added-by-network-policy", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" },
    networkPolicy: {
      allow: {
        "github.com": [],
        "registry.npmjs.org": [],
        "api.anthropic.com": [{ transform: [{ headers: { "x-api-key": process.env.ANTHROPIC_API_KEY! } }] }],
      },
    },
  });
  try {
    const run = async (cmd: string, args: string[]) => {
      const done = await sandbox.runCommand(cmd, args);
      if (done.exitCode !== 0) throw new Error(`${cmd} failed: ${(await done.stderr()).slice(-500)}`);
    };
    const deps = ["@anthropic-ai/claude-agent-sdk", "zod"] as const;
    await sandbox.writeFiles([
      { path: "/vercel/sandbox/package.json", content: '{"type":"module"}' },
      await agentFile("explain.ts"),
      await agentFile("schema.ts"),
    ]);
    await Promise.all([
      run("git", ["clone", "--depth", "1", `https://github.com/${repo}.git`, "/vercel/sandbox/repo"]),
      run("npm", ["install", "--no-audit", "--no-fund", ...deps.map((d) => `${d}@${pkg.dependencies[d]}`)]),
    ]);

    const agent = await sandbox.runCommand({
      cmd: "node",
      args: ["agent/explain.ts", "repo"],
      cwd: "/vercel/sandbox",
      detached: true,
    });
    let json = "";
    let buffer = "";
    let error = "The agent stopped before it finished.";
    for await (const log of agent.logs()) {
      if (log.stream === "stdout") {
        json += log.data;
        continue;
      }
      buffer += log.data;
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith("{")) continue; // Node warnings
        const event = JSON.parse(line);
        if (event.stage === "error") error = event.detail;
        else if (event.stage === "finished") console.log(repo, event.detail);
        else yield event;
      }
    }
    if ((await agent.wait()).exitCode !== 0) throw new Error(error);
    return JSON.parse(json);
  } finally {
    await sandbox.stop();
  }
}
