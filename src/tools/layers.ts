import type { FastMCP } from "fastmcp";
import { z } from "zod";
import { apiDelete, apiGet, apiPatch, apiPost } from "../client.ts";
import { EnvVarInput, EnvVarUpdate, LayerRefInput } from "../schemas.ts";

export function registerLayerTools(server: FastMCP) {
  server.addTool({
    name: "layers_list",
    description: "List layers in the organization.",
    parameters: z.object({
      search: z.string().optional(),
      cursor: z.string().optional(),
      limit: z.number().int().min(1).max(100).optional(),
    }),
    execute: async (q) => JSON.stringify(await apiGet("/v2/layers", q), null, 2),
  });

  server.addTool({
    name: "layers_create",
    description:
      "Create a layer. Layers are reusable bundles of env vars and other layer references.",
    parameters: z.object({
      slug: z.string(),
      description: z.string().optional(),
      layers: z.array(LayerRefInput).optional().describe("Base layers to include"),
      env_vars: z.array(EnvVarInput).optional(),
    }),
    execute: async (b) => JSON.stringify(await apiPost("/v2/layers", b), null, 2),
  });

  server.addTool({
    name: "layers_get",
    description: "Get layer details by ID or slug.",
    parameters: z.object({ layer: z.string() }),
    execute: async ({ layer }) =>
      JSON.stringify(await apiGet(`/v2/layers/${encodeURIComponent(layer)}`), null, 2),
  });

  server.addTool({
    name: "layers_update",
    description:
      "Update a layer. env_vars deep-merges (use {id|key, delete:true} to remove). " +
      "layers replaces all base references.",
    parameters: z.object({
      layer: z.string(),
      slug: z.string().optional(),
      description: z.string().optional(),
      layers: z.array(LayerRefInput).optional(),
      env_vars: z.array(EnvVarUpdate).optional(),
    }),
    execute: async ({ layer, ...body }) =>
      JSON.stringify(await apiPatch(`/v2/layers/${encodeURIComponent(layer)}`, body), null, 2),
  });

  server.addTool({
    name: "layers_delete",
    description: "Delete a layer. Fails if any app still references it.",
    parameters: z.object({ layer: z.string() }),
    execute: async ({ layer }) => {
      await apiDelete(`/v2/layers/${encodeURIComponent(layer)}`);
      return `Deleted layer ${layer}`;
    },
  });

  server.addTool({
    name: "layers_apps",
    description: "List apps that reference a given layer.",
    parameters: z.object({ layer: z.string() }),
    execute: async ({ layer }) =>
      JSON.stringify(await apiGet(`/v2/layers/${encodeURIComponent(layer)}/apps`), null, 2),
  });
}
