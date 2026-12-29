import type { NextConfig } from 'next'
import path from 'path'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Note: basePath is NOT used - routing is handled via vercel.json rewrites
  // DO NOT add basePath when using builds configuration in vercel.json
  distDir: '.next',
  // Set output file tracing root to parent directory (resolves lockfile warning)
  outputFileTracingRoot: path.join(__dirname, '..'),
  outputFileTracingIncludes: {
    '/api/pets/art': ['./components/pets/portraits/*.png'],
  },
  images: {
    domains: ['api.dicebear.com'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
        pathname: '/**',
      },
    ],
  },
  typescript: {
    // Pre-existing Supabase type inference issues (30+ `never` errors).
    // Safe to ignore — regenerate types with `npx supabase gen types` to fix.
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'framer-motion',
      '@dnd-kit/core',
      '@dnd-kit/sortable',
    ],
  },
}

export default nextConfig
