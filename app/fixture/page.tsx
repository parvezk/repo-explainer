import { Explainer } from "@/agent/schema.ts";
import fixture from "@/fixture.json";
import Explorer from "../Explorer";

// Build aid: renders saved agent output without calling the agent.
export default function FixturePage() {
  return <Explorer initial={{ repo: "pbakaus/impeccable", sha: "main", explainer: Explainer.parse(fixture) }} />;
}
