import { revalidatePath, revalidateTag } from "next/cache";

/** Tag compartilhada por todas as consultas do site em cache. */
export const CMS_CACHE_TAG = "cms";

/** Cache de dados do site: 24h como rede de segurança; invalidação real é on-demand. */
export const CMS_CACHE_SECONDS = 86400;

/**
 * Invalida todo o cache do site após qualquer alteração no painel.
 * Assim o banco só é consultado quando o conteúdo muda, não a cada visita.
 */
export function revalidateSite() {
	try {
		revalidateTag(CMS_CACHE_TAG);
		revalidatePath("/", "layout");
	} catch {
		// Fora de um contexto do Next (ex.: scripts) não há cache para invalidar.
	}
}
