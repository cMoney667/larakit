import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createView, emerald, gray } from './view.js';

const TARGETS = {
  agents: '.agents/skills',
  claude: '.claude/skills',
  cursor: '.cursor/skills',
};

/** Parses YAML frontmatter fields (name, description) from a SKILL.md string. */
export function parseFrontmatter(content) {
  const match = String(content ?? '').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return {};
  const data = {};
  const lines = match[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    let val = raw.trim();
    if (val === '|' || val === '>') {
      const block = [];
      while (i + 1 < lines.length && /^[ \t]+/.test(lines[i + 1])) {
        block.push(lines[++i].trim());
      }
      val = block.join(' ');
    } else if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    data[key] = val;
  }
  return data;
}

/** Resolves the bundled skills directory, falling back to ../skills in the source checkout. */
export function resolveSkillsDir(sourceDir) {
  if (sourceDir) {
    const custom = resolve(sourceDir);
    if (!existsSync(custom)) throw new Error(`Skills directory not found: ${custom}`);
    return custom;
  }
  if (process.env.LARAKIT_SKILLS_DIR) {
    const envDir = resolve(process.env.LARAKIT_SKILLS_DIR);
    if (!existsSync(envDir)) throw new Error(`Skills directory not found: ${envDir}`);
    return envDir;
  }
  const bundled = join(import.meta.dirname, 'skills');
  if (existsSync(bundled)) return bundled;
  const repo = join(import.meta.dirname, '..', 'skills');
  if (existsSync(repo)) return repo;
  throw new Error('No bundled skills directory found.');
}

function discoverSkills(skillsDir) {
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(skillsDir, e.name, 'SKILL.md')))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => {
      const dir = join(skillsDir, e.name);
      const fm = parseFrontmatter(readFileSync(join(dir, 'SKILL.md'), 'utf8'));
      return { id: e.name, name: fm.name || e.name, description: fm.description || '', dir };
    });
}

/** Lists available bundled Larakit skills and their frontmatter descriptions. */
export function listSkills({ sourceDir } = {}) {
  const skillsDir = resolveSkillsDir(sourceDir);
  const skills = discoverSkills(skillsDir);
  const view = createView();
  view.intro('AI Skills', 'Teach Codex, Antigravity, Claude & Cursor Larakit');
  if (!skills.length) {
    view.warn('No skills found.');
    return;
  }
  console.log(`${skills.length} available Larakit skill${skills.length === 1 ? '' : 's'}:\n`);
  for (const skill of skills) {
    console.log(`  ${emerald(skill.id.padEnd(28))} ${gray(skill.description || skill.name)}`);
  }
  console.log('');
  view.box('Install into your app', [
    `${emerald('$')} npx larakit skills install              ${gray('# .agents/skills')}`,
    `${emerald('$')} npx larakit skills install --target all ${gray('# agents, claude & cursor')}`,
  ], { tone: 'success', icon: '◆' });
}

/** Copies bundled skills to .agents/skills, .claude/skills, .cursor/skills, or a custom --dir. */
export function installSkills(cwd, { dir, target, force, sourceDir } = {}) {
  if (dir && target) {
    throw new Error('Use either --dir or --target, not both.');
  }
  let destinations;
  if (dir) {
    destinations = [resolve(cwd, dir)];
  } else {
    const mode = target || 'agents';
    if (mode === 'all') {
      destinations = Object.values(TARGETS).map((rel) => resolve(cwd, rel));
    } else if (TARGETS[mode]) {
      destinations = [resolve(cwd, TARGETS[mode])];
    } else {
      throw new Error(`Unknown --target "${mode}". Use agents, claude, cursor, or all.`);
    }
  }

  const skillsDir = resolveSkillsDir(sourceDir);
  const skills = discoverSkills(skillsDir);
  if (!skills.length) {
    throw new Error(`No skills found in ${skillsDir}.`);
  }

  const view = createView();
  view.intro('Install AI Skills', `${skills.length} bundled skills`);
  let created = 0;
  let skipped = 0;
  for (const destRoot of destinations) {
    mkdirSync(destRoot, { recursive: true });
    for (const skill of skills) {
      const destSkill = join(destRoot, skill.id);
      if (existsSync(destSkill)) {
        if (!force) {
          skipped++;
          continue;
        }
        rmSync(destSkill, { recursive: true, force: true });
      }
      cpSync(skill.dir, destSkill, { recursive: true });
      created++;
    }
  }

  const destLabels = destinations.map((d) => (relative(cwd, d) || '.').replaceAll('\\', '/')).join(', ');
  view.done(`Installed ${created} skill${created === 1 ? '' : 's'} to ${destLabels} (skipped ${skipped} existing${skipped && !force ? '; pass --force to overwrite' : ''}).`);
  view.outro('AI assistants (Codex, Antigravity, Claude, Cursor) will load them automatically.');
  return { created, skipped, destinations };
}
