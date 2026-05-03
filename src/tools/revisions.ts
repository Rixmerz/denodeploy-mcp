import type { FastMCP } from "fastmcp";
import { z } from "zod";
import { apiDelete, apiGet, apiPost, apiStreamCollect } from "../client.ts";

export function registerRevisionTools(server: FastMCP) {
  server.addTool({
    name: "revisions_get",
    description: "Get full revision details (status, env_vars, config, layers, ...).",
    parameters: z.object({ revision: z.string() }),
    execute: async ({ revision }) =>
      JSON.stringify(await apiGet(`/v2/revisions/${encodeURIComponent(revision)}`), null, 2),
  });

  server.addTool({
    name: "revisions_delete",
    description: "Delete a revision. Active revisions cannot be deleted.",
    parameters: z.object({ revision: z.string() }),
    execute: async ({ revision }) => {
      await apiDelete(`/v2/revisions/${encodeURIComponent(revision)}`);
      return `Deleted revision ${revision}`;
    },
  });

  server.addTool({
    name: "revisions_cancel",
    description: "Request cancellation of an in-progress build.",
    parameters: z.object({ revision: z.string() }),
    execute: async ({ revision }) =>
      JSON.stringify(
        await apiPost(`/v2/revisions/${encodeURIComponent(revision)}/cancel`),
        null,
        2,
      ),
  });

  server.addTool({
    name: "revisions_build_logs",
    description:
      "Stream build logs for a revision. Collected up to max_lines or timeout_ms. " +
      "Filter by `step` (preparing, installing, building, ...) or by `timeline` slug.",
    parameters: z.object({
      revision: z.string(),
      step: z.string().optional(),
      timeline: z.string().optional(),
      max_lines: z.number().int().optional(),
      timeout_ms: z.number().int().optional(),
    }),
    execute: async ({ revision, max_lines, timeout_ms, ...q }) =>
      await apiStreamCollect(
        `/v2/revisions/${encodeURIComponent(revision)}/build_logs`,
        q,
        { maxLines: max_lines, timeoutMs: timeout_ms },
      ),
  });

  server.addTool({
    name: "revisions_progress",
    description: "Stream stage-by-stage build progress for a revision.",
    parameters: z.object({
      revision: z.string(),
      max_lines: z.number().int().optional(),
      timeout_ms: z.number().int().optional(),
    }),
    execute: async ({ revision, max_lines, timeout_ms }) =>
      await apiStreamCollect(
        `/v2/revisions/${encodeURIComponent(revision)}/progress`,
        undefined,
        { maxLines: max_lines, timeoutMs: timeout_ms },
      ),
  });

  server.addTool({
    name: "revisions_timelines",
    description: "List timelines (domain routing partitions) attached to a revision.",
    parameters: z.object({ revision: z.string() }),
    execute: async ({ revision }) =>
      JSON.stringify(
        await apiGet(`/v2/revisions/${encodeURIComponent(revision)}/timelines`),
        null,
        2,
      ),
  });
}
