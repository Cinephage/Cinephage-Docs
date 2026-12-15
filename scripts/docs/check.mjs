/**
 * Pure helpers behind scripts/check-docs.mjs.
 */

/** Environment variable names a TypeScript/Svelte source tree reads. */
export function extractSourceEnvVars(text) {
	const out = new Set();
	for (const m of text.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) out.add(m[1]);
	for (const m of text.matchAll(/(?<![A-Za-z0-9_])env\.([A-Z][A-Z0-9_]{2,})/g)) out.add(m[1]);
	for (const m of text.matchAll(/parse[A-Za-z]*Env\(\s*['"]([A-Z][A-Z0-9_]*)['"]/g)) out.add(m[1]);
	for (const m of text.matchAll(/\$env\/(?:static\/)?([A-Z][A-Z0-9_]*)/g)) out.add(m[1]);
	for (const m of text.matchAll(/import\.meta\.env\.([A-Z][A-Z0-9_]*)/g)) out.add(m[1]);
	return out;
}

/** Codespanned ALL_CAPS names on the environment-variables page. */
export function extractDocumentedEnvVars(markdown) {
	return new Set([...markdown.matchAll(/`([A-Z][A-Z0-9_]{2,})`/g)].map((m) => m[1]));
}

/** `/path` targets of markdown links, ignoring fenced code and images. */
export function extractInternalLinks(markdown) {
	const body = markdown.replace(/```.*?```/gs, '');
	const out = [];
	for (const m of body.matchAll(/(?<!!)\[[^\]]*\]\((\/[^)\s#]*)(#[^)]*)?\)/g)) {
		out.push(m[1]);
	}
	return out;
}

/** `/img/...` targets of markdown images. */
export function extractImageTargets(markdown) {
	const body = markdown.replace(/```.*?```/gs, '');
	const out = [];
	for (const m of body.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)\)/g)) out.push(m[1]);
	return out;
}

/**
 * Doc ids (path under docs/ without extension) that sidebars.ts never names.
 * Generated API pages are excluded by the caller.
 */
export function orphanDocIds(docIds, sidebarsSource) {
	return docIds.filter((id) => !sidebarsSource.includes(`'${id}'`) && !sidebarsSource.includes(`"${id}"`));
}

const STATIC_ASSET = /\.(png|jpe?g|webp|gif|svg|ico|json|txt|ya?ml|ics|m3u|xml|pdf|zip)$/i;

export function isStaticAssetLink(target) {
	return STATIC_ASSET.test(target) || target.startsWith('/img/');
}
