'use client';

/**
 * One-page AI nutrition studio.
 *
 * Everything runs on the backend's local Xenova models (embeddings, zero-shot
 * classifier and Food101 vision) against the live food database:
 *   1. Food analyzer — text or photo -> calories & full macros, log in one tap.
 *   2. Auto diet planner — profile -> AI-built meal plan with one-tap logging.
 *   3. Live monitoring — today vs AI targets, plus quick water / weight logs.
 */

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';

import { ApiError } from '@/lib/api';
import { aiApi, hydrationApi, nutritionApi, userApi } from '@/lib/endpoints';
import { formatEnumLabel, formatGrams, MEAL_ORDER } from '@/lib/format';
import { useApiQuery } from '@/hooks/use-api-query';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/providers/toast-provider';
import { useAuth } from '@/providers/auth-provider';
import type { AiStatus, AnalyzedFood, GeneratedDietPlan, HydrationToday, NutritionToday } from '@/lib/types';
import { Button, Card, Field, Pill, ProgressBar, SegmentedTabs, Select } from '@/components/ui';
import { InlineNotice } from '@/components/states';
import { FadeIn, PageBody } from '@/components/motion';
import { CameraIcon, DropIcon, ScaleIcon, SparkIcon } from '@/components/icons';

const PLAN_KEY = 'mepro.ai-diet-plan.v1';

/** Models load once on the server at startup; clients only wait for that load. */
let warmupPromise: Promise<boolean> | null = null;
function warmupOnce(): Promise<boolean> {
  if (!warmupPromise) {
    warmupPromise = aiApi.warmup().then((r) => r.ready).catch(() => false);
    void warmupPromise.then((ok) => {
      if (!ok) warmupPromise = null; // retry only if startup loading failed
    });
  }
  return warmupPromise;
}

function loadPlan(): GeneratedDietPlan | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PLAN_KEY);
    return raw ? (JSON.parse(raw) as GeneratedDietPlan) : null;
  } catch {
    return null;
  }
}

/** Downscale to a compact JPEG so the upload stays fast and under the API cap. */
async function resizeImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 512;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not read this image.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.72);
}

export default function SmartStudioPage() {
  usePageTitle('AI Studio');
  const { user } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const statusQuery = useApiQuery<AiStatus>(() => aiApi.status(), []);
  const [modelsReady, setModelsReady] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    void warmupOnce().then((ok) => {
      if (!alive) return;
      setModelsReady(ok);
      if (ok) void statusQuery.refetch();
    });
    return () => { alive = false; };
    // Warmup is deliberately fired once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const nutritionQuery = useApiQuery<NutritionToday>(() => nutritionApi.today(), [], { refetchOnFocus: true });
  const hydrationQuery = useApiQuery<HydrationToday>(() => hydrationApi.today(), [], { refetchOnFocus: true });

  /* ------------------------------- food analyzer ------------------------------ */
  const [mode, setMode] = useState<'text' | 'photo'>('text');
  const [query, setQuery] = useState('');
  const [grams, setGrams] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [food, setFood] = useState<AnalyzedFood | null>(null);
  const [foodError, setFoodError] = useState<string | null>(null);
  const [mealType, setMealType] = useState('breakfast');
  const [loggingFood, setLoggingFood] = useState(false);

  async function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFoodError(null);
    try {
      setImage(await resizeImage(file));
    } catch {
      setFoodError('Could not read that image. Try a JPG or PNG photo.');
    }
  }

  async function analyze() {
    if (analyzing) return;
    if (mode === 'text' && query.trim().length < 2) {
      setFoodError('Type a food name first.');
      return;
    }
    if (mode === 'photo' && !image) {
      setFoodError('Choose a food photo first.');
      return;
    }
    setAnalyzing(true);
    setFoodError(null);
    try {
      const result = await aiApi.analyzeFood(
        mode === 'photo'
          ? { image: image!, caption: caption.trim() || undefined }
          : { query: query.trim(), servingGrams: grams ? Number(grams) : undefined },
      );
      setFood(result);
    } catch (cause) {
      setFoodError(cause instanceof ApiError ? cause.message : 'Could not analyze that food.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function logAnalyzedFood() {
    if (!food || loggingFood) return;
    setLoggingFood(true);
    try {
      if (food.foodId) {
        await nutritionApi.logFood({ foodId: food.foodId, mealType, grams: food.servingGrams });
      } else {
        await nutritionApi.logCustomFood({
          foodName: food.name,
          mealType,
          quantity: 1,
          unit: food.serving,
          calories: food.calories,
          proteinG: food.proteinG,
          carbsG: food.carbsG,
          fatG: food.fatG,
        });
      }
      toast.success('Logged', `${food.name} added to ${formatEnumLabel(mealType).toLowerCase()}.`);
      nutritionQuery.refetch();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'Could not log food.');
    } finally {
      setLoggingFood(false);
    }
  }

  /* ------------------------------ auto diet plan ------------------------------ */
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<string | null>(null);
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [activity, setActivity] = useState<'low' | 'moderate' | 'high'>('moderate');
  const [goal, setGoal] = useState<'fat_loss' | 'maintain' | 'muscle_gain'>('maintain');
  const [plan, setPlan] = useState<GeneratedDietPlan | null>(() => loadPlan());
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [loggingMeal, setLoggingMeal] = useState<string | null>(null);

  const ageValue = age || (user?.age ? String(user.age) : '');
  const genderValue = gender ?? user?.gender ?? 'male';
  const weightValue = weightKg || (user?.weightKg ? String(user.weightKg) : '');
  const heightValue = heightCm || (user?.heightCm ? String(user.heightCm) : '');

  async function buildPlan() {
    if (planning) return;
    setPlanning(true);
    setPlanError(null);
    try {
      const next = await aiApi.generateDietPlan({
        age: ageValue ? Number(ageValue) : undefined,
        gender: genderValue as 'male' | 'female' | 'other',
        weightKg: weightValue ? Number(weightValue) : undefined,
        heightCm: heightValue ? Number(heightValue) : undefined,
        activity,
        goal,
        calorieTarget: user?.dailyCalorieTarget ?? undefined,
      });
      setPlan(next);
      window.localStorage.setItem(PLAN_KEY, JSON.stringify(next));
      // Automate: sync targets to the profile so every screen monitors the same plan.
      await userApi
        .update({
          dailyCalorieTarget: next.calories,
          dailyWaterTargetMl: next.waterMl,
          ...(weightValue ? { weightKg: Number(weightValue) } : {}),
          ...(heightValue ? { heightCm: Number(heightValue) } : {}),
          ...(ageValue ? { age: Number(ageValue) } : {}),
        })
        .catch(() => null);
      toast.success('AI plan ready', 'Daily targets synced automatically.');
    } catch (cause) {
      setPlanError(cause instanceof ApiError ? cause.message : 'Could not build your plan.');
    } finally {
      setPlanning(false);
    }
  }

  async function logMeal(foodId: string, meal: string, grams: number, label: string) {
    setLoggingMeal(meal);
    try {
      await nutritionApi.logFood({ foodId, mealType: meal.toLowerCase(), grams });
      toast.success('Meal logged', `${label} added to ${formatEnumLabel(meal.toLowerCase()).toLowerCase()}.`);
      nutritionQuery.refetch();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'Could not log meal.');
    } finally {
      setLoggingMeal(null);
    }
  }

  /* -------------------------------- quick logs -------------------------------- */
  async function quickWater() {
    try {
      await hydrationApi.add(250, 'quick_add');
      toast.success('Water logged', '250 ml added.');
      hydrationQuery.refetch();
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'Could not log water.');
    }
  }

  async function quickWeight() {
    if (!weightValue) return;
    try {
      await userApi.logWeight(Number(weightValue));
      toast.success('Weight logged', `${weightValue} kg saved.`);
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : 'Could not log weight.');
    }
  }

  const nutrition = nutritionQuery.data;
  const waterTotal = hydrationQuery.data?.totalMl ?? 0;
  const monitoring = useMemo(() => {
    if (!plan || !nutrition) return null;
    return {
      calories: (nutrition.consumed / plan.calories) * 100,
      protein: (nutrition.proteinG / plan.proteinG) * 100,
      carbs: (nutrition.carbsG / plan.carbsG) * 100,
      fat: (nutrition.fatG / plan.fatG) * 100,
      water: (waterTotal / plan.waterMl) * 100,
    };
  }, [plan, nutrition, waterTotal]);

  const modelLabel = modelsReady === null
    ? 'Loading local AI…'
    : modelsReady
      ? statusQuery.data?.visionModel ? 'Xenova · loaded once' : 'Xenova local models'
      : 'Rules fallback';

  return (
    <PageBody className="space-y-3.5">
      <FadeIn className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-[0.16em] text-brand-strong uppercase">Local AI · no external key</p>
          <h1 className="mt-0.5 text-[22px] font-bold tracking-tight text-ink">AI Nutrition Studio</h1>
          <p className="text-[12px] text-sub">Analyze food by name or photo, build your diet plan, and log — all on one page.</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone="brand" className="text-[10.5px]">
            <SparkIcon className="h-3 w-3" />
            {modelLabel}
          </Pill>
          <Button variant="secondary" size="sm" onClick={() => void quickWater()}>
            <DropIcon className="h-3.5 w-3.5" />
            +250 ml
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void quickWeight()} disabled={!weightValue}>
            <ScaleIcon className="h-3.5 w-3.5" />
            Weight
          </Button>
        </div>
      </FadeIn>

      {modelsReady === null ? (
        <InlineNotice tone="info" message="Local AI models are loading once at startup and then reused for every request. The first analysis may take a moment." />
      ) : null}
      {statusQuery.error ? (
        <InlineNotice tone="warning" message="AI status could not be checked; analysis will still run against the backend." />
      ) : null}

      {/* ---------------------------------------------------------- 1. analyzer */}
      <FadeIn delay={0.03}>
        <Card className="p-4">
          <SectionHead
            index="01"
            title="Food analyzer"
            subtitle="Type a food name or upload a photo — Xenova returns calories and full macros."
            badge={food?.provider === 'xenova-vision' ? 'Vision AI' : 'Embedding AI'}
          />

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <SegmentedTabs
              value={mode}
              onChange={(next) => { setMode(next); setFoodError(null); }}
              options={[{ value: 'text', label: 'By name' }, { value: 'photo', label: 'By photo' }]}
            />
            <span className="text-[11px] text-mute">Tap Analyze, then log directly below.</span>
          </div>

          {mode === 'text' ? (
            <div className="flex flex-wrap items-end gap-2">
              <Field
                label="Food name"
                placeholder="e.g. chicken biryani, oats, paneer..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void analyze(); } }}
                className="min-w-[200px] flex-1"
              />
              <Field
                label="Grams (optional)"
                type="number"
                min="1"
                placeholder="auto"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                className="w-28"
              />
              <Button size="sm" onClick={() => void analyze()} loading={analyzing}>
                <SparkIcon className="h-3.5 w-3.5" />
                Analyze
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => void onPickFile(e)} className="hidden" />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-20 w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-brand/50 bg-brand-soft/40 text-[11px] font-semibold text-brand-strong transition hover:bg-brand-soft"
                >
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt="Selected food" className="h-full w-full rounded-xl object-cover" />
                  ) : (
                    <>
                      <CameraIcon className="h-5 w-5" />
                      Choose photo
                    </>
                  )}
                </button>
                <Field
                  label="Caption (optional, helps accuracy)"
                  placeholder="e.g. chicken curry with rice"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="min-w-[180px] flex-1"
                />
                <Button size="sm" onClick={() => void analyze()} loading={analyzing} disabled={!image}>
                  <SparkIcon className="h-3.5 w-3.5" />
                  Analyze photo
                </Button>
              </div>
              {image ? (
                <button type="button" onClick={() => setImage(null)} className="text-[11px] font-medium text-mute underline">
                  Remove photo
                </button>
              ) : null}
            </div>
          )}

          {foodError ? <InlineNotice tone="error" message={foodError} className="mt-3" /> : null}

          {food && (
            <div className="mt-3 rounded-xl border border-brand/25 bg-[linear-gradient(135deg,var(--c-brand-soft),var(--c-surface)_70%)] p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold tracking-[0.12em] text-brand-strong uppercase">{food.category}</span>
                    <Pill tone="neutral" className="text-[10px]">{Math.round(food.confidence * 100)}% match</Pill>
                    {food.detectedLabel ? <Pill tone="brand" className="text-[10px]">{food.detectedLabel}</Pill> : null}
                  </div>
                  <h3 className="mt-1 text-[16px] font-bold text-ink">{food.name}</h3>
                  <p className="text-[11.5px] text-sub">{food.serving}{food.localName ? ` · ${food.localName}` : ''}</p>
                </div>
                <div className="rounded-lg bg-surface/85 px-3 py-1.5 text-right ring-1 ring-line">
                  <p className="text-[20px] font-bold leading-none text-brand-strong">{Math.round(food.calories)}</p>
                  <p className="text-[10px] text-mute">kcal</p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-1.5">
                <MiniMacro label="Protein" value={formatGrams(food.proteinG)} />
                <MiniMacro label="Carbs" value={formatGrams(food.carbsG)} />
                <MiniMacro label="Fat" value={formatGrams(food.fatG)} />
                <MiniMacro label="Fiber" value={formatGrams(food.fiberG)} />
              </div>
              <p className="mt-2.5 text-[11.5px] leading-relaxed text-sub"><span className="font-semibold text-ink">AI tip:</span> {food.tip}</p>

              <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-line/70 pt-3">
                <Select
                  label="Log to meal"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="w-36"
                >
                  {MEAL_ORDER.map((m) => <option key={m} value={m}>{formatEnumLabel(m)}</option>)}
                </Select>
                <Button size="sm" onClick={() => void logAnalyzedFood()} loading={loggingFood}>
                  Log this food
                </Button>
                {food.alternatives.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] text-mute">Also matched:</span>
                    {food.alternatives.slice(0, 3).map((alt) => (
                      <button
                        key={alt.foodId}
                        type="button"
                        onClick={() => { setQuery(alt.name); setMode('text'); void aiApi.analyzeFood({ query: alt.name }).then(setFood).catch(() => null); }}
                        className="chip !px-2 !py-0.5 !text-[10.5px]"
                      >
                        {alt.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="mt-2 text-[10px] text-mute">{food.disclaimer}</p>
            </div>
          )}
        </Card>
      </FadeIn>

      {/* -------------------------------------------------------- 2. diet plan */}
      <FadeIn delay={0.06}>
        <Card className="p-4">
          <SectionHead
            index="02"
            title="Auto AI diet planner"
            subtitle="Your details + Xenova models generate a plan from the live food catalogue."
            badge={plan?.provider === 'xenova-classifier+retrieval' ? 'Xenova plan' : 'AI plan'}
          />

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <Field label="Age" type="number" min="10" max="100" value={ageValue} onChange={(e) => setAge(e.target.value)} />
            <Select label="Gender" value={genderValue} onChange={(e) => setGender(e.target.value)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
            <Field label="Weight (kg)" type="number" min="20" max="300" step="0.1" value={weightValue} onChange={(e) => setWeightKg(e.target.value)} />
            <Field label="Height (cm)" type="number" min="100" max="250" step="0.1" value={heightValue} onChange={(e) => setHeightCm(e.target.value)} />
            <Select label="Activity" value={activity} onChange={(e) => setActivity(e.target.value as typeof activity)}>
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
            </Select>
            <Select label="Goal" value={goal} onChange={(e) => setGoal(e.target.value as typeof goal)}>
              <option value="fat_loss">Fat loss</option>
              <option value="maintain">Maintain</option>
              <option value="muscle_gain">Muscle gain</option>
            </Select>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void buildPlan()} loading={planning}>
              <SparkIcon className="h-3.5 w-3.5" />
              Generate AI diet plan
            </Button>
            {plan?.bmi ? (
              <span className="text-[11.5px] text-sub">
                BMI <strong className="text-ink">{plan.bmi}</strong> ({plan.bmiLabel})
              </span>
            ) : null}
          </div>
          {planError ? <InlineNotice tone="error" message={planError} className="mt-3" /> : null}

          {plan && (
            <div className="mt-3 space-y-3">
              <div className="rounded-xl bg-alt/60 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-bold text-ink">Your AI targets</p>
                  <Pill tone="brand" className="text-[10.5px]">{plan.calories} kcal / day</Pill>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-sub">{plan.summary}</p>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  <MiniMacro label="Protein" value={`${plan.proteinG} g`} />
                  <MiniMacro label="Carbs" value={`${plan.carbsG} g`} />
                  <MiniMacro label="Fat" value={`${plan.fatG} g`} />
                  <MiniMacro label="Water" value={`${plan.waterMl} ml`} />
                </div>
              </div>

              <div className="space-y-1.5">
                {plan.meals.map((m) => (
                  <div key={m.meal} className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-[12.5px] font-bold text-ink">{m.meal}</span>
                        <span className="text-[10.5px] text-mute">{m.time}</span>
                        <span className="text-[11.5px] font-semibold text-sub">{m.calories} kcal</span>
                      </div>
                      <p className="truncate text-[12px] text-sub">
                        {m.foodName} · {m.servingLabel} · P {m.proteinG}g · C {m.carbsG}g · F {m.fatG}g
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={loggingMeal === m.meal}
                      onClick={() => void logMeal(m.foodId, m.meal, m.servingGrams, m.foodName)}
                    >
                      Log
                    </Button>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-mute">{plan.disclaimer}</p>
            </div>
          )}
        </Card>
      </FadeIn>

      {/* ------------------------------------------------------- 3. monitoring */}
      <FadeIn delay={0.09}>
        <Card className="p-4">
          <SectionHead
            index="03"
            title="Live monitoring"
            subtitle="Today's logged intake compared against your AI plan."
            badge="Today"
          />
          {monitoring && plan ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <MonitorBar label="Calories" value={`${Math.round(nutrition?.consumed ?? 0)} / ${plan.calories} kcal`} percent={monitoring.calories} tone="brand" />
              <MonitorBar label="Protein" value={`${Math.round(nutrition?.proteinG ?? 0)} / ${plan.proteinG} g`} percent={monitoring.protein} tone="success" />
              <MonitorBar label="Carbs" value={`${Math.round(nutrition?.carbsG ?? 0)} / ${plan.carbsG} g`} percent={monitoring.carbs} tone="warning" />
              <MonitorBar label="Fat" value={`${Math.round(nutrition?.fatG ?? 0)} / ${plan.fatG} g`} percent={monitoring.fat} tone="danger" />
              <MonitorBar label="Water" value={`${waterTotal} / ${plan.waterMl} ml`} percent={monitoring.water} tone="info" />
            </div>
          ) : (
            <p className="text-[12px] text-mute">Generate your AI diet plan above to start live monitoring.</p>
          )}
        </Card>
      </FadeIn>
    </PageBody>
  );
}

function SectionHead({ index, title, subtitle, badge }: { index: string; title: string; subtitle: string; badge?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b border-line pb-2.5">
      <div className="flex items-center gap-2.5">
        <span className="grid h-6 w-6 place-items-center rounded-lg bg-brand-soft text-[10.5px] font-bold text-brand-strong">
          {index}
        </span>
        <div>
          <h2 className="text-[14px] font-bold tracking-tight text-ink">{title}</h2>
          <p className="text-[11px] text-mute">{subtitle}</p>
        </div>
      </div>
      {badge ? <Pill tone="neutral" className="text-[10px]">{badge}</Pill> : null}
    </div>
  );
}

function MiniMacro({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-alt/70 px-2.5 py-1.5">
      <p className="text-[9.5px] font-semibold tracking-wide text-mute uppercase">{label}</p>
      <p className="mt-0.5 text-[12.5px] font-bold text-ink">{value}</p>
    </div>
  );
}

function MonitorBar({ label, value, percent, tone }: { label: string; value: string; percent: number; tone: 'brand' | 'success' | 'warning' | 'danger' | 'info' }) {
  return (
    <div className="rounded-lg border border-line p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-sub">{label}</span>
        <span className="text-[10.5px] font-bold text-ink">{Math.round(percent)}%</span>
      </div>
      <ProgressBar percent={percent} tone={tone} height="h-1.5" className="mt-2" />
      <p className="mt-1.5 text-[10.5px] text-mute">{value}</p>
    </div>
  );
}
