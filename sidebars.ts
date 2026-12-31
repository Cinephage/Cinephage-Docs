import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

/**
 * Explicit sidebar. Order here is the order on the site; slugs stay stable even
 * when a page moves between sections, so a URL a user bookmarked keeps working.
 */
const sidebars: SidebarsConfig = {
	docsSidebar: [
		{ type: 'doc', id: 'overview', label: 'Overview' },
		{
			type: 'category',
			label: 'Getting started',
			link: { type: 'doc', id: 'getting-started/index' },
			items: [
				'getting-started/requirements',
				'getting-started/installation/one-command',
				'getting-started/installation/docker',
				'getting-started/installation/proxmox',
				'getting-started/installation/unraid',
				'getting-started/installation/synology',
				'getting-started/installation/bare-metal',
				'getting-started/first-run',
				'getting-started/adding-media',
				'getting-started/interface',
				'getting-started/installation/updating'
			]
		},
		{
			type: 'category',
			label: 'Libraries & content',
			link: { type: 'doc', id: 'libraries/index' },
			items: [
				'libraries/movies',
				'libraries/tv',
				'libraries/music',
				'libraries/discover',
				'libraries/smart-lists',
				'libraries/requests',
				'libraries/calendar',
				'libraries/activity',
				'libraries/unmatched',
				'libraries/cleanup',
				'libraries/import-existing'
			]
		},
		{
			type: 'category',
			label: 'Integrations',
			link: { type: 'doc', id: 'integrations/index' },
			items: [
				'integrations/indexers',
				{
					type: 'category',
					label: 'Download clients',
					link: { type: 'doc', id: 'integrations/download-clients/index' },
					items: [
						'integrations/download-clients/qbittorrent',
						'integrations/download-clients/transmission',
						'integrations/download-clients/deluge',
						'integrations/download-clients/rtorrent',
						'integrations/download-clients/sabnzbd',
						'integrations/download-clients/nzbget',
						'integrations/download-clients/others'
					]
				},
				'integrations/media-servers',
				'integrations/subtitles',
				'integrations/notifications',
				'integrations/metadata',
				'integrations/captcha',
				'integrations/streaming'
			]
		},
		{
			type: 'category',
			label: 'Quality & files',
			link: { type: 'doc', id: 'quality/index' },
			items: [
				'quality/quality-profiles',
				'quality/custom-formats',
				'quality/scoring',
				'quality/delay-profiles',
				'quality/blocklist',
				'quality/naming',
				'quality/file-management'
			]
		},
		{
			type: 'category',
			label: 'Live TV',
			link: { type: 'doc', id: 'live-tv/index' },
			items: [
				'live-tv/accounts',
				'live-tv/channels',
				'live-tv/epg',
				'live-tv/recordings',
				'live-tv/exports'
			]
		},
		{
			type: 'category',
			label: 'System',
			link: { type: 'doc', id: 'system/index' },
			items: [
				'system/settings',
				'system/telemetry',
				'system/users-and-auth',
				'system/tasks-and-logs',
				'system/backup-restore',
				'system/performance',
				'system/migration',
				'system/troubleshooting'
			]
		},
		{
			type: 'category',
			label: 'Reference',
			link: { type: 'doc', id: 'reference/index' },
			items: [
				'reference/environment-variables',
				{
					type: 'category',
					label: 'HTTP API',
					link: { type: 'doc', id: 'reference/api/index' },
					items: [
						'reference/api/authentication',
						'reference/api/rate-limiting',
						{ type: 'link', label: 'Endpoint reference', href: '/api' }
					]
				},
				{
					type: 'category',
					label: 'YAML formats',
					items: [
						'reference/yaml/indexer-definitions',
						'reference/yaml/naming-tokens'
					]
				},
				{
					type: 'category',
					label: 'Database',
					items: [
						'reference/database/schema-overview',
						'reference/database/table-reference'
					]
				}
			]
		},
		{
			type: 'category',
			label: 'Explanation',
			link: { type: 'doc', id: 'explanation/index' },
			items: [
				'explanation/architecture',
				'explanation/concepts',
				'explanation/search-system',
				'explanation/quality-scoring',
				'explanation/workers-and-tasks',
				'explanation/design-decisions'
			]
		},
		{
			type: 'category',
			label: 'Help & support',
			link: { type: 'doc', id: 'support/index' },
			items: [
				{
					type: 'category',
					label: 'FAQ',
					link: { type: 'doc', id: 'support/faq/index' },
					items: [
						'support/faq/general',
						'support/faq/installation',
						'support/faq/configuration',
						'support/faq/library',
						'support/faq/downloading',
						'support/faq/streaming',
						'support/faq/troubleshooting'
					]
				},
				'support/releases',
				'support/changelog',
				'support/roadmap',
				'support/getting-help'
			]
		}
	],
	// Rendered on the generated API pages only (front matter sets
	// `displayed_sidebar: apiSidebar`): the docs sidebar keeps the guides.
	apiSidebar: [
		{ type: 'doc', id: 'reference/api/reference', label: 'Overview' },
		{
			type: 'category',
			label: 'Guides',
			items: [
				{ type: 'link', label: 'HTTP API', href: '/reference/api' },
				{ type: 'link', label: 'Authentication', href: '/reference/api/authentication' },
				{ type: 'link', label: 'Rate limits', href: '/reference/api/rate-limiting' }
			]
		},
		{ type: 'autogenerated', dirName: 'reference/api/groups' }
	]
};

export default sidebars;
