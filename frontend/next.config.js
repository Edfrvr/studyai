/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['react-markdown', 'remark-math', 'rehype-katex'],
  images: {
    unoptimized: true,
  },
}
module.exports = nextConfig
