#!/usr/bin/env node
/**
 * Keep the generated parts of the docs in step with GitHub.
 *
 *   node scripts/sync-docs.mjs
 *
 * Updates, between the sync:name:start / sync:name:end JSX comment markers:
 *   - docs/support/releases.md    latest-release sentence, recent-releases table
 *   - docs/support/changelog.md   every release with its notes
 *   - docs/support/roadmap.md     latest release, open PRs, open issues
 * and rewrites the docker tag rows and latest-release wording in
 * docs/support/releases.md and docs/getting-started/installation/updating.md.
 *
 * Runs in the 6-hourly update-submodules workflow. Uses GITHUB_TOKEN when set.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	renderChangelog,
	renderLatestRelease,
	renderOpenIssues,
	renderOpenPrs,
	renderRecentReleases,
	replaceMarkers,
	updateVersionReferences
} from './docs/sync.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const API = 'https://api.github.com';

async function github(path) {
	const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'cinephage-docs-sync' };
	if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	const res = await fetch(`${API}/repos/Cinephage/Cinephage${path}`, { headers });
	if (!res.ok) throw new Error(`GitHub ${path}: ${res.status} ${res.statusText}`);
	return res.json();
}

function edit(file, transform) {
	const full = join(ROOT, file);
	const before = readFileSync(full, 'utf8');
	const after = transform(before);
	if (after !== before) {
		writeFileSync(full, after);
		return true;
	}
	return false;
}

async function main() {
	const releases = (await github('/releases?per_page=100')).filter((r) => !r.draft && !r.prerelease);
	const latest = releases[0];
	if (!latest) throw new Error('no stable releases returned');
	const issues = await github('/issues?state=open&per_page=100');
	const pulls = await github('/pulls?state=open&per_page=100');
	const commit = await github(`/commits/${latest.tag_name}`);
	const meta = {
		version: latest.tag_name.replace(/^v/, ''),
		tag: latest.tag_name,
		commit: String(commit.sha).slice(0, 8)
	};

	const changed = [];
	if (
		edit('docs/support/releases.md', (t) =>
			replaceMarkers(
				replaceMarkers(t, 'latest-release', renderLatestRelease(latest)), 'recent-releases',
				renderRecentReleases(releases)
			)
		)
	) {
		changed.push('docs/support/releases.md');
	}
	if (edit('docs/support/changelog.md', (t) => replaceMarkers(t, 'changelog', renderChangelog(releases)))) {
		changed.push('docs/support/changelog.md');
	}
	if (
		edit('docs/support/roadmap.md', (t) =>
			replaceMarkers(
				replaceMarkers(
					replaceMarkers(t, 'latest-release', renderLatestRelease(latest)),
					'open-prs',
					renderOpenPrs(pulls)
				),
				'open-issues',
				renderOpenIssues(issues)
			)
		)
	) {
		changed.push('docs/support/roadmap.md');
	}
	if (edit('docs/support/releases.md', (t) => updateVersionReferences(t, meta))) {
		if (!changed.includes('docs/support/releases.md')) changed.push('docs/support/releases.md');
	}
	if (edit('docs/getting-started/installation/updating.md', (t) => updateVersionReferences(t, meta))) {
		changed.push('docs/getting-started/installation/updating.md');
	}
	console.log(
		`docs synced to ${latest.tag_name} (${meta.commit}): ${changed.length ? changed.join(', ') : 'already current'}`
	);
}

main().catch((err) => {
	console.error(`sync-docs: ${err.message}`);
	process.exit(1);
});
