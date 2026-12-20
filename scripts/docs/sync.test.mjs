import { describe, expect, it } from 'vitest';
import {
	extractDocumentedEnvVars,
	extractInternalLinks,
	extractSourceEnvVars,
	orphanDocIds
} from './check.mjs';
import {
	filterOpenPrs,
	filterRoadmapIssues,
	formatDate,
	formatReleaseBody,
	replaceMarkers,
	renderChangelog,
	renderLatestRelease,
	renderOpenIssues,
	renderOpenPrs,
	renderRecentReleases,
	summariseRelease,
	updateVersionReferences
} from './sync.mjs';

const release = (tag, date, body) => ({ tag_name: tag, published_at: date, body });

describe('summariseRelease', () => {
	it('quotes a single fix without markdown or commit links', () => {
		const body =
			'## [0.18.4](https://github.com/x/compare) (2026-12-05)\n\n### Bug Fixes\n\n* **deps:** lift minimatch and cross-spawn past their advisories ([74a5604](https://github.com/x/commit/74a5604))\n';
		expect(summariseRelease(body)).toBe('Deps: lift minimatch and cross-spawn past their advisories.');
	});

	it('counts sections for a multi-commit release', () => {
		const body =
			'## [0.19.0](https://x) (2027-01-01)\n\n### Features\n\n* one\n* two\n\n### Bug Fixes\n\n* a\n* b\n* c\n';
		expect(summariseRelease(body)).toBe('2 features, 3 bug fixes.');
	});

	it('falls back to a maintenance note for an empty body', () => {
		expect(summariseRelease('')).toBe('Maintenance release.');
	});

	it('drops a stray bullet before named sections', () => {
		const body = '## [0.18.0](https://x) (2026-11-02)\n\n* feat(deps)!: migrate\n\n### Bug Fixes\n\n* a\n* b\n';
		expect(summariseRelease(body)).toBe('2 bug fixes.');
	});
});

describe('release rendering', () => {
	const releases = [
		release('v0.18.4', '2026-12-05T06:12:00Z', '* **deps:** lift advisories'),
		release('v0.18.3', '2026-12-05T05:52:47Z', '* **deps:** patch parser')
	];

	it('formats dates long and short', () => {
		expect(formatDate('2026-12-05T06:12:00Z')).toBe('5 December 2026');
	});

	it('renders the latest-release sentence', () => {
		expect(renderLatestRelease(releases[0])).toBe(
			'The latest stable release is **v0.18.4**, published 5 December 2026.'
		);
	});

	it('renders the recent releases table in order', () => {
		const table = renderRecentReleases(releases);
		const rows = table.split('\n');
		expect(rows[0]).toBe('| Version | Date | Summary |');
		expect(rows[2]).toBe('| v0.18.4 | 2026-12-05 | Deps: lift advisories. |');
		expect(rows[3]).toBe('| v0.18.3 | 2026-12-05 | Deps: patch parser. |');
	});
});

describe('roadmap issues', () => {
	const issues = [
		{
			number: 784,
			title: 'fix(imports): say when a release only holds archives',
			user: { login: 'MoldyTaint' },
			labels: []
		},
		{
			number: 777,
			title: 'Improve Storage Status | layout',
			user: { login: 'someone' },
			labels: [
				{ name: 'Priority: Medium' },
				{ name: 'Area: UI' },
				{ name: 'Type: Feature' },
				{ name: 'Status: Needs Info' }
			]
		},
		{ number: 779, title: 'chore(deps): bump x', user: { login: 'renovate[bot]' }, labels: [] },
		{ number: 445, title: 'Dependency Dashboard', user: { login: 'MoldyTaint' }, labels: [] },
		{
			number: 700,
			title: 'a pull request',
			user: { login: 'someone' },
			labels: [],
			pull_request: { url: 'x' }
		}
	];

	it('excludes pull requests, bots and the dependency dashboard', () => {
		expect(filterRoadmapIssues(issues).map((i) => i.number)).toEqual([784, 777]);
	});

	it('renders a labelled table with the count line', () => {
		const out = renderOpenIssues(issues, '2026-12-14T12:00:00Z');
		expect(out).toContain('the tracker had 2 open issues');
		expect(out).toContain(
			'| [#777](https://github.com/Cinephage/Cinephage/issues/777) | UI | Feature | Medium | Needs Info | Improve Storage Status \\| layout |'
		);
		expect(out).toContain('| [#784](https://github.com/Cinephage/Cinephage/issues/784) | - | - | - | - |');
		expect(out).not.toContain('#779');
	});

	it('turns a [Bug]: title prefix into the type when no label is set', () => {
		const out = renderOpenIssues(
			[{ number: 1, title: '[Bug]: It breaks', user: { login: 'x' }, labels: [] }],
			'2026-12-14T12:00:00Z'
		);
		expect(out).toContain('| - | Bug | - | - | It breaks |');
		expect(out).not.toContain('[Bug]:');
	});
});

describe('changelog, pull requests and dev comparison', () => {
	it('formats a release body: drops the title and commit hashes, keeps PR links', () => {
		const body =
			'## [0.18.4](https://x) (2026-12-05)\n\n### Bug Fixes\n\n* **deps:** lift advisories ([74a5604](https://github.com/Cinephage/Cinephage/commit/74a5604deadbeef))\n* **api:** add thing ([#583](https://github.com/Cinephage/Cinephage/issues/583))\n';
		const out = formatReleaseBody(body);
		expect(out).not.toContain('## [0.18.4]');
		expect(out).not.toContain('**0.18.4 (2026-12-05)**');
		expect(out).toContain('**Bug Fixes**');
		expect(out).toContain('- **deps:** lift advisories');
		expect(out).not.toContain('74a5604');
		expect(out).toContain('[#583](https://github.com/Cinephage/Cinephage/issues/583)');
		expect(formatReleaseBody('')).toBe('Maintenance release.');
	});

	it('caps huge release bodies and points at the GitHub notes', () => {
		const body = Array.from({ length: 40 }, (_, i) => `* fix: item ${i}`).join('\n');
		const out = formatReleaseBody(body, { maxBullets: 25, url: 'https://x/r' });
		expect(out).toContain('- fix: item 24');
		expect(out).not.toContain('- fix: item 25');
		expect(out).toContain('_…and 15 more changes - see the [GitHub release](https://x/r)._');
	});

	it('renders a changelog with one section per release, newest first', () => {
		const out = renderChangelog([
			{ ...release('v0.19.0', '2027-01-01T00:00:00Z', '### Features\n\n* one'), html_url: 'https://x/r1' },
			release('v0.18.4', '2026-12-05T00:00:00Z', '### Bug Fixes\n\n* two')
		]);
		expect(out.indexOf('## v0.19.0')).toBeLessThan(out.indexOf('## v0.18.4'));
		expect(out).toContain('## v0.19.0 - 1 January 2027 - [GitHub release](https://x/r1)');
	});

	it('excludes bots and dependency bumps from open pull requests', () => {
		const prs = [
			{ number: 784, title: 'fix(imports): say when', user: { login: 'Watashi199' }, html_url: 'u1' },
			{ number: 779, title: 'chore(deps): bump', user: { login: 'renovate[bot]' }, labels: [] },
			{ number: 700, title: 'chore(deps): manual', user: { login: 'someone' }, labels: [{ name: 'Dependencies' }] }
		];
		expect(filterOpenPrs(prs).map((p) => p.number)).toEqual([784]);
		const out = renderOpenPrs(prs, '2026-12-14T12:00:00Z');
		expect(out).toContain('there is 1 open pull request');
		expect(out).toContain('- [#784](u1) - fix(imports): say when - @Watashi199');
	});
});

describe('markers and version references', () => {
	const doc = [
		'# Releases',
		'',
		'{/* sync:latest-release:start */}',
		'The latest stable release is **v0.18.3**, published 26 November 2026.',
		'{/* sync:latest-release:end */}',
		''
	].join('\n');

	it('replaces only the inner text of a marker block', () => {
		const out = replaceMarkers(doc, 'latest-release', 'NEW');
		expect(out).toContain('{/* sync:latest-release:start */}\nNEW\n{/* sync:latest-release:end */}');
		expect(out).not.toContain('0.18.3');
	});

	it('throws when markers are missing', () => {
		expect(() => replaceMarkers('# nothing', 'latest-release', 'x')).toThrow(/missing markers/);
	});

	it('rewrites current-release statements and docker tag rows', () => {
		const text = [
			'The current',
			'release is **0.18.4**; more text.',
			'The current stable release is v0.18.4 (commit `74a56043`).',
			'These pages track the `dev` tree (the current release is v0.18.4) and it.',
			'It is 0.18.4, and [Releases](/support/releases) lists it.',
			'release is **v0.18.4** (`74a56043`).',
			'| `0.18.4` | That exact release | Never |',
			'| `0.18`, `0` | The newest release in that line (0.18.x, 0.x) | On every stable release in that line |',
			'IMAGE_TAG=0.18.4',
			'Pinning to a full version (`0.18.4`) means the container never changes.'
		].join('\n');
		const out = updateVersionReferences(text, { version: '0.19.0', tag: 'v0.19.0', commit: 'abcdef12' });
		expect(out).not.toContain('0.18');
		expect(out).toContain('release is **0.19.0**');
		expect(out).toContain('v0.19.0 (commit `abcdef12`)');
		expect(out).toContain('| `0.19.0` | That exact release | Never |');
		expect(out).toContain('| `0.19`, `0` | The newest release in that line (0.19.x, 0.x) |');
		expect(out).toContain('IMAGE_TAG=0.19.0');
	});

	it('is idempotent on an already-current document', () => {
		const meta = { version: '0.19.0', tag: 'v0.19.0', commit: 'abcdef12' };
		const once = updateVersionReferences('release is **0.18.4**', meta);
		expect(updateVersionReferences(once, meta)).toBe(once);
	});
});

describe('docs checks', () => {
	it('extracts env vars from process.env, helpers and meta.env', () => {
		const src =
			"process.env.LOG_LEVEL; parsePositiveIntEnv('FFPROBE_CONCURRENCY', 1); $env/static/PUBLIC_BASE_URL; import.meta.env.VITE_X; env.DATA_DIR;";
		expect([...extractSourceEnvVars(src)].sort()).toEqual([
			'DATA_DIR',
			'FFPROBE_CONCURRENCY',
			'LOG_LEVEL',
			'PUBLIC_BASE_URL',
			'VITE_X'
		]);
	});

	it('extracts codespanned env names from the reference page', () => {
		const md = '| `DATA_DIR` | No | `data` |\nUses `not_a_var` and `BETTER_AUTH_SECRET`.';
		expect([...extractDocumentedEnvVars(md)].sort()).toEqual(['BETTER_AUTH_SECRET', 'DATA_DIR']);
	});

	it('collects internal links but not images or fenced code', () => {
		const md = '![x](/img/a.png) [a](/libraries/music#tabs) [ext](https://x.y)\n```\n[b](https://nope)\n```\n[c](/api)';
		expect(extractInternalLinks(md)).toEqual(['/libraries/music', '/api']);
	});

	it('flags doc ids absent from sidebars.ts', () => {
		const sidebars = "docsSidebar: ['overview', 'libraries/music']";
		expect(orphanDocIds(['overview', 'libraries/music', 'discover'], sidebars)).toEqual(['discover']);
	});
});
