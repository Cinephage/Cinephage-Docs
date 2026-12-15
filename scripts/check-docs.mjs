#!/usr/bin/env node
/**
 * Mechanical drift gate for the docs site.
 *
 *   node scripts/check-docs.mjs
 *
 * Checks what a build does not catch: orphan pages missing from sidebars.ts,
 * dead markdown links (onBrokenMarkdownLinks is only 'warn'), missing images,
 * invalid frontmatter YAML, and env vars the app reads but the reference page
 * omits (needs the repos/cinephage-dev submodule). Exits 1 on any error.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { tagSlug } from './api-reference/render.mjs';
import {
	extractDocumentedEnvVars,
	extractImageTargets,
	extractInternalLinks,
	extractSourceEnvVars,
	isStaticAssetLink,
	orphanDocIds
} from './docs/check.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const DOCS = join(ROOT, 'docs');
const APP = process.env.DOCS_APP_DIR || join(ROOT, 'repos', 'cinephage-dev');
const IGNORED_ENV = new Set(['NODE_ENV', 'VITEST', 'VITE_SSR_BUILD', 'CI', 'GITHUB_ACTIONS', 'GITHUB_TOKEN']);

function walk(dir, filter, out = []) {
	if (!existsSync(dir)) return out;
	for (const entry of readdirSync(dir)) {
		const full = join(dir, entry);
		const st = statSync(full);
		if (st.isDirectory()) walk(full, filter, out);
		else if (filter(full)) out.push(full);
	}
	return out;
}

const isGenerated = (file) =>
	file.startsWith(join(DOCS, 'reference', 'api', 'groups') + sep) ||
	file === join(DOCS, 'reference', 'api', 'reference.mdx');

function main() {
	const errors = [];
	const warnings = [];
	const files = walk(DOCS, (f) => /\.mdx?$/.test(f) && !isGenerated(f));
	const ids = files.map((f) => relative(DOCS, f).replace(/\.mdx?$/, '').split(sep).join('/'));

	// 1. frontmatter YAML
	for (const file of files) {
		const rel = relative(ROOT, file);
		const text = readFileSync(file, 'utf8');
		const match = text.match(/^---\n(.*?)\n---/s);
		if (match) {
			try {
				parseYaml(match[1]);
			} catch (err) {
				errors.push(`frontmatter: ${rel}: ${err.message.split('\n')[0]}`);
			}
		}
	}

	// 2. sidebar coverage
	const sidebars = readFileSync(join(ROOT, 'sidebars.ts'), 'utf8');
	for (const id of orphanDocIds(ids, sidebars)) {
		errors.push(`orphan: docs/${id}.md is not referenced in sidebars.ts`);
	}

	// 3. internal links and images
	const routes = new Set(['/']);
	for (const id of ids) {
		if (id === 'index') routes.add('/');
		else if (id.endsWith('/index')) routes.add(`/${id.slice(0, -6)}`);
		else routes.add(`/${id}`);
	}
	routes.add('/api');
	try {
		const spec = JSON.parse(readFileSync(join(ROOT, 'static', 'openapi.json'), 'utf8'));
		for (const tag of collectTagNames(spec)) routes.add(`/api/${tagSlug(tag)}`);
	} catch {
		warnings.push('openapi.json: could not read tags, /api/<group> links were not verified');
	}
	for (const file of files) {
		const text = readFileSync(file, 'utf8');
		for (const target of extractInternalLinks(text)) {
			if (isStaticAssetLink(target)) continue;
			const normal = target.length > 1 ? target.replace(/\/$/, '') : target;
			if (!routes.has(normal)) errors.push(`link: ${relative(ROOT, file)} -> ${target}`);
		}
		for (const img of extractImageTargets(text)) {
			const onDisk = join(ROOT, 'static', img);
			if (!existsSync(onDisk)) errors.push(`image: ${relative(ROOT, file)} -> ${img}`);
		}
	}

	// 4. env var coverage against the dev source
	const envPage = join(DOCS, 'reference', 'environment-variables.md');
	let envChecked = 0;
	if (existsSync(join(APP, 'src'))) {
		const srcVars = new Set();
		for (const file of walk(join(APP, 'src'), (f) => /\.(ts|svelte|js|mjs)$/.test(f) && !/\.test\.ts$/.test(f))) {
			for (const name of extractSourceEnvVars(readFileSync(file, 'utf8'))) srcVars.add(name);
		}
		const containerVars = new Set();
		for (const rel of ['.env.example', 'Dockerfile', 'docker-entrypoint.sh', 'server.js']) {
			const full = join(APP, rel);
			if (!existsSync(full)) continue;
			const text = readFileSync(full, 'utf8');
			for (const name of extractSourceEnvVars(text)) containerVars.add(name);
			for (const m of text.matchAll(/\b([A-Z][A-Z0-9_]{2,})\b/g)) containerVars.add(m[1]);
		}
		const documented = extractDocumentedEnvVars(readFileSync(envPage, 'utf8'));
		for (const name of srcVars) {
			if (IGNORED_ENV.has(name) || containerVars.has(name)) continue;
			if (!documented.has(name)) errors.push(`env: ${name} is read in src/ but missing from environment-variables.md`);
		}
		for (const name of documented) {
			if (!srcVars.has(name) && !containerVars.has(name)) {
				errors.push(`env: ${name} is documented but neither read in src/ nor set by the image`);
			}
		}
		envChecked = srcVars.size;
	} else {
		warnings.push('env: repos/cinephage-dev not checked out; skipped env coverage (submodules: true in CI)');
	}

	for (const w of warnings) console.warn(`warn  ${w}`);
	for (const e of errors) console.error(`error ${e}`);
	console.log(
		`check-docs: ${files.length} pages, env vars checked ${envChecked || 'skipped'}, ${errors.length} error(s), ${warnings.length} warning(s)`
	);
	if (errors.length) process.exit(1);
}

function collectTagNames(spec) {
	const names = new Set();
	for (const methods of Object.values(spec.paths ?? {})) {
		for (const op of Object.values(methods ?? {})) {
			for (const tag of op?.tags ?? []) names.add(tag);
		}
	}
	return names;
}

main();
