import { z } from "zod";

const randomizeFieldSchema = z.object({
  min: z.number(),
  max: z.number(),
  decimals: z.number().int().min(0).max(6).optional(),
});

export const mqttDeviceSchema = z.object({
  brokerUrl: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(1),
  topic: z.string().min(1),
  qos: z.union([z.literal(0), z.literal(1)]).default(1),
});

export const httpDeviceSchema = z.object({
  ingestUrl: z.string().min(1),
  accessKey: z.string().min(1),
});

export const deviceInputSchema = z
  .object({
    label: z.string().min(1),
    protocol: z.enum(["mqtt", "http"]),
    tags: z.array(z.string()).optional().default([]),
    mqtt: mqttDeviceSchema.optional().nullable(),
    http: httpDeviceSchema.optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.protocol === "mqtt" && !val.mqtt) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "mqtt config required when protocol=mqtt", path: ["mqtt"] });
    }
    if (val.protocol === "http" && !val.http) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "http config required when protocol=http", path: ["http"] });
    }
  });

const rateSchema = z
  .object({
    messagesPerSecond: z.number().positive().optional(),
    intervalSeconds: z.number().positive().optional(),
    jitterPct: z.number().min(0).max(100).optional().default(0),
  })
  .superRefine((val, ctx) => {
    const hasRate = val.messagesPerSecond !== undefined;
    const hasInterval = val.intervalSeconds !== undefined;
    if (hasRate === hasInterval) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "exactly one of messagesPerSecond or intervalSeconds is required",
      });
    }
  });

export const runDeviceConfigSchema = z.object({
  deviceId: z.string().min(1),
  rate: rateSchema,
  payload: z.record(z.any()).optional().default({}),
  randomize: z.record(randomizeFieldSchema).optional().default({}),
  seqField: z.string().optional(),
});

export const runConfigSchema = z.object({
  name: z.string().optional(),
  global: z
    .object({
      durationSeconds: z.number().positive().optional(),
      totalMessages: z.number().int().positive().optional(),
      rampUpSeconds: z.number().min(0).optional().default(0),
      maxInFlightPerDevice: z.number().int().positive().optional().default(20),
      errorRateExitThreshold: z.number().min(0).max(1).optional(),
    })
    .superRefine((val, ctx) => {
      if (!val.durationSeconds && !val.totalMessages) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "either global.durationSeconds or global.totalMessages is required",
        });
      }
    }),
  devices: z.array(runDeviceConfigSchema).min(1),
});

export const generateRequestSchema = z.object({
  template: z.union([deviceInputSchema, z.array(deviceInputSchema)]).optional(),
  credentials: z.array(deviceInputSchema).optional(),
  count: z.number().int().positive().max(5000).optional(),
  labelPrefix: z.string().optional().default("gen"),
});
