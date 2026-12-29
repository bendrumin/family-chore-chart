import { BLOG_POSTS } from '@/lib/constants/blog-posts'
import { COMPARISON_PAGES } from '@/lib/constants/comparison'

export type SitemapChangeFrequency = 'weekly' | 'monthly' | 'yearly'

export interface SitemapEntry {
  path: string
  lastModified: string
  changeFrequency: SitemapChangeFrequency
  priority: string
}

function latestBlogDate(): string {
  return BLOG_POSTS[0]?.isoDate ?? new Date().toISOString().slice(0, 10)
}

/** All public indexable URLs — blog posts are included automatically from BLOG_POSTS */
export function getSitemapEntries(): SitemapEntry[] {
  const fresh = latestBlogDate()

  const staticRoutes: SitemapEntry[] = [
    { path: '', lastModified: fresh, changeFrequency: 'weekly', priority: '1.0' },
    { path: '/signup', lastModified: fresh, changeFrequency: 'monthly', priority: '0.9' },
    { path: '/how-to', lastModified: fresh, changeFrequency: 'weekly', priority: '0.8' },
    { path: '/themes', lastModified: '2026-12-29', changeFrequency: 'monthly', priority: '0.7' },
    { path: '/faq', lastModified: fresh, changeFrequency: 'monthly', priority: '0.7' },
    { path: '/blog', lastModified: fresh, changeFrequency: 'weekly', priority: '0.8' },
    { path: '/support', lastModified: fresh, changeFrequency: 'monthly', priority: '0.5' },
    { path: '/compare', lastModified: fresh, changeFrequency: 'monthly', priority: '0.8' },
    // Its own date, not `fresh`: that tracks the newest blog post, which would
    // have dated this page a week before it existed and told crawlers there was
    // nothing new to fetch.
    { path: '/printable-chore-chart', lastModified: '2026-10-29', changeFrequency: 'monthly', priority: '0.8' },
    { path: '/android-beta', lastModified: '2026-09-22', changeFrequency: 'weekly', priority: '0.7' },
    { path: '/partners', lastModified: '2026-05-16', changeFrequency: 'monthly', priority: '0.6' },
    { path: '/privacy', lastModified: '2026-03-28', changeFrequency: 'yearly', priority: '0.3' },
    { path: '/terms', lastModified: '2026-10-27', changeFrequency: 'yearly', priority: '0.3' },
  ]

  const blogRoutes: SitemapEntry[] = BLOG_POSTS.map((post) => ({
    path: `/blog/${post.slug}`,
    lastModified: post.updatedIsoDate ?? post.isoDate,
    changeFrequency: 'monthly' as const,
    priority: '0.7',
  }))

  // Comparison spokes (the /compare hub is already in staticRoutes)
  const comparisonRoutes: SitemapEntry[] = COMPARISON_PAGES.filter((p) => p.slug !== '').map(
    (page) => ({
      path: page.path,
      lastModified: page.isoDate,
      changeFrequency: 'monthly' as const,
      priority: '0.7',
    })
  )

  return [...staticRoutes, ...blogRoutes, ...comparisonRoutes]
}
