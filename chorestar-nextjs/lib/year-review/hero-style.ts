import type { CSSProperties } from 'react'

/**
 * The family's theme on the Year in Review surfaces (the page's hero and the
 * dashboard card): the same gradient as the dashboard hero
 * (components/dashboard/dashboard-hero.tsx), from the theme's AA-checked
 * hero fills. Brand indigo to purple when no theme is set.
 */
export const YEAR_REVIEW_HERO: CSSProperties = {
  background:
    'linear-gradient(135deg, var(--hero-fill, var(--primary-fill)) 0%, var(--hero-secondary-fill, var(--hero-fill, var(--primary-fill))) 100%)',
  color: 'var(--hero-foreground, var(--primary-foreground))',
}

/** Ink for a white button on the hero: the theme's own fill. */
export const YEAR_REVIEW_HERO_INK: CSSProperties = { color: 'var(--hero-fill, var(--primary-fill))' }
