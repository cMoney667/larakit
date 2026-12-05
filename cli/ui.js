import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export const PARTS = [
  ['Layout & Chrome', [
    ['nav', 'Sidebar / topbar navigation menu'],
    ['topbar', 'Top navigation bar wrapper'],
    ['tenantSwitcher', 'Multi-tenant workspace switcher'],
    ['header', 'Page & resource toolbar header'],
    ['breadcrumb', 'Record page breadcrumb trail'],
  ]],
  ['Data Display', [
    ['table', 'Resource data table'],
    ['cell', 'Individual table cell renderer'],
    ['badge', 'Status & filter chip badge'],
    ['empty', 'Empty table placeholder'],
    ['pagination', 'Table page controls & per-page selector'],
    ['filters', 'Filter menu trigger & popover'],
  ]],
  ['Forms & Controls', [
    ['form', 'Form fields layout container'],
    ['field', 'Individual form field wrapper (label, help, errors)'],
    ['button', 'All panel & action buttons'],
    ['section', 'Section and fieldset card containers'],
    ['tabs', 'Form tab navigation & panels'],
    ['modal', 'Dialogs, drawers, and confirm modals'],
  ]],
  ['Dashboard & Feedback', [
    ['dashboard', 'Dashboard widget grid'],
    ['widget', 'Dashboard widget card wrapper'],
    ['stat', 'Individual stat metric block'],
    ['toast', 'Notification toast banner'],
    ['loading', 'Delayed loading skeletons'],
  ]],
];

const ALL_PARTS = PARTS.flatMap(([, items]) => items.map(([name]) => name));

export function listParts() {
  console.log(`${ALL_PARTS.length} overridable UI components:\n`);
  for (const [group, items] of PARTS) {
    console.log(`  ${group}:`);
    for (const [name, desc] of items) {
      console.log(`    ${name.padEnd(16)} ${desc}`);
    }
    console.log('');
  }
}

export function publishParts(cwd, requested, { dir, all, lang, force } = {}) {
  const chosen = all ? ALL_PARTS : requested;
  if (!chosen.length) {
    throw new Error('Specify component names (such as "larakit ui publish button badge") or pass --all.');
  }
  for (const name of chosen) {
    if (!ALL_PARTS.includes(name)) {
      throw new Error(`Unknown component "${name}". Run "larakit ui list" to see all ${ALL_PARTS.length} components.`);
    }
  }
  const unique = [...new Set(chosen)];
  const outDir = resolve(cwd, dir || 'panel-ui');
  if (existsSync(join(outDir, 'larakit.json')) && !force) {
    throw new Error(`${relative(cwd, outDir) || outDir}/larakit.json already exists (pass --force to overwrite).`);
  }

  const langs = lang
    ? lang.split(',').map((s) => s.trim()).filter(Boolean)
    : [
        ...(existsSync(join(cwd, 'go.mod')) ? ['go'] : []),
        ...(existsSync(join(cwd, 'Cargo.toml')) ? ['rust'] : []),
      ];
  if (!langs.length) langs.push('go');
  for (const l of langs) {
    if (l !== 'go' && l !== 'rust') throw new Error(`Unsupported --lang "${l}" (use go or rust).`);
  }

  mkdirSync(join(outDir, 'assets'), { recursive: true });
  writeFileSync(
    join(outDir, 'larakit.json'),
    JSON.stringify(
      {
        $schema: 'https://raw.githubusercontent.com/larakitdev/larakit/main/protocol/plugin.schema.json',
        id: 'panel-ui',
        name: 'Custom UI Overrides',
        version: '0.1.0',
        protocol: 1,
        languages: langs,
        script: 'components.js',
        style: 'overrides.css',
        replaces: unique,
      },
      null,
      2,
    ) + '\n',
  );

  const blocks = unique.map((part) => `  // Customize or wrap "${part}" — props vary by component (see docs/plugins.md).
  replace('${part}', ({ Default, ...props }) => {
    return h(Default, props);
  });`).join('\n\n');

  writeFileSync(
    join(outDir, 'assets', 'components.js'),
    `// Local component overrides for Larakit (${unique.length} replaced part${unique.length === 1 ? '' : 's'}).
// Works in Go & Rust panels without an extra build step.

export default ({ React, replace }) => {
  const h = React.createElement;

${blocks}
};
`,
  );

  writeFileSync(
    join(outDir, 'assets', 'overrides.css'),
    `/* Custom component styles bundled with panel-ui */\n`,
  );

  if (langs.includes('go')) {
    writeFileSync(
      join(outDir, 'ui.go'),
      `package panelui

import (
\t"embed"
\t"io/fs"

\tlarakit "github.com/larakitdev/larakit-go"
)

//go:embed larakit.json assets
var files embed.FS

// Plugin registers your local UI component overrides on a Larakit panel.
func Plugin() *larakit.Plugin {
\tmanifest, _ := files.ReadFile("larakit.json")
\tassets, _ := fs.Sub(files, "assets")
\treturn &larakit.Plugin{
\t\tManifest: manifest,
\t\tFiles:    assets,
\t}
}
`,
    );
  }

  if (langs.includes('rust')) {
    writeFileSync(
      join(outDir, 'mod.rs'),
      `use larakit::Plugin;
use laravel::embed;

pub fn plugin() -> Plugin {
    Plugin::new(include_str!("larakit.json"))
        .files(embed!("panel-ui/assets"))
}
`,
    );
  }

  const rel = relative(cwd, outDir) || '.';
  console.log(`Published UI overrides (${unique.join(', ')}) to ${rel}/`);
  if (langs.includes('go')) console.log(`  Go:   attach panelui.Plugin() to Panel.Plugins`);
  if (langs.includes('rust')) console.log(`  Rust: attach panel_ui::plugin() with .plugin(...)`);
}
