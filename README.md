# denodeploy-mcp

MCP server for the [Deno Deploy v2 API](https://api.deno.com/v2/docs). Full coverage of Apps, Revisions, Layers, and Timelines.

Built on [fastmcp](https://github.com/punkpeye/fastmcp) + [Deno](https://deno.com).

## Requirements

- [Deno](https://deno.com) 2.x
- A Deno Deploy access token from <https://dash.deno.com/account#access-tokens>

## Setup

```bash
git clone <this-repo>
cd denodeploy-mcp
deno task check
```

Set the token:

```bash
export DENO_DEPLOY_TOKEN=ddo_xxxxxxxxxxxx
```

Or use a local `.env` file (gitignored):

```
DENO_DEPLOY_TOKEN=ddo_xxxxxxxxxxxx
```

## Run

```bash
deno task dev      # run with .env auto-load
deno task start    # run without .env
deno task compile  # build single binary to dist/denodeploy-mcp
```

## Usage with Claude Code

Add to `~/.claude.json` (or project `.mcp.json`):

```json
{
  "mcpServers": {
    "denodeploy": {
      "command": "deno",
      "args": ["run", "-A", "/absolute/path/to/denodeploy-mcp/src/index.ts"],
      "env": { "DENO_DEPLOY_TOKEN": "ddo_xxx" }
    }
  }
}
```

Or use the compiled binary:

```json
{
  "mcpServers": {
    "denodeploy": {
      "command": "/absolute/path/to/denodeploy-mcp/dist/denodeploy-mcp",
      "env": { "DENO_DEPLOY_TOKEN": "ddo_xxx" }
    }
  }
}
```

## Tools

### Apps
`apps_list`, `apps_create`, `apps_get`, `apps_update`, `apps_delete`, `apps_deploy`, `apps_logs`, `apps_revisions`

### Layers
`layers_list`, `layers_create`, `layers_get`, `layers_update`, `layers_delete`, `layers_apps`

### Revisions
`revisions_get`, `revisions_delete`, `revisions_build_logs`, `revisions_cancel`, `revisions_progress`, `revisions_timelines`

## License

MIT
