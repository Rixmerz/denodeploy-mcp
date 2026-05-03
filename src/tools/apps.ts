import type { FastMCP } from "fastmcp";
import { z } from "zod";
import { apiDelete, apiGet, apiPatch, apiPost, apiStreamCollect } from "../client.ts";
import {
  Assets,
  Config,
  EnvVarInput,
  EnvVarInputForDeploy,
  EnvVarUpdate,
  Labels,
  LayerRefInput,
  Partition,
} from "../schemas.ts";

export function registerAppTools(server: FastMCP) {
  server.addTool({
    name: "apps_list",
    description: "List apps. Filter by labels (e.g. \"custom.env=prod\") or by layer ID/slug.",
    parameters: z.object({
      cursor: z.string().optional(),
      limit: z.number().int().min(1).max(100).optional(),
      labels: z.string().optional().describe("Label filter, e.g. 'custom.env=prod'"),
      layer: z.string().optional().describe("Filter by layer ID or slug"),
    }),
    execute: async (a) => JSON.stringify(await apiGet("/v2/apps", a), null, 2),
  });

  server.addTool({
    name: "apps_create",
    description: "Create a new app.",
    parameters: z.object({
      slug: z.string().optional().describe("Random slug if omitted"),
      labels: Labels.optional(),
      layers: z.array(LayerRefInput).optional(),
      env_vars: z.array(EnvVarInput).optional(),
      config: Config.optional(),
    }),
    execute: async (a) => JSON.stringify(await apiPost("/v2/apps", a), null, 2),
  });

  server.addTool({
    name: "apps_get",
    description: "Get full app details by ID or slug.",
    parameters: z.object({ app: z.string().describe("App ID or slug") }),
    execute: async ({ app }) =>
      JSON.stringify(await apiGet(`/v2/apps/${encodeURIComponent(app)}`), null, 2),
  });

  server.addTool({
    name: "apps_update",
    description:
      "Update an app. env_vars uses deep merge (use {id|key, delete:true} to remove a var). " +
      "config and labels are full replacements.",
    parameters: z.object({
      app: z.string(),
      slug: z.string().optional(),
      labels: Labels.optional(),
      layers: z.array(LayerRefInput).optional(),
      env_vars: z.array(EnvVarUpdate).optional(),
      config: Config.optional(),
    }),
    execute: async ({ app, ...body }) =>
      JSON.stringify(await apiPatch(`/v2/apps/${encodeURIComponent(app)}`, body), null, 2),
  });

  server.addTool({
    name: "apps_delete",
    description: "Delete an app and all its revisions. Irreversible.",
    parameters: z.object({ app: z.string() }),
    execute: async ({ app }) => {
      await apiDelete(`/v2/apps/${encodeURIComponent(app)}`);
      return `Deleted app ${app}`;
    },
  });

  server.addTool({
    name: "apps_deploy",
    description:
      "Create a new revision (deployment) for an app. Provide assets as a path→Asset map. " +
      "config/layers/env_vars/labels override the app defaults for this revision only.",
    parameters: z.object({
      app: z.string(),
      assets: Assets,
      config: Config.optional(),
      layers: z.array(LayerRefInput).optional(),
      env_vars: z.array(EnvVarInputForDeploy).optional(),
      labels: Labels.optional(),
      partition: Partition.optional().describe("Partition keys, e.g. {\"git.branch\":\"main\"}"),
      description: z.string().optional(),
    }),
    execute: async ({ app, ...body }) =>
      JSON.stringify(await apiPost(`/v2/apps/${encodeURIComponent(app)}/deploy`, body), null, 2),
  });

  server.addTool({
    name: "apps_logs",
    description:
      "Query runtime logs for an app. `start` is required (ISO 8601 or epoch ms). " +
      "Set `stream:true` to collect a live tail.",
    parameters: z.object({
      app: z.string(),
      start: z.string().describe("ISO 8601 timestamp or unix epoch ms"),
      end: z.string().optional(),
      revision_id: z.string().optional(),
      level: z.enum(["debug", "info", "warn", "error"]).optional(),
      query: z.string().optional().describe("Free-text filter"),
      cursor: z.string().optional(),
      limit: z.number().int().min(1).max(1000).optional(),
      stream: z.boolean().optional().describe("If true, collect a live SSE tail"),
      max_lines: z.number().int().optional(),
      timeout_ms: z.number().int().optional(),
    }),
    execute: async ({ app, stream, max_lines, timeout_ms, ...q }) => {
      const path = `/v2/apps/${encodeURIComponent(app)}/logs`;
      if (stream) {
        return await apiStreamCollect(path, q, {
          maxLines: max_lines,
          timeoutMs: timeout_ms,
        });
      }
      return JSON.stringify(await apiGet(path, q), null, 2);
    },
  });

  server.addTool({
    name: "apps_revisions",
    description: "List revisions for an app.",
    parameters: z.object({
      app: z.string(),
      cursor: z.string().optional(),
      limit: z.number().int().min(1).max(100).optional(),
      status: z.enum(["skipped", "queued", "building", "succeeded", "failed"]).optional(),
    }),
    execute: async ({ app, ...q }) =>
      JSON.stringify(
        await apiGet(`/v2/apps/${encodeURIComponent(app)}/revisions`, q),
        null,
        2,
      ),
  });
}
