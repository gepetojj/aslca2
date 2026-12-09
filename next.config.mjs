import { withPayload } from "@payloadcms/next/withPayload";

/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	poweredByHeader: false,
	images: {
		// Imagens otimizadas ficam em cache por 31 dias (padrão era 60s, o que acordava o banco).
		minimumCacheTTL: 2678400,
	},
	async headers() {
		// Arquivos de upload são servidos pelo Payload, que consulta o banco a cada requisição.
		// Com cache na CDN da Vercel, o banco só é consultado na primeira vez.
		const cache = [
			{
				key: "Cache-Control",
				value: "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400",
			},
		];
		return ["media", "news", "blog-posts"].map(collection => ({
			source: `/api/${collection}/file/:path*`,
			headers: cache,
		}));
	},
	experimental: {
		optimizePackageImports: ["@mantine/core", "@mantine/hooks"],
	},
	webpack: config => {
		config.resolve.alias.canvas = false;
		return config;
	},
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
