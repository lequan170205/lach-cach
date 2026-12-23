/** Enforces the direction of dependencies. See docs/adr/0001. */
module.exports = {
  forbidden: [
    {
      name: 'domain-stays-pure',
      comment: 'Domain code imports nothing but domain code.',
      severity: 'error',
      from: { path: '/domain/', pathNot: '\\.spec\\.ts$' },
      to: { pathNot: '/domain/' },
    },
    {
      name: 'application-knows-no-details',
      comment:
        'Use cases and ports see the domain and the contracts, never frameworks, the database or HTTP.',
      severity: 'error',
      from: {
        path: '^src/modules/[^/]+/application/',
        pathNot: '\\.spec\\.ts$',
      },
      to: { pathNot: '/(domain|application)/|contracts' },
    },
    {
      name: 'presentation-skips-no-layer',
      comment:
        'Controllers talk to the application layer, not to the database.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/presentation/' },
      to: { path: '/infrastructure/|^src/database/' },
    },
    {
      name: 'modules-use-ports',
      comment:
        'Code in a module may only reach another module through its application layer.',
      severity: 'error',
      from: {
        path: '^src/modules/([^/]+)/',
        pathNot: '^src/modules/[^/]+/[^/]+\\.module\\.ts$',
      },
      to: {
        path: '^src/modules/([^/]+)/',
        pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/application/'],
      },
    },
    {
      name: 'wiring-uses-public-parts',
      comment:
        'A *.module.ts file wires things up, so it may also import the *.module.ts of another module.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/[^/]+\\.module\\.ts$' },
      to: {
        path: '^src/modules/([^/]+)/',
        pathNot: [
          '^src/modules/$1/',
          '^src/modules/[^/]+/application/',
          '^src/modules/[^/]+/[^/]+\\.module\\.ts$',
        ],
      },
    },
    {
      name: 'no-cycles',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['types', 'import', 'node', 'default'],
    },
  },
};
