import { z } from "zod";

export const Explainer = z
  .object({
    name: z.string(),
    oneLiner: z.string(),
    whoItsFor: z.string(),
    stack: z.array(z.object({ name: z.string(), role: z.string() })),
    architecture: z.object({
      nodes: z.array(z.object({ id: z.string(), label: z.string(), kind: z.string() })),
      edges: z.array(z.object({ from: z.string(), to: z.string(), label: z.string() })),
    }),
    keyFlows: z
      .array(z.object({ title: z.string(), steps: z.array(z.object({ file: z.string(), what: z.string() })) }))
      .max(3),
    folderMap: z.array(z.object({ path: z.string(), purpose: z.string() })),
    startHere: z.array(z.object({ file: z.string(), why: z.string() })).max(5),
    caveats: z.array(z.string()),
  })
  .superRefine(({ architecture: { nodes, edges } }, ctx) => {
    const ids = new Set(nodes.map((n) => n.id));
    edges.forEach((e, i) => {
      for (const end of ["from", "to"] as const)
        if (!ids.has(e[end]))
          ctx.addIssue({ code: "custom", path: ["architecture", "edges", i, end], message: `no node with id "${e[end]}"` });
    });
  });

export type Explainer = z.infer<typeof Explainer>;
