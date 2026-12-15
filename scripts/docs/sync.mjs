/**
 * Pure helpers behind scripts/sync-docs.mjs and scripts/check-docs.mjs.
 *
 * Kept free of filesystem and network so the vitest suite can render fixtures
 * and assert the formats the docs pages expect.
 */

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

export function formatDate(iso) {
	const date = new Date(iso);
	return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function isoDate(iso) {
	return new Date(iso).toISOString().slice(0, 10);
}

export function stripMarkdown(text) {
	return text
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/\*\*|__/g, '')
		.replace(/`([^`]+)`/g, '$1')
		.replace(/\s+/g, ' ')
		.trim();
}

function capitalise(text) {
	return text ? text[0].toUpperCase() + text.slice(1) : text;
}

function lowerFirst(text) {
	return text ? text[0].toLowerCase() + text.slice(1) : text;
}

function singular(name, count) {
	if (count !== 1) return name;
	return name.endsWith('s') && !name.endsWith('ss') ? name.slice(0, -1) : name;
}

/**
 * One-line summary for the release table from a semantic-release body:
 * a single change is quoted verbatim, a multi-commit release is counted by
 * the conventional-commit sections semantic-release writes.
 */
export function summariseRelease(body) {
	const items = [];
	let section = '';
	for (const raw of String(body ?? '').split(/\r?\n/)) {
		const line = raw.trim();
		if (!line) continue;
		if (line.startsWith('#')) {
			const heading = stripMarkdown(line.replace(/^#+/, ''));
			if (/^[\d.]+(\s|$)/.test(heading)) continue;
			section = heading;
			continue;
		}
		if (line.startsWith('* ')) {
			const text = stripMarkdown(line.slice(2)).replace(/\s*\([0-9a-f]{7,40}\)$/i, '');
			items.push({ section, text });
		}
	}
	if (items.length === 0) return 'Maintenance release.';
	if (items.length === 1) return `${capitalise(items[0].text).replace(/\.$/, '')}.`;
	const counts = new Map();
	for (const item of items) {
		const name = item.section || 'Change';
		counts.set(name, (counts.get(name) ?? 0) + 1);
	}
	// A stray bullet before the first ### heading (a breaking change, a
	// dependency bump) is noise when named sections exist.
	if (counts.has('Change') && counts.size > 1) counts.delete('Change');
	const order = ['Features', 'Bug Fixes', 'Performance Improvements', 'Reverts', 'BREAKING CHANGES'];
	const parts = [...counts.entries()]
		.sort(([a], [b]) => {
			const ia = order.indexOf(a);
			const ib = order.indexOf(b);
			return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib);
		})
		.map(([name, count]) => `${count} ${singular(name.toLowerCase(), count)}`);
	const text = parts.join(', ');
	return `${capitalise(text)}.`;
}

export function renderLatestRelease(release) {
	return `The latest stable release is **${release.tag_name}**, published ${formatDate(release.published_at)}.`;
}

export function renderRecentReleases(releases, limit = 9) {
	const rows = releases
		.slice(0, limit)
		.map((r) => `| ${r.tag_name} | ${isoDate(r.published_at)} | ${summariseRelease(r.body)} |`);
	return ['| Version | Date | Summary |', '|---|---|---|', ...rows].join('\n');
}

function labelValue(labels, prefix) {
	const match = labels.find((l) => l.name.startsWith(`${prefix}: `));
	return match ? match.name.slice(prefix.length + 2) : '—';
}

/** `[Bug]: title` carries the type the repo's templates put in the title. */
export function parseIssueTitle(title) {
	const match = String(title).match(/^\[(Bug|Feature)\]:\s*(.*)$/i);
	if (!match) return { type: '—', subject: String(title) };
	const type = match[1][0].toUpperCase() + match[1].slice(1).toLowerCase();
	return { type, subject: match[2] };
}

/** Issues that belong in the roadmap table: real issues, no PRs, no bots. */
export function filterRoadmapIssues(issues) {
	return issues
		.filter((i) => !i.pull_request)
		.filter((i) => i.title !== 'Dependency Dashboard')
		.filter((i) => !String(i.user?.login ?? '').endsWith('[bot]'))
		.filter((i) => i.user?.login !== 'app/dependabot');
}

export function renderOpenIssues(issues, asOf = new Date().toISOString()) {
	const open = filterRoadmapIssues(issues).sort((a, b) => b.number - a.number);
	const lines = [
		`_As of ${formatDate(asOf)} the tracker had ${open.length} open issue${open.length === 1 ? '' : 's'} (pull requests and automated dependency updates excluded)._`,
		'',
		'| Issue | Area | Type | Priority | Status | Subject |',
		'|---|---|---|---|---|---|'
	];
	for (const issue of open) {
		const labels = issue.labels.map((l) => (typeof l === 'string' ? { name: l } : l));
		const parsed = parseIssueTitle(issue.title);
		const typeLabel = labelValue(labels, 'Type');
		const subject = parsed.subject.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
		lines.push(
			`| [#${issue.number}](https://github.com/Cinephage/Cinephage/issues/${issue.number}) | ${labelValue(labels, 'Area')} | ${typeLabel === '—' ? parsed.type : typeLabel} | ${labelValue(labels, 'Priority')} | ${labelValue(labels, 'Status')} | ${subject} |`
		);
	}
	if (open.length === 0) lines.push('', 'No open issues.');
	return lines.join('\n');
}

/** Open pull requests by humans (no bots, no dependency bumps). */
export function filterOpenPrs(prs) {
	return prs
		.filter((p) => !String(p.user?.login ?? '').endsWith('[bot]'))
		.filter((p) => !(p.labels ?? []).some((l) => (typeof l === 'string' ? l : l.name) === 'Dependencies'))
		.filter((p) => !/^chore\(deps\)/.test(String(p.title ?? '')));
}

export function renderOpenPrs(prs, asOf = new Date().toISOString()) {
	const open = filterOpenPrs(prs).sort((a, b) => b.number - a.number);
	const count = `As of ${formatDate(asOf)} there ${open.length === 1 ? 'is' : 'are'} ${open.length} open pull request${open.length === 1 ? '' : 's'} (automated dependency updates excluded).`;
	if (open.length === 0) return `_${count} Nothing is open._`;
	const lines = open.map((p) => {
		const title = String(p.title).replace(/\s+/g, ' ').trim();
		const draft = p.draft ? ' (draft)' : '';
		return `- [#${p.number}](${p.html_url}) — ${title}${draft} — @${p.user?.login ?? 'unknown'}`;
	});
	return `_${count}_\n\n${lines.join('\n')}`;
}

/** Semantic-release body as readable markdown: no top heading, no commit hashes, bold section labels. */
export function formatReleaseBody(body, { maxBullets = 25, url } = {}) {
	// Older release notes carry HTML comments (git-cliff headers, release-notes
	// markers) that MDX rejects; strip them before converting markdown.
	const cleaned = String(body ?? '').replace(/<!--[\s\S]*?-->/g, '');
	const lines = cleaned.split(/\r?\n/);
	const out = [];
	let first = true;
	for (let line of lines) {
		if (first && /^#+\s/.test(line.trim())) {
			first = false;
			continue;
		}
		first = false;
		line = line
			.replace(/\s*\(\s*\[[0-9a-f]{7,40}\]\(https:\/\/github\.com\/(?:Cinephage|MoldyTaint)\/Cinephage\/commit\/[0-9a-f]+\)\s*\)/g, '')
			.replace(/\s+—\s+by\s+[A-Za-z0-9_-]+$/, '');
		line = line.replaceAll('{', '&#123;').replaceAll('}', '&#125;');
		const heading = line.match(/^\s*#+\s*(.+)$/);
		if (heading) {
			out.push(`**${stripMarkdown(heading[1])}**`);
			continue;
		}
		if (/^\s*\*\s+/.test(line)) line = line.replace(/^(\s*)\*\s+/, '$1- ');
		out.push(line.replace(/\s+$/, ''));
	}
	// A release with hundreds of commits would bloat the page; keep the cap
	// and point at the full notes.
	let bullets = 0;
	let skipped = 0;
	const kept = [];
	for (const line of out) {
		if (/^\s*- /.test(line)) {
			bullets += 1;
			if (bullets > maxBullets) {
				skipped += 1;
				continue;
			}
		}
		kept.push(line);
	}
	if (skipped) {
		const more = url
			? `_…and ${skipped} more change${skipped === 1 ? '' : 's'} — see the [GitHub release](${url})._`
			: `_…and ${skipped} more change${skipped === 1 ? '' : 's'}._`;
		kept.push(more);
	}
	return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim() || 'Maintenance release.';
}

export function renderChangelog(releases) {
	return releases
		.map((r) => {
			const date = formatDate(r.published_at);
			const link = r.html_url ? ` — [GitHub release](${r.html_url})` : '';
			return `## ${r.tag_name} — ${date}${link}\n\n${formatReleaseBody(r.body, { url: r.html_url })}`;
		})
		.join('\n\n');
}

export function replaceMarkers(text, name, inner) {
	// MDX rejects HTML comments; a JSX comment expression is single-line, valid
	// in .md/.mdx and invisible on the rendered page.
	const start = `{/* sync:${name}:start */}`;
	const end = `{/* sync:${name}:end */}`;
	const a = text.indexOf(start);
	const b = text.indexOf(end);
	if (a === -1 || b === -1 || b < a) throw new Error(`missing markers for ${name}`);
	return `${text.slice(0, a + start.length)}\n${inner.trim()}\n${text.slice(b)}`;
}

/**
 * Rewrite the hand-written "current release" statements to a new release.
 * Deliberately narrow: only sentences that name the current/latest release or
 * the moving docker major/minor tags. Historical prose about old versions is
 * left alone for the release sweep.
 */
export function updateVersionReferences(text, { version, tag, commit }) {
	let out = text;
	// "release is **0.18.4**" / "release is **v0.18.4**" (keep the v if present)
	out = out.replace(/(release is \*\*)(v?)\d+\.\d+\.\d+(\*\*)/g, (_, a, v, b) => `${a}${v}${version}${b}`);
	out = out.replace(/(current stable release is v)\d+\.\d+\.\d+( \(commit `)[0-9a-f]+(`\))/g, (_, a, b, c) => `${a}${version}${b}${commit}${c}`);
	out = out.replace(/(current release is v)\d+\.\d+\.\d+/g, `$1${version}`);
	out = out.replace(/(\(the current release is v)\d+\.\d+\.\d+(\))/g, `$1${version}$2`);
	out = out.replace(/(\(current release v)\d+\.\d+\.\d+(\))/g, `$1${version}$2`);
	out = out.replace(/(release is \*\*v)\d+\.\d+\.\d+(\*\* \(`)[0-9a-f]+(`\))/g, `$1${version}$2${commit}$3`);
	out = out.replace(/(is )\d+\.\d+\.\d+(, and \[Releases\])/g, `$1${version}$2`);
	out = out.replace(/(IMAGE_TAG=)\d+\.\d+\.\d+/g, `$1${version}`);
	out = out.replace(/(Pinning to a full version \(`)\d+\.\d+\.\d+(`\))/g, `$1${version}$2`);
	out = out.replace(/(^\| `)\d+\.\d+\.\d+(` \| That exact release \| Never \|)/gm, `$1${version}$2`);
	// The rolling line is `0.18`, `0` -> newest minor/major
	const [major, minor] = version.split('.');
	out = out.replace(
		/(^\| `)\d+\.\d+(`, `)\d+(` \| The newest release in that line \()\d+\.\d+\.x, \d+\.x(\))/gm,
		`$1${major}.${minor}$2${major}$3${major}.${minor}.x, ${major}.x$4`
	);
	return out;
}
