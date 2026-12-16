<div align="center">

# Arko

**Sketch software architecture and system diagrams right in your browser.**

Works without an account, a server or any setup. Just drag, link and export.

[![MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![next.js](https://img.shields.io/badge/next.js-16-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)](https://www.typescriptlang.org)

</div>

![Arko editor showing an AWS web application diagram](docs/images/editor-light.png)

## Why Arko

Most diagram tools are either too generic or too heavy. Arko is made for the diagrams engineers draw every day, such as services, databases, queues, cloud setups, classes and tables.

- **Your data stays with you.** Everything you draw lives in your own browser storage, and nothing leaves your machine.
- **Made for architecture.** A large icon set, from generic building blocks to AWS, Google Cloud, Azure, `kubernetes`, databases and `devops` tools.
- **Quick to use.** Add an icon, link it, and let auto layout tidy the rest.
- **Easy to share.** Save as `png`, `svg` or `pdf`, or keep a file you can open again later.

## What you get

| Area        | What it offers                                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| Icons       | Generic nodes plus icons for AWS, Google Cloud, Azure, `kubernetes`, databases, messaging, `devops` tools and AI tools |
| Shapes      | Class diagram nodes with visibility, `static` and `abstract` marks, and table nodes with keys, indexes and relations   |
| Connections | Smooth or elbow lines with labels, colors, line styles, arrowheads and moving flow                                     |
| Arranging   | Alignment guides, snap to grid, groups, layers, locking and one click auto layout                                      |
| Templates   | Starter diagrams for microservices, AWS and Google Cloud that you can copy and edit                                    |
| Your work   | Many diagrams in one place, with automatic saving, undo and redo                                                       |
| Sharing     | Save as `png`, `svg`, `pdf` or the `.arko` file format, and copy a selection as an image                               |
| Comfort     | A light and dark theme, plus keyboard shortcuts                                                                        |

<p align="center">
  <img src="docs/images/editor-dark.png" alt="Arko in dark mode showing a Google Cloud diagram" width="49%">
  <img src="docs/images/inspector.png" alt="Arko editing a node in the configuration panel" width="49%">
</p>

## Quick start

You need `node.js` 26.13 or newer.

```bash
git clone https://github.com/tbinhub/arko.git
cd arko
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000> and click **Create canvas**.

## How to use Arko

### Create a diagram

Click **Create canvas** on the home page for a blank diagram, or choose a template under **Explore templates** and press **Use template**.

![Arko home page](docs/images/home.png)

### Add components

Open the library panel on the left. Take an icon from it and drop it on the canvas, or click the icon to place it in the middle. Search by name with the search box.

### Connect them

Hover over a node and pull from one of its connection points to another node. A line appears, and you can change its style in the configuration panel on the right. With table nodes, you can link one column to another, and Arko draws the relation for you.

### Customize

Click any node or line to edit it in the **Configuration** panel, including its label, description, layout, shape, color, icon, border and text style.

### Tidy up

- Select several nodes and press `Ctrl+G` to group them.
- Use the **Auto layout** button in the top bar to arrange the whole diagram. Choose a direction and spacing from the menu next to it.
- Turn on **Snap to grid** from the toolbar to line things up as you drag.

### Export and share

Use **Export** in the top bar to get a `png`, `svg` or `pdf`. Choose **Arko file** to save the diagram as a `.arko` file, and use **Import** to open it again, on this or any other computer.

### Shortcuts

Use `Cmd` instead of `Ctrl` on a Mac.

| Shortcut                  | What it does                 |
| ------------------------- | ---------------------------- |
| `Ctrl+Z`                  | Undo                         |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Step forward again           |
| `Ctrl+D`                  | Make a copy of the selection |
| `Ctrl+A`                  | Select everything            |
| `Ctrl+G`                  | Group the selection          |
| `Ctrl+Shift+G`            | Ungroup                      |
| `Ctrl+Shift+L`            | Switch the lock on or off    |
| `Ctrl+]` / `Ctrl+[`       | Move up or down one layer    |
| `Delete` / `Backspace`    | Take out the selection       |

## Start with `docker`

```bash
docker compose up -d --build
```

Arko is now running at <http://localhost:3000>. Stop it with `docker compose down`.

To use another address or port, copy `.env.example` to `.env` and edit it before you start.

```
APP_URL=https://arko.example.com
ARKO_PORT=3000
```

## Configuration

| Variable    | Must set | Meaning                                                                                             |
| ----------- | -------- | --------------------------------------------------------------------------------------------------- |
| `APP_URL`   | yes      | The public address of your site, with `https://`. Sets the links, sitemap and social preview image. |
| `ARKO_PORT` | no       | The port that `docker compose` opens on your machine, with `3000` as the standard value.            |

## Working on the code

| Command            | What it does                                           |
| ------------------ | ------------------------------------------------------ |
| `npm run dev`      | Starts the development server                          |
| `npm run build`    | Makes a production build                               |
| `npm run check`    | Checks formatting, lint, types and runs the unit tests |
| `npm run test`     | Starts the unit tests                                  |
| `npm run test:e2e` | Starts the browser tests with `playwright`             |

Arko is built with `next.js`, `react`, TypeScript, Tailwind CSS, `react flow`, Zustand and `dexie`.

## Storage

Everything you draw lives in your browser, in `indexeddb` storage. Every browser and every address keeps its own data, so clearing site data removes your diagrams. Export an `.arko` file to keep a backup or to move a diagram to another computer.

## Terms of use

Arko is open source under the MIT license. See [the license file](LICENSE).
