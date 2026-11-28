import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(['farmer', 'researcher']).default('farmer'), // admin can only be set directly in the DB
  preferredLanguage: z.string().max(8).optional(),
});
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const refreshSchema = z.object({ refreshToken: z.string().min(10) });

export const farmSchema = z.object({
  farmName: z.string().min(1).max(120),
  location: z
    .object({
      division: z.string().optional(), district: z.string().optional(), upazila: z.string().optional(),
      latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(),
    })
    .default({}),
  landArea: z.number().positive().optional(),
  landUnit: z.string().default('hectare'),
  soilType: z.string().optional(),
  irrigationType: z.string().optional(),
});

export const soilSchema = z.object({
  farmId: z.string().length(24),
  nutrients: z.object({
    nitrogen: z.number().min(0).max(500).optional(),
    phosphorus: z.number().min(0).max(500).optional(),
    potassium: z.number().min(0).max(500).optional(),
  }).default({}),
  ph: z.number().min(0).max(14).optional(),
  moisture: z.number().min(0).max(100).optional(),
  organicCarbon: z.number().min(0).optional(),
  soilTexture: z.string().optional(),
  measurementSource: z.string().optional(),
  measurementDate: z.coerce.date().optional(),
});

const opt = (s) => s.optional();
export const cropInput = z.object({
  N: z.number().min(0).max(500), P: z.number().min(0).max(500), K: z.number().min(0).max(500),
  ph: z.number().min(0).max(14), temperature: z.number().min(-10).max(60),
  humidity: z.number().min(0).max(100), rainfall: z.number().min(0).max(10000),
  moisture: opt(z.number().min(0).max(100)), district: opt(z.string()), season: opt(z.string()),
});
export const yieldInput = z.object({
  crop: z.string().min(1), district: opt(z.string()), division: opt(z.string()), season: opt(z.string()),
  year: z.number().int().min(1900).max(2100), area: opt(z.number().positive()),
  rainfall: opt(z.number().min(0).max(10000)), temperature: opt(z.number().min(-10).max(60)),
  humidity: opt(z.number().min(0).max(100)), prev_year_yield: opt(z.number().min(0)),
});
export const fertilizerInput = z.object({
  crop: z.string().min(1), N: opt(z.number().min(0)), P: opt(z.number().min(0)), K: opt(z.number().min(0)),
  ph: opt(z.number().min(0).max(14)), soil_texture: opt(z.string()), growth_stage: opt(z.string()),
  moisture: opt(z.number().min(0).max(100)),
});

export const inputSchemas = { crop: cropInput, yield: yieldInput, fertilizer: fertilizerInput };

export const predictionRequest = (inputSchema) =>
  z.object({ farmId: z.string().length(24).optional(), features: inputSchema, explain: z.boolean().default(false) });
