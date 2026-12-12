"use client";

import { useState } from "react";
import dagre from "@dagrejs/dagre";
import { Background, Controls, MarkerType, Position, ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Explainer } from "@/agent/schema.ts";

const COLORS = ["#7cc6fe", "#ff9f8a", "#8fe0b0", "#c9a7ff", "#ffc857", "#f59ad0", "#6fe0dc", "#c3cbe0"];
const WIDTH = 190;
const HEIGHT = 64;

function layout({ nodes, edges }: Explainer["architecture"]) {
  const graph = new dagre.graphlib.Graph({ multigraph: true });
  graph.setGraph({ rankdir: "TB", nodesep: 50, ranksep: 64 });
  graph.setDefaultEdgeLabel(() => ({}));
  nodes.forEach((n) => graph.setNode(n.id, { width: WIDTH, height: HEIGHT }));
  edges.forEach((e, i) => graph.setEdge(e.from, e.to, {}, String(i)));
  dagre.layout(graph);
  return (id: string) => ({ x: graph.node(id).x - WIDTH / 2, y: graph.node(id).y - HEIGHT / 2 });
}

// Draws A→B and B→A as one double-headed line, so they don't overlap.
function mergePairs(edges: Explainer["architecture"]["edges"]) {
  const merged: ((typeof edges)[number] & { both?: boolean })[] = [];
  for (const e of edges) {
    const back = merged.find((m) => m.from === e.to && m.to === e.from);
    if (back) Object.assign(back, { label: `${back.label} / ${e.label}`, both: true });
    else merged.push({ ...e });
  }
  return merged;
}

export default function Diagram({ architecture }: { architecture: Explainer["architecture"] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const { nodes } = architecture;
  const edges = mergePairs(architecture.edges);
  const position = layout({ nodes, edges });
  const kinds = [...new Set(nodes.map((n) => n.kind))];
  const color = (kind: string) => COLORS[kinds.indexOf(kind) % COLORS.length];
  const touches = (e: (typeof edges)[number]) => e.from === selected || e.to === selected;
  const near = new Set([selected, ...edges.filter(touches).flatMap((e) => [e.from, e.to])]);

  return (
    <>
      <div className="h-[44rem] overflow-hidden rounded-lg border border-rule bg-sheet">
        <ReactFlow
          style={{ background: "transparent" }}
          fitView
          minZoom={0.2}
          nodesConnectable={false}
          preventScrolling={false}
          zoomOnScroll={false}
          onNodeClick={(_, node) => setSelected(node.id === selected ? null : node.id)}
          onPaneClick={() => setSelected(null)}
          nodes={nodes.map((n) => {
            const dim = selected !== null && !near.has(n.id);
            return {
            id: n.id,
            position: position(n.id),
            data: { label: n.label },
            sourcePosition: Position.Bottom,
            targetPosition: Position.Top,
            draggable: false,
            style: {
              width: WIDTH,
              minHeight: HEIGHT,
              display: "grid",
              placeItems: "center",
              fontSize: 14,
              fontWeight: 600,
              // A dimmed part fades its fill but keeps its label readable.
              color: dim ? "#a9b4d0" : "#17203a",
              background: dim ? color(n.kind) + "2e" : color(n.kind),
              border: "none",
              borderRadius: 6,
            },
            };
          })}
          edges={edges.map((e, i) => {
            const lit = selected !== null && touches(e);
            const stroke = lit ? "#ffc857" : "#8290b8";
            return {
              id: String(i),
              source: e.from,
              target: e.to,
              label: lit ? e.label : undefined, // labels show only while a part is traced
              zIndex: lit ? 1 : 0,
              markerEnd: { type: MarkerType.ArrowClosed, color: stroke },
              markerStart: e.both ? { type: MarkerType.ArrowClosed, color: stroke, orient: "auto-start-reverse" } : undefined,
              style: { stroke, strokeWidth: lit ? 2.5 : 1.5, opacity: selected && !lit ? 0.15 : 1 },
              labelStyle: { fill: "#edf0f8", fontSize: 12 },
              labelBgStyle: { fill: "#1f2a49" },
            };
          })}
        >
          <Background color="#3a486f" gap={24} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-soft">
        {kinds.map((kind) => (
          <li key={kind} className="flex items-center gap-2">
            <span className="size-3 rounded-sm" style={{ background: color(kind) }} />
            {kind}
          </li>
        ))}
        <li className="sm:ml-auto">Select a part to see what its connections do</li>
      </ul>
    </>
  );
}
