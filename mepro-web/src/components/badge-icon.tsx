'use client';

/** Shared SVG artwork for achievement icon slugs stored in the catalogue. */

import type { ComponentType, SVGProps } from 'react';

import {
  BookIcon,
  ClipboardIcon,
  CrownIcon,
  DropIcon,
  DumbbellIcon,
  FireIcon,
  FlowerIcon,
  MedalIcon,
  PlayIcon,
  ScaleIcon,
  SunriseIcon,
  TargetIcon,
  TrophyIcon,
  UserCheckIcon,
} from '@/components/icons';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const BADGE_ICONS: Record<string, IconComponent> = {
  book: BookIcon,
  clipboard: ClipboardIcon,
  crown: CrownIcon,
  droplet: DropIcon,
  dumbbell: DumbbellIcon,
  flame: FireIcon,
  flower: FlowerIcon,
  play: PlayIcon,
  scale: ScaleIcon,
  sunrise: SunriseIcon,
  target: TargetIcon,
  trophy: TrophyIcon,
  'user-check': UserCheckIcon,
};

export function BadgeIcon({
  icon,
  className = 'h-5 w-5',
}: {
  icon?: string | null;
  className?: string;
}) {
  const Icon = BADGE_ICONS[(icon ?? '').toLowerCase()] ?? MedalIcon;
  return <Icon className={className} />;
}
