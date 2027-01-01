/** @type {import('next').NextConfig} */
const nextConfig = {
  redirects: async () => [{ source: "/FileUploadPage", destination: "/", permanent: true }],
  images: {
    unoptimized: true,
  },
}

export default nextConfig
