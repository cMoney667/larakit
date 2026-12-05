#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { create } from './create.js';
import { test } from './check.js';
import { apply, planInstall, planRolesInstall, planRolesRemove, questions } from './install.js';
import { listLocales, publishLocales } from './lang.js';

const help = `larakit install [--path /admin] [--roles | --no-roles] [--super id,id] [--no-screen] [--lang go|rust] [--local path] [--yes]
    Adds an admin panel to the Laravel Go or Rust project in this directory. It asks what it needs,
    shows the files it will change and asks before changing them. --yes changes them without asking.
    --roles keeps roles and permissions in the database. --super names the users who may do everything.
    The panel gets a Roles screen to change them without code, unless you add --no-screen.

larakit roles install [--super id,id] [--no-screen] [--yes]
larakit roles remove [--yes]
    Turns roles on or off in a panel made by larakit install. Removing them keeps their tables and rows.

larakit lang list
larakit lang publish [locale...] [--all] [--dir lang/vendor/larakit] [--force]
    Lists the 64 built-in languages or copies editable <locale>.json files into your app to override strings.

larakit plugin new <id> [--lang go,rust] [--module github.com/you/larakit-id] [--local path]
    Creates a plugin in the directory larakit-<id>.
    --local uses a Larakit checkout on this computer in place of the published packages.

larakit plugin test [directory] [--skip go,rust,browser]
    Tests a plugin, also in a Chrome, Chromium or Edge on this computer (or the one in LARAKIT_BROWSER).
    This runs the plugin's code, so test only code you trust.`;

try {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    lang: { type: 'string' }, module: { type: 'string' }, local: { type: 'string' }, skip: { type: 'string' },
    path: { type: 'string' }, roles: { type: 'boolean' }, 'no-roles': { type: 'boolean' }, 'no-screen': { type: 'boolean' }, super: { type: 'string' },
    dir: { type: 'string' }, all: { type: 'boolean' }, force: { type: 'boolean' },
    yes: { type: 'boolean', short: 'y' }, help: { type: 'boolean', short: 'h' } } });
  const [group, command, target, ...rest] = positionals;
  const allowed = group === 'install' ? ['lang', 'path', 'roles', 'no-roles', 'no-screen', 'super', 'local', 'yes']
    : group === 'roles' ? (command === 'install' ? ['lang', 'super', 'no-screen', 'yes'] : ['lang', 'yes'])
    : group === 'lang' ? (command === 'publish' ? ['dir', 'all', 'force'] : [])
    : command === 'new' ? ['lang', 'module', 'local'] : ['skip'];
  const foreign = Object.keys(values).find((v) => v !== 'help' && !allowed.includes(v));
  const dir = process.cwd();
  if (values.help || !group) console.log(help);
  else if (foreign || values.roles && values['no-roles']) throw new Error('Unknown command or option.\n\n' + help);
  else if (group === 'install' && !command) {
    const options = await questions(values, { install: true });
    process.exitCode = await apply(dir, withWarning(planInstall(dir, options), options), values);
  } else if (group === 'roles' && command === 'install' && !target) {
    const options = await questions(values, { install: false });
    process.exitCode = await apply(dir, withWarning(planRolesInstall(dir, options), { ...options, roles: true }), values);
  } else if (group === 'roles' && command === 'remove' && !target) process.exitCode = await apply(dir, planRolesRemove(dir, values), values);
  else if (group === 'lang' && command === 'list' && !target) listLocales();
  else if (group === 'lang' && command === 'publish') publishLocales(dir, positionals.slice(2), values);
  else if (group !== 'plugin' || rest.length) throw new Error('Unknown command or option.\n\n' + help);
  else if (command === 'new' && target) console.log(create(target, values));
  else if (command === 'test') process.exitCode = await test(target ?? '.', values.skip);
  else throw new Error('Unknown command.\n\n' + help);
} catch (e) {
  if (e.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') e.message += '\n\n' + help;
  console.error(e.message);
  process.exitCode = 2;
}

/** Roles without a super admin give an empty panel to everyone, so say so. */
function withWarning(plan, options) {
  if (options.roles && !options.superAdmins?.length && !plan.already && plan.changes.length) {
    plan.after = 'Nobody is a super admin yet, so the panel is empty for everyone. Add a user id to the super admins in the panel file, or run larakit roles install --super <id> after larakit roles remove.';
  }
  return plan;
}
