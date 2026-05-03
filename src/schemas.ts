import { z } from "zod";

export const Labels = z.record(z.string(), z.string()).describe(
  "User-defined key-value labels. Example: {\"custom.env\": \"prod\"}",
);

export const LayerRefInput = z.string().describe("Layer ID or slug to reference");

export const Runtime = z.object({
  type: z.enum(["dynamic", "static"]),
  entrypoint: z.string().optional().describe("Required when type=dynamic"),
  args: z.array(z.string()).optional(),
  cwd: z.string().optional().describe("Required when type=static"),
  spa: z.boolean().optional(),
});

export const Config = z.object({
  framework: z.enum([
    "",
    "nextjs",
    "astro",
    "nuxt",
    "remix",
    "solidstart",
    "tanstackstart",
    "sveltekit",
    "fresh",
    "lume",
  ]).optional().describe("Framework preset. Mutually exclusive with runtime."),
  install: z.string().nullable().optional(),
  build: z.string().nullable().optional(),
  predeploy: z.string().nullable().optional(),
  runtime: Runtime.optional(),
  crons: z.boolean().optional(),
}).partial();

export const EnvVarInput = z.object({
  key: z.string().min(1).max(128),
  value: z.string().max(4096),
  secret: z.boolean().optional(),
  contexts: z.union([z.literal("all"), z.array(z.string())]).optional(),
});

export const EnvVarInputForDeploy = z.object({
  key: z.string().min(1).max(128),
  value: z.string().max(4096),
});

export const EnvVarUpdate = z.object({
  id: z.string().optional(),
  key: z.string().min(1).max(128).optional(),
  value: z.string().max(4096).optional(),
  secret: z.boolean().optional(),
  contexts: z.union([z.literal("all"), z.array(z.string())]).optional(),
  delete: z.boolean().optional(),
});

export const Asset = z.union([
  z.object({
    kind: z.literal("file").default("file"),
    encoding: z.enum(["utf-8", "base64"]).default("utf-8"),
    content: z.string(),
  }),
  z.object({
    kind: z.literal("symlink"),
    target: z.string(),
  }),
]);

export const Assets = z.record(z.string(), Asset).describe(
  "Source files keyed by path. Example: {\"main.ts\": {\"kind\":\"file\",\"content\":\"...\"}}",
);

export const Partition = z.record(z.string(), z.string());
