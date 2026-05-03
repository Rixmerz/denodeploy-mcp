#!/usr/bin/env -S deno run -A
import { FastMCP } from "fastmcp";
import { registerAppTools } from "./tools/apps.ts";
import { registerLayerTools } from "./tools/layers.ts";
import { registerRevisionTools } from "./tools/revisions.ts";

const server = new FastMCP({
  name: "denodeploy-mcp",
  version: "0.1.0",
  instructions:
    "Full Deno Deploy v2 API access. Tools are namespaced as apps_*, layers_*, revisions_*. " +
    "Auth via DENO_DEPLOY_TOKEN env var (get one at https://dash.deno.com/account#access-tokens).",
});

registerAppTools(server);
registerLayerTools(server);
registerRevisionTools(server);

await server.start({ transportType: "stdio" });
