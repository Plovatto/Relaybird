const nonRuntime = [
  '\\.(test|spec)\\.[cm]?[jt]sx?$',
  '^apps/web/(e2e|test-utils)/',
  '^packages/[^/]+/test/',
  '(^|/)vitest\\.(config|setup)\\.[cm]?[jt]s$',
  '(^|/)(playwright|eslint|postcss)\\.config\\.[cm]?[jt]s$',
  '^packages/[^/]+/scripts/',
  '^apps/web/open-next\\.config\\.ts$',
];

module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular imports make the load order fragile and hide the real layering.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'error',
      comment: 'A file nothing imports is dead code, unless it is an entry point listed here.',
      from: {
        orphan: true,
        pathNot: [
          ...nonRuntime,
          '\\.d\\.[cm]?ts$',
          '^apps/web/app/.*/(page|layout|route|not-found|error|loading|template|default)\\.tsx?$',
          '^apps/web/app/(page|layout|route|not-found|error|loading|template|default)\\.tsx?$',
          '^apps/web/(proxy|next\\.config)\\.ts$',
          '^apps/web/i18n/request\\.ts$',
          '^packages/[^/]+/src/index\\.ts$',
          '^packages/embed/src/preview\\.tsx$',
          '^apps/web/messages/.*\\.json$',
        ],
      },
      to: {},
    },
    {
      name: 'not-to-dev-dep',
      severity: 'error',
      comment: 'Runtime code must not import a package that is only a devDependency.',
      from: { path: '^(apps|packages)/', pathNot: nonRuntime },
      to: { dependencyTypes: ['npm-dev'], dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'packages-not-to-web',
      severity: 'error',
      comment: 'Shared packages are built before the web app and must never import from it.',
      from: { path: '^packages/' },
      to: { path: '^apps/web/' },
    },
    {
      name: 'components-not-to-app',
      severity: 'error',
      comment: 'Components are reusable building blocks; route files compose them, never the reverse.',
      from: { path: '^apps/web/components/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^apps/web/app/' },
    },
    {
      name: 'lib-not-to-components',
      severity: 'error',
      comment: 'Lib holds framework-free logic and API access and must not depend on UI components.',
      from: { path: '^apps/web/lib/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^apps/web/components/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: {
      path: '^(apps|packages)/[^/]+/(\\.next|\\.open-next|\\.wrangler|dist|coverage|public)/',
    },
    tsPreCompilationDeps: true,
    combinedDependencies: true,
    tsConfig: { fileName: 'apps/web/tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types'],
    },
  },
};
