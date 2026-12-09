import path from "path";
import { type CollectionConfig, type GlobalConfig, buildConfig } from "payload";
import sharp from "sharp";
import { fileURLToPath } from "url";

import { vercelPostgresAdapter } from "@payloadcms/db-vercel-postgres";
import { payloadCloudPlugin } from "@payloadcms/payload-cloud";
import { searchPlugin } from "@payloadcms/plugin-search";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { s3Storage } from "@payloadcms/storage-s3";
import { pt } from "@payloadcms/translations/languages/pt";

import { Academics } from "./collections/academics";
import { BlogPosts } from "./collections/blog-posts";
import { Commendations } from "./collections/commendations";
import { Events } from "./collections/events";
import { Media } from "./collections/media";
import { News } from "./collections/news";
import { Patrons } from "./collections/patrons";
import { Users } from "./collections/users";
import { Citation } from "./globals/citation";
import { Gallery } from "./globals/gallery";
import { revalidateSite } from "./lib/revalidate";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

// Toda alteração/remoção no painel invalida o cache do site (on-demand),
// permitindo cache longo e mantendo o banco (Neon) suspenso na maior parte do tempo.
const withCollectionRevalidate = (config: CollectionConfig): CollectionConfig => ({
	...config,
	hooks: {
		...config.hooks,
		afterChange: [...(config.hooks?.afterChange ?? []), () => revalidateSite()],
		afterDelete: [...(config.hooks?.afterDelete ?? []), () => revalidateSite()],
	},
});

const withGlobalRevalidate = (config: GlobalConfig): GlobalConfig => ({
	...config,
	hooks: {
		...config.hooks,
		afterChange: [...(config.hooks?.afterChange ?? []), () => revalidateSite()],
	},
});

export default buildConfig({
	admin: {
		dateFormat: "dd/MM/yyyy 'às' HH:mm",
		importMap: {
			baseDir: path.resolve(dirname),
		},
		meta: {
			title: "Administração - ASLCA",
		},
		timezones: {
			defaultTimezone: "America/Sao_Paulo",
		},
		user: Users.slug,
	},
	collections: [
		Users,
		...[Media, Patrons, Academics, News, BlogPosts, Events, Commendations].map(withCollectionRevalidate),
	],
	globals: [Citation, Gallery].map(withGlobalRevalidate),
	db: vercelPostgresAdapter({
		pool: {
			connectionString: process.env.POSTGRES_URL || "",
			// Fecha conexões ociosas rápido: conexão aberta impede o Neon de suspender (scale-to-zero).
			max: 3,
			idleTimeoutMillis: 5_000,
			allowExitOnIdle: true,
		},
	}),
	editor: lexicalEditor(),
	i18n: {
		supportedLanguages: { pt },
	},
	plugins: [
		payloadCloudPlugin(),
		s3Storage({
			collections: {
				"media": true,
				"blog-posts": true,
				"news": true,
			},
			bucket: process.env.S3_BUCKET || "",
			config: {
				credentials: {
					accessKeyId: process.env.S3_ACCESS_KEY || "",
					secretAccessKey: process.env.S3_SECRET_KEY || "",
				},
				region: process.env.S3_REGION || "",
			},
			enabled: process.env.NODE_ENV === "production",
		}),
		searchPlugin({
			collections: ["blog-posts", "news", "academics", "patrons", "commendations", "events"],
			defaultPriorities: {
				"blog-posts": 20,
				"news": 20,
				"academics": 10,
				"patrons": 10,
				"commendations": 10,
				"events": 10,
			},
		}),
	],
	secret: process.env.PAYLOAD_SECRET || "",
	sharp,
	typescript: {
		outputFile: path.resolve(dirname, "payload-types.ts"),
	},
	upload: {
		limits: {
			fileSize: 10 * 1024 * 1024, // 10MB
		},
		preserveExtension: true,
		safeFileNames: true,
	},
});
