---
title: Larakit documentation
description: Admin panels for Laravel, described in your project's language.
---

# Larakit documentation

Larakit gives a Laravel app an admin panel. You describe tables, forms, actions and dashboards in code, and Larakit
serves them with a polished React UI that is built into the package. Every example shows Go first and Rust second.

Try the [live demo](https://demo.larakit.com) to see what you are building.

## Getting started

- [Introduction](getting-started/introduction.md): what Larakit is and how it works.
- [Installation](getting-started/installation.md): add a panel to a Laravel Go or Laravel Rust project.
- [Your first screen](getting-started/first-screen.md): a list of posts with search, a form and an action.

## The panel

- [Configuration](panel/configuration.md): name, address, access, sign-in, logo and the signed-in user.
- [Navigation](panel/navigation.md): groups, icons and the order of the menu.
- [Themes and layout](panel/themes-and-layout.md): colors, fonts, dark mode, a menu on top, where forms open.
- [Localization](panel/localization.md): all 64 built-in languages, RTL, vendor publishing and custom overrides.
- [Custom pages](panel/pages.md): a page of your own inside the panel.

## Resources

- [Resources](resources/overview.md): one screen for one model, and what it allows.
- [Tables](resources/tables.md): sorting, search, pages, empty states and the view page.
- [Columns](resources/columns.md): every kind of column and how to format it.
- [Filters](resources/filters.md): selects, dates, yes/no and filters of your own.
- [Forms](resources/forms.md): sections, tabs, grids and rules that run on the server.
- [Fields](resources/fields.md): every kind of field and its options.
- [Selects and relations](resources/selects-and-relations.md): choices, searching, many-to-many and "create new".
- [File uploads](resources/uploads.md): files and images, where they are kept and how big they may be.
- [Actions](resources/actions.md): buttons for one record, for many, or above the table.

## More

- [Dashboards](dashboards.md): stats, charts, lists and the date filter.
- [Permissions](permissions.md): who may see and change what, and roles in the database.
- [Plugins](plugins.md): columns, fields, widgets, pages and themes in one package.
- [Large tables](performance.md): keep a table of a million records fast.
- [Security](security.md): what Larakit does for you, and what is left to you.
- [The command line](cli.md): every `npx larakit` command.
- [The protocol](../protocol/README.md): the JSON the UI speaks, for plugins and new languages.
