import { useState, type ReactNode } from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

type IconName =
	| 'arrow'
	| 'film'
	| 'music'
	| 'tv'
	| 'search'
	| 'shield'
	| 'plug'
	| 'stream'
	| 'terminal';

const ICONS: Record<IconName, string> = {
	arrow: 'M5 12h14 M13 6l6 6-6 6',
	film: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M7 3v18 M17 3v18 M3 8h4 M3 16h4 M17 8h4 M17 16h4',
	music: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
	tv: 'M4 10a12 12 0 0 1 16 0 M7 13.5a7 7 0 0 1 10 0 M10.5 17a3 3 0 0 1 3 0 M12 21v.01',
	search: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z',
	shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z M9 12l2 2 4-4',
	plug: 'M12 22v-5 M9 8V2 M15 8V2 M6 8h12v4a6 6 0 0 1-12 0V8z',
	stream: 'M5 3l14 9-14 9V3z',
	terminal: 'M4 17l6-6-6-6 M12 19h8'
};

function Icon({ name, size = 20 }: { name: IconName; size?: number }): ReactNode {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d={ICONS[name]} />
		</svg>
	);
}

type Feature = { icon: IconName; title: string; desc: string; to: string };

const FEATURES: Feature[] = [
	{
		icon: 'film',
		title: 'Movies & TV',
		desc: 'Libraries with per-item monitoring, quality profiles, automatic search, grabbing and import from your download folders.',
		to: '/libraries/movies'
	},
	{
		icon: 'music',
		title: 'Music',
		desc: 'Artist and album libraries with monitored artists, album completeness, MusicBrainz metadata and missing-album search.',
		to: '/libraries/music'
	},
	{
		icon: 'tv',
		title: 'Live TV',
		desc: 'IPTV portals and playlists, a curated numbered lineup, EPG matching, M3U and XMLTV exports, and a HDHomeRun tuner for Plex.',
		to: '/live-tv'
	},
	{
		icon: 'search',
		title: 'Discover & requests',
		desc: 'Search the full catalogue with filters, let household members request titles, and keep libraries topped up with smart lists.',
		to: '/libraries/discover'
	},
	{
		icon: 'shield',
		title: 'Quality & subtitles',
		desc: 'Custom formats, scoring profiles, delay profiles and blocklists decide what counts as an upgrade. Subtitles search, sync and OCR.',
		to: '/quality'
	},
	{
		icon: 'plug',
		title: 'Integrations',
		desc: 'Cardigann-compatible indexers with a built-in Cloudflare solver, every major download client, debrid and media servers.',
		to: '/integrations'
	},
	{
		icon: 'stream',
		title: 'Streaming & .strm',
		desc: 'Play sources without downloading: NZB playback while it arrives, HLS session proxying and .strm files for Jellyfin, Emby or Kodi.',
		to: '/integrations/streaming'
	},
	{
		icon: 'terminal',
		title: 'HTTP API',
		desc: 'A native JSON API and a Radarr/Sonarr-compatible layer, fully documented from the route handlers with an OpenAPI 3.1 spec.',
		to: '/reference/api'
	}
];

const SHOWCASES: {
	eyebrow: string;
	title: string;
	desc: string;
	ticks: string[];
	image: string;
	windowTitle: string;
	alt: string;
	links: { label: string; to: string }[];
}[] = [
	{
		eyebrow: 'Movies & TV',
		title: 'Every decision is visible on the item.',
		desc: 'Monitoring state, quality, upgrade progress, cast, where to watch and download history all live on the movie or show itself, so a failed grab is a few clicks from the fix.',
		ticks: [
			'Cutoff tracking and manual upgrade search',
			'Where to watch before you grab',
			'History and files per item, not a global log'
		],
		image: '/img/screens/movie-detail.webp',
		windowTitle: 'Cinephage - The Matrix',
		alt: 'Movie detail page with monitoring, quality, cast and where to watch',
		links: [
			{ label: 'Movies guide', to: '/libraries/movies' },
			{ label: 'Quality profiles', to: '/quality/quality-profiles' }
		]
	},
	{
		eyebrow: 'Music',
		title: 'Music is a first-class library.',
		desc: 'Monitor artists, track album completeness on every cover, pull metadata and artwork from MusicBrainz, and search for the albums you are missing instead of hunting releases by hand.',
		ticks: [
			'Artist and album monitoring with completeness badges',
			'Album-pack grabbing, not single-track guessing',
			'Import from disk with the same matching pipeline'
		],
		image: '/img/screens/music.webp',
		windowTitle: 'Cinephage - Music',
		alt: 'Music library albums grid with completeness badges',
		links: [
			{ label: 'Music guide', to: '/libraries/music' },
			{ label: 'Import existing libraries', to: '/libraries/import-existing' }
		]
	},
	{
		eyebrow: 'Discover & requests',
		title: 'Browse, request and let smart lists fill the gaps.',
		desc: 'Browse the catalogue the way you browse a streaming service, then hand titles to a request queue or leave a smart list running in the background.',
		ticks: [
			'Filters for genre, year, rating, language and watch provider',
			'Approval queue with per-user quotas',
			'Smart lists that add to the library on a schedule'
		],
		image: '/img/screens/discover.webp',
		windowTitle: 'Cinephage - Discover',
		alt: 'Discover catalogue with rows of posters for films in theaters and trending titles',
		links: [
			{ label: 'Discover guide', to: '/libraries/discover' },
			{ label: 'Smart lists', to: '/libraries/smart-lists' }
		]
	}
];

const REPLACES = ['Radarr', 'Sonarr', 'Lidarr', 'Prowlarr', 'Bazarr', 'Overseerr', 'Jellyseerr', 'FlareSolverr'];

function CopyButton({ text }: { text: string }): ReactNode {
	const [copied, setCopied] = useState(false);
	return (
		<button
			type="button"
			className="cp-home__copy"
			onClick={() => {
				void navigator.clipboard?.writeText(text);
				setCopied(true);
				window.setTimeout(() => setCopied(false), 1600);
			}}
		>
			{copied ? 'Copied' : 'Copy'}
		</button>
	);
}

function Window({
	src,
	title,
	alt,
	width,
	height
}: {
	src: string;
	title: string;
	alt: string;
	width: number;
	height: number;
}): ReactNode {
	return (
		<div className="cp-home__window">
			<div className="cp-home__window-bar">
				<span className="cp-home__window-dots" aria-hidden="true">
					<i />
					<i />
					<i />
				</span>
				<span className="cp-home__window-title">{title}</span>
			</div>
			<img src={src} alt={alt} width={width} height={height} loading="lazy" />
		</div>
	);
}

export default function Home(): ReactNode {
	const { siteConfig } = useDocusaurusContext();
	return (
		<Layout title="Cinephage" description={siteConfig.tagline}>
			<div className="cp-home">
				<section className="cp-home__hero">
					<div className="cp-home__container cp-home__hero-grid">
						<div className="cp-home__hero-copy">
							<p className="cp-home__kicker">
								<span className="cp-home__kicker-dot" />
								Self-hosted media management
							</p>
							<h1 className="cp-home__title">
								One app for your <span>entire media stack.</span>
							</h1>
							<p className="cp-home__lead">
								Cinephage manages movies, TV, music and Live TV from a single container: one SQLite
								database, one indexer list, one set of quality rules - and one documented HTTP API.
							</p>
							<div className="cp-home__actions">
								<Link className="cp-home__btn cp-home__btn--primary" to="/getting-started/installation/docker">
									Install Cinephage <Icon name="arrow" size={17} />
								</Link>
								<Link className="cp-home__btn cp-home__btn--ghost" to="/overview">
									Explore the docs
								</Link>
								<Link className="cp-home__gh" href="https://github.com/Cinephage/Cinephage">
									GitHub ↗
								</Link>
							</div>
							<ul className="cp-home__facts">
								<li>Single Docker container</li>
								<li>amd64 &amp; arm64</li>
								<li>GPL-3.0</li>
							</ul>
						</div>
						<div className="cp-home__preview">
							<Window
								src="/img/screens/dashboard.webp"
								title="Cinephage - Dashboard"
								alt="Cinephage dashboard with the latest addition, downloads, library totals, recently added movies and upcoming releases"
								width={1600}
								height={1000}
							/>
						</div>
					</div>
				</section>

				<section className="cp-home__replaces">
					<div className="cp-home__container cp-home__replaces-inner">
						<p>
							<strong>One install instead of a stack that drifts apart.</strong> The usual setup is a
							pile of services that each keep a copy of your library. Cinephage covers the same ground
							in one codebase.
						</p>
						<ul>
							{REPLACES.map((name) => (
								<li key={name}>{name}</li>
							))}
						</ul>
					</div>
				</section>

				<section className="cp-home__container cp-home__section" id="features">
					<div className="cp-home__section-head">
						<h2 className="cp-home__section-title">Everything in one place</h2>
						<p className="cp-home__section-sub">Built from the ground up as one application, not wired together by hand.</p>
					</div>
					<div className="cp-home__features">
						{FEATURES.map((feature) => (
							<Link className="cp-home__feature" to={feature.to} key={feature.title}>
								<span className="cp-home__feature-icon">
									<Icon name={feature.icon} />
								</span>
								<h3>{feature.title}</h3>
								<p>{feature.desc}</p>
								<span className="cp-home__feature-link">
									Read more <Icon name="arrow" size={13} />
								</span>
							</Link>
						))}
					</div>
				</section>

				<section className="cp-home__container cp-home__section cp-home__tour">
					{SHOWCASES.map((showcase, index) => (
						<div
							className={`cp-home__showcase${index % 2 === 1 ? ' cp-home__showcase--flip' : ''}`}
							key={showcase.title}
						>
							<div className="cp-home__showcase-shot">
								<Window
									src={showcase.image}
									title={showcase.windowTitle}
									alt={showcase.alt}
									width={1600}
									height={1000}
								/>
							</div>
							<div className="cp-home__showcase-copy">
								<p className="cp-home__eyebrow">{showcase.eyebrow}</p>
								<h2>{showcase.title}</h2>
								<p>{showcase.desc}</p>
								<ul className="cp-home__ticks">
									{showcase.ticks.map((tick) => (
										<li key={tick}>{tick}</li>
									))}
								</ul>
								<div className="cp-home__api-links">
									{showcase.links.map((link) => (
										<Link key={link.label} to={link.to}>
											{link.label}
										</Link>
									))}
								</div>
							</div>
						</div>
					))}
				</section>

				<section className="cp-home__container cp-home__section">
					<div className="cp-home__api">
						<div className="cp-home__api-copy">
							<p className="cp-home__eyebrow">HTTP API</p>
							<h2>Build dashboards, scripts and clients.</h2>
							<p>
								Cinephage serves its own JSON API and a Radarr/Sonarr-compatible layer from the same
								port as the web UI. The reference is generated from the route handlers on every build:
								parameters, request bodies, auth rules, status codes and examples for every endpoint.
							</p>
							<div className="cp-home__api-links">
								<Link to="/reference/api">API guide</Link>
								<Link to="/reference/api/authentication">Authentication</Link>
								<Link to="/reference/api/rate-limiting">Rate limits</Link>
								<Link to="/api">Endpoint reference</Link>
							</div>
						</div>
						<div className="cp-home__code" aria-label="Example API request">
							<div className="cp-home__code-bar">
								<span className="cp-home__code-label">Request</span>
								<CopyButton text={`curl -s http://localhost:3000/api/library/movies \\\n  -H "x-api-key: $CINEPHAGE_API_KEY"`} />
							</div>
							<pre>
								<code>{`curl -s http://localhost:3000/api/library/movies \\
  -H "x-api-key: $CINEPHAGE_API_KEY"`}</code>
							</pre>
							<div className="cp-home__code-bar cp-home__code-bar--out">
								<span className="cp-home__code-label">Response · 200</span>
							</div>
							<pre>
								<code>{`{
  "success": true,
  "movies": [
    { "title": "The Matrix", "year": 1999 }
  ],
  "total": 1185
}`}</code>
							</pre>
						</div>
					</div>
				</section>

				<section className="cp-home__container cp-home__section" id="install">
					<div className="cp-home__section-head">
						<h2 className="cp-home__section-title">Install in three steps</h2>
						<p className="cp-home__section-sub">One container, port 3000, a config volume and your media.</p>
					</div>
					<div className="cp-home__install">
						<ol className="cp-home__steps">
							<li>
								<span className="cp-home__step-num">1</span>
								<div>
									<h3>Download the compose files</h3>
									<p>Grab the official Compose file and environment template from the Cinephage repository.</p>
								</div>
							</li>
							<li>
								<span className="cp-home__step-num">2</span>
								<div>
									<h3>Fill in your paths and secret</h3>
									<p>
										Set <code>BETTER_AUTH_SECRET</code> and point <code>/config</code>,{' '}
										<code>/media</code> and <code>/downloads</code> at your host paths.
									</p>
								</div>
							</li>
							<li>
								<span className="cp-home__step-num">3</span>
								<div>
									<h3>Start it and open the wizard</h3>
									<p>
										Browse to <code>http://localhost:3000</code> and follow first-run setup.
									</p>
								</div>
							</li>
						</ol>
						<div className="cp-home__code cp-home__code--install" aria-label="Install commands">
							<div className="cp-home__code-bar">
								<span className="cp-home__code-label">Terminal</span>
								<CopyButton
									text={`BASE=https://raw.githubusercontent.com/Cinephage/Cinephage/main
mkdir -p cinephage && cd cinephage
curl -fsSLO "$BASE/docker-compose.yaml"
curl -fsSLO "$BASE/.env.example"
cp .env.example .env
# edit .env: BETTER_AUTH_SECRET, /config, /media and /downloads
docker compose up -d`}
								/>
							</div>
							<pre>
								<code>{`BASE=https://raw.githubusercontent.com/Cinephage/Cinephage/main
mkdir -p cinephage && cd cinephage
curl -fsSLO "$BASE/docker-compose.yaml"
curl -fsSLO "$BASE/.env.example"
cp .env.example .env
# edit .env: BETTER_AUTH_SECRET, /config, /media and /downloads
docker compose up -d`}</code>
							</pre>
						</div>
					</div>
					<div className="cp-home__install-links">
						<Link to="/getting-started/installation/docker">Docker guide</Link>
						<Link to="/deploy">Compose builder</Link>
						<Link to="/getting-started/installation/bare-metal">Bare metal</Link>
						<Link to="/getting-started/requirements">Requirements</Link>
						<Link to="/getting-started/first-run">First run</Link>
					</div>
				</section>

				<section className="cp-home__container cp-home__section cp-home__section--last">
					<div className="cp-home__cta">
						<div>
							<h2>Bring your media stack together.</h2>
							<p>
								Self-hosted, open source under GPL-3.0. Questions are welcome on Discord; the full manual lives in the docs.
							</p>
						</div>
						<div className="cp-home__actions">
							<Link className="cp-home__btn cp-home__btn--primary" to="/getting-started/installation/docker">
								Get started <Icon name="arrow" size={17} />
							</Link>
							<Link className="cp-home__btn cp-home__btn--ghost" to="/overview">
								Read the docs
							</Link>
							<Link className="cp-home__btn cp-home__btn--ghost" href="https://discord.gg/scGCBTSWEt">
								Discord
							</Link>
						</div>
					</div>
				</section>
			</div>
		</Layout>
	);
}
