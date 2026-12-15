import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
	title: 'Cinephage',
	tagline: 'Movies, TV, music and live TV in one self-hosted app',
	favicon: 'img/logo-64.png',

	future: {
		v4: true,
		faster: true
	},

	url: 'https://cinephage.net',
	baseUrl: '/',

	organizationName: 'Cinephage',
	projectName: 'Cinephage-Docs',

	onBrokenLinks: 'throw',
	onBrokenAnchors: 'warn',

	markdown: {
		hooks: {
			onBrokenMarkdownLinks: 'warn'
		}
	},

	i18n: {
		defaultLocale: 'en',
		locales: ['en']
	},

	presets: [
		[
			'classic',
			{
				docs: {
					sidebarPath: './sidebars.ts',
					routeBasePath: '/',
					editUrl: 'https://github.com/Cinephage/Cinephage-Docs/edit/main/',
					showLastUpdateTime: false,
					breadcrumbs: true
				},
				blog: false,
				theme: {
					customCss: './src/css/custom.css'
				},
				sitemap: {
					changefreq: 'weekly',
					priority: 0.5,
					ignorePatterns: ['/tags/**']
				}
			} satisfies Preset.Options
		]
	],

	plugins: [
		'docusaurus-plugin-llms',
		[
			'@easyops-cn/docusaurus-search-local',
			{
				hashed: true,
				language: ['en'],
				highlightSearchTermsOnTargetPage: true,
				explicitSearchResultPath: true,
				docsRouteBasePath: '/',
				searchBarShortcutHint: true
			}
		]
	],

	themeConfig: {
		image: 'img/screens/dashboard.webp',
		metadata: [
			{
				name: 'keywords',
				content:
					'cinephage, self-hosted, media server, radarr, sonarr, lidarr, prowlarr, bazarr, jellyfin, indexers, usenet, torrents'
			},
			{ name: 'og:type', content: 'website' }
		],
		colorMode: {
			defaultMode: 'dark',
			disableSwitch: false,
			respectPrefersColorScheme: true
		},
		docs: {
			sidebar: {
				hideable: true,
				autoCollapseCategories: false
			}
		},
		navbar: {
			title: 'Cinephage',
			logo: {
				alt: 'Cinephage',
				src: 'img/logo-160.webp'
			},
			items: [
				{ to: '/#features', label: 'Features', position: 'left' },
				{
					type: 'docSidebar',
					sidebarId: 'docsSidebar',
					position: 'left',
					label: 'Docs'
				},
				{ to: '/api', label: 'API', position: 'left' },
				{ to: '/support/releases', label: 'Releases', position: 'left' },
				{
					type: 'html',
					position: 'left',
					value:
						'<a href="/deploy" class="navbar__item navbar__link navbar-deploy">Deploy<span class="navbar-deploy__badge">Beta</span></a>'
				},
				{
					href: 'https://discord.gg/scGCBTSWEt',
					label: 'Discord',
					position: 'right'
				},
				{
					href: 'https://github.com/Cinephage/Cinephage',
					position: 'right',
					className: 'header-github-link',
					'aria-label': 'GitHub repository'
				}
			]
		},
		footer: {
			style: 'dark',
			links: [
				{
					title: 'Documentation',
					items: [
						{ label: 'Getting started', to: '/getting-started' },
						{ label: 'Libraries', to: '/libraries' },
						{ label: 'Integrations', to: '/integrations' },
						{ label: 'Live TV', to: '/live-tv' }
					]
				},
				{
					title: 'Reference',
					items: [
						{ label: 'Environment variables', to: '/reference/environment-variables' },
						{ label: 'HTTP API', to: '/reference/api' },
						{ label: 'Indexer definitions', to: '/reference/yaml/indexer-definitions' },
						{ label: 'Database schema', to: '/reference/database/schema-overview' }
					]
				},
				{
					title: 'Project',
					items: [
						{ label: 'Releases', to: '/support/releases' },
						{ label: 'Roadmap', to: '/support/roadmap' },
						{
							label: 'GitHub',
							href: 'https://github.com/Cinephage/Cinephage'
						},
						{
							label: 'Discord',
							href: 'https://discord.gg/scGCBTSWEt'
						}
					]
				},
				{
					title: 'Help',
					items: [
						{ label: 'FAQ', to: '/support/faq' },
						{ label: 'Troubleshooting', to: '/system/troubleshooting' },
						{ label: 'Issues', href: 'https://github.com/Cinephage/Cinephage/issues' },
						{ label: 'Discussions', href: 'https://github.com/Cinephage/Cinephage/discussions' }
					]
				}
			],
			copyright: `Copyright \u00A9 ${new Date().getFullYear()} Cinephage \u00B7 GPL-3.0 \u00B7 Built with Docusaurus`
		},
		tableOfContents: {
			minHeadingLevel: 2,
			maxHeadingLevel: 3
		},
		prism: {
			theme: prismThemes.oneLight,
			darkTheme: prismThemes.oneDark,
			additionalLanguages: [
				'bash',
				'docker',
				'json',
				'yaml',
				'toml',
				'nginx',
				'ini',
				'diff'
			]
		}
	} satisfies Preset.ThemeConfig
};

export default config;
