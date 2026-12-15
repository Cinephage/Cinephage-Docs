#!/usr/bin/env node
/**
 * Static preview server for the built docs site.
 *
 * Docusaurus's own `serve` sends everything uncompressed, which is fine on
 * localhost and painful on a phone. This serves the same build directory with
 * gzip/brotli, compressed on first request and cached for the process
 * lifetime, long-lived caching for hashed assets and a 404 fallback to the
 * site's 404 page.
 *
 *   node scripts/serve.mjs --dir build --port 3100 --host 0.0.0.0
 */
import { createServer } from 'node:http';
import { gzipSync, brotliCompressSync, constants as zlibConstants } from 'node:zlib';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const arg = (name, fallback) => {
	const i = process.argv.indexOf(`--${name}`);
	return i === -1 ? fallback : process.argv[i + 1];
};

const DIR = join(process.cwd(), arg('dir', 'build'));
const PORT = Number(arg('port', '3100'));
const HOST = arg('host', '0.0.0.0');

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.webp': 'image/webp',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.ico': 'image/x-icon',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
	'.woff2': 'font/woff2',
	'.map': 'application/json',
	'.md': 'text/markdown; charset=utf-8'
};

const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.xml', '.md']);

/** @type {Map<string, {raw: Buffer, gz: Buffer, br: Buffer}>} */
const cache = new Map();

function load(file) {
	if (cache.has(file)) return cache.get(file);
	const raw = readFileSync(file);
	// Quality 4: ~5x faster to compress than the default 11 and within a few percent on size.
	const entry = {
		raw,
		gz: gzipSync(raw, { level: 6 }),
		br: brotliCompressSync(raw, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } })
	};
	cache.set(file, entry);
	return entry;
}

function resolveFile(urlPath) {
	const clean = normalize(decodeURIComponent(urlPath.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
	let file = join(DIR, clean);
	if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
	if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
	return file;
}

createServer((req, res) => {
	let file = resolveFile(req.url ?? '/');
	if (!existsSync(file) || statSync(file).isDirectory()) {
		const notFound = join(DIR, '404.html');
		res.writeHead(404, { 'content-type': TYPES['.html'] });
		res.end(existsSync(notFound) ? readFileSync(notFound) : 'Not found');
		return;
	}

	const ext = extname(file);
	const entry = COMPRESSIBLE.has(ext) ? load(file) : { raw: readFileSync(file) };
	const accept = req.headers['accept-encoding'] ?? '';
	const headers = {
		'content-type': TYPES[ext] ?? 'application/octet-stream',
		'cache-control': /\/assets\//.test(file)
			? 'public, max-age=31536000, immutable'
			: ext === '.html'
				? 'no-cache'
				: 'public, max-age=3600',
		vary: 'Accept-Encoding'
	};

	let body = entry.raw;
	if (COMPRESSIBLE.has(ext)) {
		if (accept.includes('br')) {
			body = entry.br;
			headers['content-encoding'] = 'br';
		} else if (accept.includes('gzip')) {
			body = entry.gz;
			headers['content-encoding'] = 'gzip';
		}
	}
	headers['content-length'] = body.length;
	res.writeHead(200, headers);
	res.end(req.method === 'HEAD' ? undefined : body);
}).listen(PORT, HOST, () => {
	console.log(`Serving ${DIR} on http://${HOST}:${PORT} (brotli + gzip, asset caching)`);
});
