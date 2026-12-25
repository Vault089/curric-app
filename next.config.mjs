import createMDX from 'fumadocs-mdx/config';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // CV and photo uploads go through server actions, which default to 1 MB.
  experimental: { serverActions: { bodySizeLimit: '4.5mb' } },
  // The docs section is still the starter template's.
  async redirects() {
    return [{ source: '/docs/:path*', destination: '/', permanent: false }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        port: ''
      },
      {
        protocol: 'http', 
        hostname: '127.0.0.1', 
        port: '64321'
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: ''
      }
    ]
  }
};

export default withMDX(config);
