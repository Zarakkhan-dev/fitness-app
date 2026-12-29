import { z } from 'zod';

export const analyzeFoodBodySchema = z
  .object({
    query: z.string().trim().min(2).max(160).optional(),
    image: z.string().min(32).max(1_200_000).optional(),
    caption: z.string().trim().max(160).optional(),
    servingGrams: z.coerce.number().positive().max(5000).optional(),
  })
  .refine((v) => Boolean(v.query || v.image), { message: 'Provide a food name or a photo.' });

export const dietPlanBodySchema = z.object({
  age: z.coerce.number().int().min(10).max(100).optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  weightKg: z.coerce.number().min(20).max(300).optional(),
  heightCm: z.coerce.number().min(100).max(250).optional(),
  activity: z.enum(['low', 'moderate', 'high']).optional(),
  goal: z.enum(['fat_loss', 'maintain', 'muscle_gain']).optional(),
  dietPreference: z.string().trim().max(60).optional(),
  allergies: z.array(z.string().trim().max(60)).max(20).optional(),
  calorieTarget: z.coerce.number().int().min(800).max(6000).optional(),
});
