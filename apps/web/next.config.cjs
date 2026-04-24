import path from 'path'

const nextConfig = {
  experimental: {
    externalDir: true,
  },
  webpack: (config) => {
    config.resolve.alias['@'] = path.resolve('./')
    return config
  },
}

export default nextConfig