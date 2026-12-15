import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
	buildModel,
	curlFor,
	exampleValue,
	renderGroupPage,
	renderIndexPage,
	schemaFields,
	schemaType,
	tagSlug
} from './render.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

const fixture = {
	openapi: '3.1.0',
	info: { title: 'Test API', version: '1' },
	servers: [{ url: 'http://localhost:3000' }],
	paths: {
		'/api/movies/{id}': {
			get: {
				operationId: 'get__api_movies_id',
				tags: ['library/movies'],
				summary: 'Get one movie',
				parameters: [
					{ name: 'id', in: 'path', required: true, schema: { type: 'string' } },
					{
						name: 'include',
						in: 'query',
						schema: { type: 'string', enum: ['cast', 'crew', 'awards', 'releases', 'images'] }
					}
				],
				responses: {
					'200': {
						description: 'OK',
						content: {
							'application/json': {
								schema: {
									type: 'object',
									required: ['id'],
									properties: {
										id: { type: 'string' },
										cast: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' } } } }
									}
								}
							}
						}
					}
				},
				security: [{ apiKey: [] }, { session: [] }],
				'x-cinephage-admin': true
			},
			post: {
				operationId: 'post__api_movies_id',
				tags: ['library/movies'],
				summary: 'Update a movie',
				security: [{ apiKey: [] }],
				requestBody: {
					required: true,
					content: {
						'application/json': {
							schema: {
								type: 'object',
								required: ['title'],
								properties: {
									title: { type: 'string' },
									year: { type: 'integer', default: 2026 },
									released: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
									meta: { type: 'object', properties: { tagline: { type: 'string' } } }
								}
							}
						}
					}
				},
				responses: { '200': { description: 'OK' } }
			}
		},
		'/api/health': {
			get: {
				operationId: 'get__api_health',
				tags: ['health'],
				summary: 'Liveness <check>',
				security: [],
				responses: { '200': { description: 'OK' } }
			}
		}
	},
	tags: [{ name: 'health' }, { name: 'library/movies' }]
};

const groupFor = (model, name) => model.tags.find((tag) => tag.name === name);

describe('tagSlug', () => {
	it('folds slashes and punctuation into url segments', () => {
		expect(tagSlug('library/movies')).toBe('library-movies');
		expect(tagSlug('livetv/epg.xml')).toBe('livetv-epg-xml');
	});
});

describe('buildModel', () => {
	it('collects every method, assigns ids and sorts tags', () => {
		const model = buildModel(fixture);
		expect(model.ops).toHaveLength(3);
		expect(model.tags.map((t) => t.name)).toEqual(['health', 'library/movies']);
		expect(groupFor(model, 'library/movies').slug).toBe('library-movies');
		expect(groupFor(model, 'library/movies').file).toBe('library/movies');
		expect(groupFor(model, 'library/movies').operations.map((o) => o.id)).toEqual([
			'get__api_movies_id',
			'post__api_movies_id'
		]);
	});

	it('rejects duplicate slugs', () => {
		const bad = {
			...fixture,
			paths: { ...fixture.paths, '/api/other': { get: { operationId: 'other', tags: ['library-movies'], responses: {} } } }
		};
		expect(() => buildModel(bad)).toThrow(/slug collision/i);
	});
});

describe('schema helpers', () => {
	it('names arrays, enums and nullable unions', () => {
		expect(schemaType({ type: 'array', items: { type: 'string' } })).toBe('string[]');
		expect(schemaType({ type: 'string', enum: ['a', 'b'] })).toBe('string');
		expect(schemaType({ anyOf: [{ type: 'string' }, { type: 'null' }] })).toBe('string | null');
	});

	it('flattens nested objects and arrays of objects', () => {
		const schema = fixture.paths['/api/movies/{id}'].get.responses['200'].content['application/json'].schema;
		const { rows } = schemaFields(schema);
		expect(rows.map((r) => r.field)).toEqual(['id', 'cast', 'cast[].name']);
		expect(rows[0].required).toBe(true);
		expect(rows[1].required).toBe(false);
	});

	it('keeps patterns and enums on the row instead of in prose', () => {
		const schema = fixture.paths['/api/movies/{id}'].post.requestBody.content['application/json'].schema;
		const { rows } = schemaFields(schema);
		const byField = Object.fromEntries(rows.map((r) => [r.field, r]));
		expect(byField.year.default).toBe('2026');
		expect(byField['meta.tagline'].required).toBe(false);
		expect(byField.released.pattern).toBe('^\\d{4}-\\d{2}-\\d{2}$');
	});
});

describe('exampleValue', () => {
	it('requests carry required fields and defaults only', () => {
		const schema = fixture.paths['/api/movies/{id}'].post.requestBody.content['application/json'].schema;
		expect(exampleValue(schema, { includeOptional: false })).toEqual({ title: 'string', year: 2026 });
	});

	it('responses include optional fields', () => {
		const schema = fixture.paths['/api/movies/{id}'].get.responses['200'].content['application/json'].schema;
		expect(exampleValue(schema, { includeOptional: true })).toEqual({ id: 'string', cast: [{ name: 'string' }] });
	});
});

describe('curlFor', () => {
	it('builds a key-authenticated JSON request with query defaults', () => {
		const model = buildModel(fixture);
		const post = model.ops.find((o) => o.method === 'post');
		const curl = curlFor(post, fixture);
		expect(curl).toContain('curl -X POST \\');
		expect(curl).toContain("  'http://localhost:3000/api/movies/{id}' \\");
		expect(curl).toContain("-H 'x-api-key: ***' \\");
		expect(curl).toContain("-H 'Content-Type: application/json' \\");
		expect(curl).toContain('"title": "string"');
		expect(curl).toContain('"year": 2026');
		expect(curl).not.toContain('tagline');

		const get = model.ops.find((o) => o.method === 'get' && o.tag === 'library/movies');
		expect(curlFor(get, fixture)).toContain('/api/movies/{id}?include=cast\'');
	});
});

describe('generated docs', () => {
	it('renders a tag page as docs with anchors, badges and a sidebar', () => {
		const model = buildModel(fixture);
		const page = renderGroupPage(fixture, model, groupFor(model, 'library/movies'));
		expect(page).toContain('displayed_sidebar: "apiSidebar"');
		expect(page).toContain('slug: "/api/library-movies"');
		expect(page).toContain('toc_max_heading_level: 2');
		expect(page).toContain('id="get__api_movies_id"');
		expect(page).toContain('id="post__api_movies_id"');
		expect(page).toContain('className="api-method api-method--get"');
		expect(page).toContain('Admin only');
		expect(page).toContain('API key or session');
		expect(page).toContain('### Parameters');
		expect(page).toContain('### Responses');
		expect(page).not.toContain('<script');
	});

	it('drops a summary that only repeats the method and path', () => {
		const spec = {
			...fixture,
			paths: { ...fixture.paths, '/api/x': { get: { operationId: 'get__api_x', tags: ['health'], summary: 'GET /api/x', responses: {} } } }
		};
		const model = buildModel(spec);
		const page = renderGroupPage(spec, model, groupFor(model, 'health'));
		expect(page).toContain('id="get__api_x"');
		expect(page).not.toContain('<p className="api-summary">GET /api/x</p>');
	});

	it('escapes spec text before inlining it', () => {
		const model = buildModel(fixture);
		const page = renderGroupPage(fixture, model, groupFor(model, 'health'));
		expect(page).toContain('Liveness &lt;check&gt;');
		expect(page).not.toContain('Liveness <check>');
	});

	it('does not repeat required/optional inside response schemas', () => {
		const model = buildModel(fixture);
		const page = renderGroupPage(fixture, model, groupFor(model, 'library/movies'));
		const responseChunk = page.slice(page.indexOf('<summary>Response schema</summary>'));
		expect(responseChunk.slice(0, responseChunk.indexOf('</details>'))).not.toContain('api-req');
	});

	it('folds long regexes and value lists behind a disclosure', () => {
		const model = buildModel(fixture);
		const page = renderGroupPage(fixture, model, groupFor(model, 'library/movies'));
		expect(page).toContain('<details className="api-disclosure"><summary>Pattern</summary>');
		expect(page).toContain('^\\d&#123;4&#125;-\\d&#123;2&#125;-\\d&#123;2&#125;$');
		expect(page).toContain('<summary>5 values</summary>');
		expect(page).not.toMatch(/format date-time · pattern/);
	});

	it('renders an index that links every group', () => {
		const model = buildModel(fixture);
		const page = renderIndexPage(fixture, model);
		expect(page).toContain('slug: "/api"');
		expect(page).toContain('| [library/movies](/api/library-movies) | 2 |');
		expect(page).toContain('| [health](/api/health) | 1 |');
	});
});

describe('the checked-in spec', () => {
	const spec = JSON.parse(readFileSync(join(HERE, '..', '..', 'static', 'openapi.json'), 'utf8'));
	const model = buildModel(spec);

	it('produces a page for every group and an anchor for every operation', () => {
		expect(model.ops.length).toBeGreaterThan(500);
		for (const tag of model.tags) {
			const page = renderGroupPage(spec, model, tag);
			for (const entry of tag.operations) expect(page).toContain(`id="${entry.id}"`);
		}
	});

	it('keeps raw regexes out of the reading flow', () => {
		let patterns = 0;
		for (const tag of model.tags) {
			const page = renderGroupPage(spec, model, tag);
			patterns += (page.match(/<summary>Pattern<\/summary>/g) ?? []).length;
			for (const chunk of page.match(/<div className="api-field__meta">[\s\S]*?<\/div>/g) ?? []) {
				expect(chunk).not.toMatch(/pattern/i);
			}
		}
		expect(patterns).toBeGreaterThan(0);
	});
});
