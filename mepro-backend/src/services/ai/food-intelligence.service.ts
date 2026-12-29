import { Food } from '../../models/Food';
import { User } from '../../models/User';
import { ApiError } from '../../utils/ApiError';
import { logger } from '../../utils/logger';
import { buildUserContext } from './fallback.service';
import {
  classify,
  cosineSimilarity,
  embed,
  imageClassify,
  lexicalSimilarity,
  generateText,
  AI_VISION_MODEL_ID,
  type EmbeddingVector,
} from './model.service';

/**
 * Pure local Xenova/Transformers.js food intelligence.
 *
 * - Text questions: semantic retrieval with `all-MiniLM-L6-v2` over the live
 *   MongoDB food catalogue, plus `nli-deberta-v3-xsmall` for diet-topic labels.
 * - Photos: `juan1211/pratos-convnext-tiny-food101` (quantised ConvNeXt)
 *   identifies the dish offline, then embeddings match it to catalogue nutrition.
 * - Diet plans: classifier + embeddings select real catalogue foods that fit
 *   Mifflin-St Jeor calorie and macro targets. Nothing is hardcoded in the web
 *   client; every number comes from the model + the food database.
 */

export interface CatalogFood {
  _id: unknown;
  name: string;
  localName?: string;
  category: string;
  origin?: string;
  calories: number; // per 100 g
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
  sugarG?: number;
  sodiumMg?: number;
  defaultServingGrams?: number;
  servings?: { name: string; grams: number; isDefault: boolean }[];
  dietTags?: string[];
  allergens?: string[];
  healthScore?: number;
  isCommon?: boolean;
}

export interface FoodAlternative {
  foodId: string;
  name: string;
  calories: number;
  score: number;
}

export interface AnalyzedFood {
  name: string;
  localName?: string;
  foodId?: string;
  serving: string;
  servingGrams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  category: string;
  tags: string[];
  tip: string;
  confidence: number;
  provider: 'xenova-embedding' | 'xenova-vision' | 'rules';
  detectedLabel?: string;
  visionModel?: string;
  visionUnavailable?: boolean;
  alternatives: FoodAlternative[];
  disclaimer: string;
}

const DISCLAIMER =
  'Values are estimates from the food database and local AI models. Portion size in photos cannot be measured precisely — adjust grams for accuracy. Not medical advice.';

const SLOT_QUERIES = [
  {
    meal: 'Breakfast',
    time: '08:00',
    query: 'high protein breakfast oats eggs yogurt banana whole grain',
    share: 0.25,
    note: 'High-fiber, protein-first start for stable morning energy.',
  },
  {
    meal: 'Lunch',
    time: '13:00',
    query: 'balanced lunch chicken rice lentils vegetables dal roti',
    share: 0.32,
    note: 'Complete plate: lean protein, smart carb and vegetables.',
  },
  {
    meal: 'Snack',
    time: '16:30',
    query: 'healthy snack fruit nuts yogurt protein shake',
    share: 0.13,
    note: 'Bridges the afternoon gap and supports recovery.',
  },
  {
    meal: 'Dinner',
    time: '19:30',
    query: 'light dinner grilled fish chicken tofu vegetables salad',
    share: 0.3,
    note: 'Keep protein steady, keep carbs lighter in the evening.',
  },
] as const;

async function loadCatalogue(excludeAllergens: string[] = [], dietPreference?: string): Promise<CatalogFood[]> {
  const filter: Record<string, unknown> = { isActive: true };
  if (excludeAllergens.length) filter.allergens = { $nin: excludeAllergens };
  if (dietPreference && dietPreference !== 'none' && dietPreference !== 'balanced') {
    filter.dietTags = { $in: [dietPreference] };
  }
  const foods = await Food.find(filter)
    .select('name localName category origin calories proteinG carbsG fatG fiberG sugarG sodiumMg defaultServingGrams servings dietTags allergens healthScore isCommon')
    .limit(300)
    .lean() as unknown as CatalogFood[];
  return foods.length ? foods : (await Food.find({ isActive: true }).limit(300).lean() as unknown as CatalogFood[]);
}

function scaled(food: CatalogFood, grams: number) {
  const ratio = grams / 100;
  const r = (n: number) => Math.round(n * 10) / 10;
  return {
    calories: Math.round(food.calories * ratio),
    proteinG: r(food.proteinG * ratio),
    carbsG: r(food.carbsG * ratio),
    fatG: r(food.fatG * ratio),
    fiberG: r((food.fiberG ?? 0) * ratio),
  };
}

function defaultServing(food: CatalogFood): { grams: number; label: string } {
  const chosen =
    food.servings?.find((s) => s.isDefault) ??
    food.servings?.[0] ??
    null;
  if (chosen) return { grams: chosen.grams, label: chosen.name };
  const grams = food.defaultServingGrams ?? 100;
  return { grams, label: `${grams} g` };
}

/* ------------------------------------------------------- hybrid retrieval */

const STOP_WORDS = new Set(['cooked', 'raw', 'fresh', 'plate', 'bowl', 'gram', 'grams', 'the', 'and', 'with']);

/** Spelling variants only — never treat different dishes as synonyms. */
const VARIANT_GROUPS = [
  ['pulao', 'pulav', 'pilaf'],
  ['biryani', 'biriyaani', 'biriyani'],
  ['paneer', 'panir'],
  ['yogurt', 'yoghurt', 'curd'],
  ['chapati', 'chapathi', 'roti'],
];

function tokenise(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

function canonical(token: string): string {
  return VARIANT_GROUPS.find((group) => group.includes(token))?.[0] ?? token;
}

/** Overlap of meaningful query words with the dish's own name. */
function nameOverlap(query: string, food: CatalogFood) {
  const q = tokenise(query);
  const name = tokenise(`${food.name} ${food.localName ?? ''}`);
  if (!q.length || !name.length) return { score: 0, exact: false, hits: 0, firstHit: false };
  const qKeys = [...new Set(q.map(canonical))];
  const nameKeys = new Set(name.map(canonical));
  let hits = 0;
  for (const key of qKeys) if (nameKeys.has(key)) hits += 1;
  const exact = qKeys.length === 1 && nameKeys.has(qKeys[0]);
  const coverage = hits / qKeys.length;
  // Reward focused names and penalise unrelated extra words in the food name.
  const precision = name.length > q.length ? Math.max(0.45, q.length / name.length) : 1;
  // When a user names two dishes (e.g. "Pulao Biryani"), the first one wins.
  const firstHit = nameKeys.has(qKeys[0]);
  return {
    score: Math.min(1, coverage * 0.8 + precision * 0.2 + (exact ? 0.15 : 0)),
    exact,
    hits,
    firstHit,
  };
}

/** Cached catalogue embeddings — rebuilt only when the catalogue changes. */
let catalogueVectorCache: { key: string; vectors: EmbeddingVector[] } | null = null;

async function getCatalogueVectors(foods: CatalogFood[]): Promise<EmbeddingVector[] | null> {
  const key = foods.map((f) => String(f._id)).join(',');
  if (catalogueVectorCache && catalogueVectorCache.key === key) return catalogueVectorCache.vectors;
  const descriptions = foods.map((f) =>
    [f.name, f.localName, f.category, f.origin, (f.dietTags ?? []).join(' ')].filter(Boolean).join(' '),
  );
  const vectors = await embed(descriptions);
  if (!vectors || vectors.length !== foods.length) return null;
  catalogueVectorCache = { key, vectors };
  return vectors;
}

/**
 * Hybrid Xenova retrieval: semantic embeddings + exact name/token overlap.
 * Pure cosine similarity over "food descriptions" makes unrelated foods (e.g.
 * papaya) rank near biryani; name overlap keeps the dish identity accurate.
 */
async function semanticallyRank(
  query: string,
  foods: CatalogFood[],
): Promise<{ food: CatalogFood; score: number; confidence: number; nameScore: number; semantic: number }[] | null> {
  const [qVectors, catalogue] = await Promise.all([
    embed([query]),
    getCatalogueVectors(foods),
  ]);
  if (!qVectors?.[0] || !catalogue) return null;
  const q = qVectors[0].vector;

  const scored = foods.map((food, i) => {
    const semantic = cosineSimilarity(q, catalogue[i].vector);
    const { score: nameScore, exact, hits, firstHit } = nameOverlap(query, food);
    const lexical = lexicalSimilarity(query, food.name);
    const combined =
      hits * 0.18 +
      nameScore * 0.5 +
      semantic * 0.22 +
      lexical * 0.1 +
      (exact ? 0.12 : 0) +
      (firstHit ? 0.08 : 0);
    // Calibrated confidence: semantic cosine values for exact food names are
    // typically 0.35-0.55, so report a human-meaningful match percentage.
    const confidence = nameScore > 0
      ? Math.min(0.97, Math.max(0.5, 0.45 + combined * 0.55))
      : Math.min(0.5, Math.max(0.15, semantic));
    return { food, score: combined, confidence, nameScore, semantic, hits };
  }).sort((a, b) => b.score - a.score);

  // Keep "Also matched" in the same dish family: never surface papaya or dal
  // makhani as an alternative to pulao just because both are South Asian.
  const bestName = scored[0]?.nameScore ?? 0;
  if (bestName >= 0.3) {
    const family = scored.filter((r) => r.nameScore >= Math.max(0.3, bestName * 0.5));
    return family.length >= 1 ? family : scored.slice(0, 3);
  }
  return scored.slice(0, 4);
}

/** Zero-shot diet-topic tagging using the local NLI model. */
async function foodTags(food: CatalogFood): Promise<string[]> {
  const labels = ['high protein', 'high fiber', 'low calorie', 'balanced meal', 'indulgent treat'];
  const result = await classify(`${food.name} ${food.category}`, labels);
  if (!result) return [];
  return result.filter((r) => r.score >= 0.35).slice(0, 2).map((r) => r.label);
}

function tipFor(food: CatalogFood, tags: string[]): string {
  const grams = food.defaultServingGrams ?? 100;
  const factor = grams / 100;
  const base = `${food.name} (${grams} g) is about ${Math.round(food.calories * factor)} kcal with ${Math.round(food.proteinG * factor)} g protein.`;
  if (tags.includes('high protein')) return `${base} Strong protein choice — pair it with vegetables and a measured carb.`;
  if (tags.includes('high fiber')) return `${base} Good fiber content — keeps you full between meals.`;
  if (tags.includes('low calorie')) return `${base} Light choice; add a protein source to make it a complete meal.`;
  if (tags.includes('indulgent treat')) return `${base} Enjoy mindfully — check the portion and balance the rest of the day.`;
  return `${base} Balanced ${food.category.toLowerCase().replace('_', ' ')} option — adjust the portion to stay on target.`;
}

export async function analyzeFoodText(query: string, userId?: string, servingGrams?: number): Promise<AnalyzedFood> {
  const clean = query.trim();
  if (clean.length < 2) throw ApiError.badRequest('Enter a food name to analyze.');

  const user = userId ? await User.findById(userId).lean() : null;
  const foods = await loadCatalogue(user?.allergies ?? [], undefined);
  if (!foods.length) throw ApiError.serviceUnavailable('Food database is empty. Seed the catalogue first.');

  const ranked = await semanticallyRank(clean, foods);
  let best: { food: CatalogFood; score: number; confidence: number };
  if (ranked && ranked[0]) {
    best = ranked[0];
  } else {
    const lexical = foods
      .map((food) => ({ food, score: lexicalSimilarity(clean, `${food.name} ${food.localName ?? ''}`) }))
      .sort((a, b) => b.score - a.score);
    best = { ...lexical[0], confidence: Math.min(0.75, Math.max(0.25, lexical[0].score)) };
  }

  const food = best.food;
  const serving = defaultServing(food);
  const grams = servingGrams && servingGrams > 0 ? Math.round(servingGrams) : serving.grams;
  const macros = scaled(food, grams);
  const tags = await foodTags(food);

  return {
    name: food.name,
    localName: food.localName || undefined,
    foodId: String(food._id),
    serving: grams === serving.grams ? serving.label : `${grams} g (custom)`,
    servingGrams: grams,
    ...macros,
    category: food.category,
    tags,
    tip: tipFor(food, tags),
    confidence: Math.round(best.confidence * 100) / 100,
    provider: ranked ? 'xenova-embedding' : 'rules',
    alternatives: (ranked ?? []).slice(1, 4).map((r) => ({
      foodId: String(r.food._id),
      name: r.food.name,
      calories: Math.round(r.food.calories * (r.food.defaultServingGrams ?? 100) / 100),
      score: Math.round((r.confidence ?? r.score) * 100) / 100,
    })),
    disclaimer: DISCLAIMER,
  };
}

/** Decode a browser-supplied data URL / raw base64 into bytes. */
function decodeImage(input: string): Uint8Array {
  const base64 = input.includes(',') ? input.slice(input.indexOf(',') + 1) : input;
  if (base64.length > 3_000_000) throw ApiError.badRequest('Image is too large. Use a photo under 2 MB.');
  try {
    return Uint8Array.from(Buffer.from(base64, 'base64'));
  } catch {
    throw ApiError.badRequest('Invalid image data.');
  }
}

export async function analyzeFoodImage(
  base64: string,
  userId?: string,
  caption?: string,
): Promise<AnalyzedFood> {
  const bytes = decodeImage(base64);
  const predictions = await imageClassify(bytes, 8);

  if (!predictions || predictions.length === 0) {
    if (caption?.trim()) {
      const result = await analyzeFoodText(caption.trim(), userId);
      return {
        ...result,
        provider: 'rules',
        visionModel: AI_VISION_MODEL_ID,
        visionUnavailable: true,
        tip: `Vision model is still loading; analyzed your caption instead. ${result.tip}`,
      };
    }
    throw ApiError.serviceUnavailable(
      `Local vision model (${AI_VISION_MODEL_ID}) is not ready yet — try again in a moment or add a caption.`,
    );
  }

  const top = predictions[0];
  // Food101 labels are snake_case dish names; turn them into retrieval queries.
  const labels = predictions.slice(0, 4).map((p) => p.label.replace(/_/g, ' '));
  // A user caption is more specific than a Food101 class label, so put it first.
  const query = [...(caption?.trim() ? [caption.trim()] : []), ...labels].join(' ');

  const user = userId ? await User.findById(userId).lean() : null;
  const foods = await loadCatalogue(user?.allergies ?? [], undefined);
  const ranked = await semanticallyRank(query, foods);
  let best: { food: CatalogFood; score: number };
  if (ranked && ranked[0]) {
    best = ranked[0];
  } else {
    const keyword = labels[0].split(' ')[0];
    const lexical = foods
      .map((food) => ({ food, score: lexicalSimilarity(keyword, `${food.name} ${food.localName ?? ''}`) }))
      .sort((a, b) => b.score - a.score);
    best = lexical[0];
  }

  const food = best.food;
  const serving = defaultServing(food);
  const macros = scaled(food, serving.grams);
  const tags = await foodTags(food);

  return {
    name: food.name,
    localName: food.localName || undefined,
    foodId: String(food._id),
    serving: serving.label,
    servingGrams: serving.grams,
    ...macros,
    category: food.category,
    tags,
    tip: `Photo recognized as "${top.label.replace(/_/g, ' ')}" (${Math.round(top.score * 100)}% confidence). ${tipFor(food, tags)}`,
    confidence: Math.round(top.score * 100) / 100,
    provider: 'xenova-vision',
    detectedLabel: top.label.replace(/_/g, ' '),
    visionModel: AI_VISION_MODEL_ID,
    alternatives: (ranked ?? []).slice(1, 4).map((r) => ({
      foodId: String(r.food._id),
      name: r.food.name,
      calories: Math.round(r.food.calories * (r.food.defaultServingGrams ?? 100) / 100),
      score: Math.round((r.confidence ?? r.score) * 100) / 100,
    })),
    disclaimer: DISCLAIMER,
  };
}

export interface DietPlanMeal {
  meal: string;
  time: string;
  foodId: string;
  foodName: string;
  servingGrams: number;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  note: string;
}

export interface GeneratedDietPlan {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  bmi?: number;
  bmiLabel?: string;
  goal: string;
  summary: string;
  provider: 'xenova-classifier+retrieval' | 'rules';
  meals: DietPlanMeal[];
  disclaimer: string;
}

export interface DietPlanRequest {
  age?: number;
  gender?: 'male' | 'female' | 'other';
  weightKg?: number;
  heightCm?: number;
  activity?: 'low' | 'moderate' | 'high';
  goal?: 'fat_loss' | 'maintain' | 'muscle_gain';
  dietPreference?: string;
  allergies?: string[];
  calorieTarget?: number;
}

function bmiLabel(bmi?: number): string | undefined {
  if (!bmi) return undefined;
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Healthy';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export async function generateAiDietPlan(userId: string, input: DietPlanRequest): Promise<GeneratedDietPlan> {
  const [context, user] = await Promise.all([buildUserContext(userId), User.findById(userId).lean()]);
  const age = input.age ?? context.age ?? 28;
  const gender = input.gender ?? context.gender ?? 'male';
  const weight = input.weightKg ?? context.weightKg ?? 70;
  const height = input.heightCm ?? context.heightCm ?? 170;
  const activity = input.activity ?? (context.activityLevel as DietPlanRequest['activity']) ?? 'moderate';
  const allergies = input.allergies ?? user?.allergies ?? [];
  const dietPreference = input.dietPreference ?? user?.dietPreference ?? undefined;

  // Map the user's catalogue goal types to the diet planner's goal vocabulary.
  const userGoal: DietPlanRequest['goal'] = context.goals.includes('weight_loss')
    ? 'fat_loss'
    : context.goals.includes('muscle_gain') || context.goals.includes('weight_gain')
      ? 'muscle_gain'
      : 'maintain';

  // Let the local zero-shot classifier interpret the goal phrasing.
  let goal = input.goal ?? userGoal;
  const labels = ['fat loss', 'muscle gain', 'maintenance'];
  const intent = await classify(`My fitness goal is ${goal.replace('_', ' ')}`, labels);
  if (intent?.[0] && intent[0].score >= 0.5) {
    goal = intent[0].label === 'fat loss' ? 'fat_loss' : intent[0].label === 'muscle gain' ? 'muscle_gain' : 'maintain';
  }

  const bmr = gender === 'female'
    ? 10 * weight + 6.25 * height - 5 * age - 161
    : 10 * weight + 6.25 * height - 5 * age + 5;
  const factor = activity === 'high' ? 1.725 : activity === 'low' ? 1.375 : 1.55;
  let calories = Math.round(bmr * factor);
  if (goal === 'fat_loss') calories -= 400;
  if (goal === 'muscle_gain') calories += 300;
  if (input.calorieTarget && input.calorieTarget > 800) calories = input.calorieTarget;
  calories = Math.max(1200, Math.min(4200, calories));

  const proteinG = Math.round(weight * (goal === 'muscle_gain' ? 2 : goal === 'fat_loss' ? 1.8 : 1.6));
  const fatG = Math.round((calories * 0.28) / 9);
  const carbsG = Math.max(80, Math.round((calories - proteinG * 4 - fatG * 9) / 4));
  const waterMl = Math.round(weight * 35);
  const bmi = Math.round((weight / ((height / 100) ** 2)) * 10) / 10;

  const foods = await loadCatalogue(allergies, dietPreference);
  const vectors = foods.length
    ? await embed(foods.map((f) => [f.name, f.localName, f.category, (f.dietTags ?? []).join(' ')].filter(Boolean).join(' ')))
    : null;

  const used = new Set<string>();
  const meals: DietPlanMeal[] = [];

  for (const slot of SLOT_QUERIES) {
    let ranked: { food: CatalogFood; score: number }[] = [];
    if (vectors) {
      const q = await embed([slot.query]);
      if (q) {
        const qv = q[0].vector;
        ranked = foods
          .map((food, i) => ({ food, score: cosineSimilarity(qv, vectors[i].vector) }))
          .sort((a, b) => b.score - a.score);
      }
    }
    if (!ranked.length) {
      ranked = foods.map((food) => ({ food, score: lexicalSimilarity(slot.query, food.name) })).sort((a, b) => b.score - a.score);
    }
    const slotCalories = Math.round(calories * slot.share);
    const slotProtein = Math.round(proteinG * slot.share);
    // Prefer foods that are semantically on-topic AND help hit the protein target.
    const pick = ranked
      .filter((r) => !used.has(String(r.food._id)) && r.food.calories > 0)
      .sort((a, b) => {
        const fit = (r: { food: CatalogFood; score: number }) =>
          r.score * 2 + Math.min(r.food.proteinG / 25, 1) * 0.45 - Math.abs(r.food.calories - slotCalories / 2) / 1000;
        return fit(b) - fit(a);
      })[0];
    if (!pick) continue;
    used.add(String(pick.food._id));

    // Scale to roughly half of the slot calories via a practical whole-gram serving.
    const targetGrams = Math.max(40, Math.min(450, Math.round(((slotCalories * 0.65) / pick.food.calories) * 100 / 10) * 10));
    const m = scaled(pick.food, targetGrams);
    meals.push({
      meal: slot.meal,
      time: slot.time,
      foodId: String(pick.food._id),
      foodName: pick.food.name,
      servingGrams: targetGrams,
      servingLabel: `${targetGrams} g`,
      ...m,
      note: slot.note,
    });
  }

  const goalText = goal === 'fat_loss' ? 'fat loss' : goal === 'muscle_gain' ? 'muscle gain' : 'maintenance';
  let summary = `Xenova-built ${goalText} plan: ~${calories} kcal/day with ${proteinG}g protein, ${carbsG}g carbs and ${fatG}g fat. ${bmi ? `BMI ${bmi} (${bmiLabel(bmi)}). ` : ''}Aim for ${waterMl} ml water daily. Meals were retrieved from your live food catalogue by semantic similarity.`;

  if (process.env.AI_GENERATION_ENABLED === 'true') {
    const note = await generateText(
      `In 2 short sentences, give friendly nutrition coaching for a ${goalText} plan of ${calories} kcal and ${proteinG}g protein. No medical advice.`,
      90,
    );
    if (note) summary += ` Coach: ${note}`;
  }

  logger.info('AI diet plan generated', { userId, goal, calories, meals: meals.length });

  return {
    calories,
    proteinG,
    carbsG,
    fatG,
    waterMl,
    bmi,
    bmiLabel: bmiLabel(bmi),
    goal,
    summary,
    provider: intent ? 'xenova-classifier+retrieval' : 'rules',
    meals,
    disclaimer: DISCLAIMER,
  };
}
