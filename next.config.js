/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  // Static apps copied into public/<name>/ (e.g. the worship archive, from
  // ~/dev/bulletins/scripts/deploy_site.sh) are served at /<name>
  async rewrites() {
    return [{ source: '/worship', destination: '/worship/index.html' }];
  },
};

module.exports = nextConfig;
