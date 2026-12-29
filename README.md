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

Open it, start drawing, and share your diagram when you are happy with it.

## What you get

<table width="100%">
  <thead>
    <tr>
      <th width="20%" align="left">Area</th>
      <th width="80%" align="left">What it offers</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Icons</td>
      <td>Generic nodes plus icons for AWS, Google Cloud, Azure, <code>kubernetes</code>, databases, messaging, <code>devops</code> tools and AI tools</td>
    </tr>
    <tr>
      <td>Shapes</td>
      <td>Class diagram nodes with visibility, <code>static</code> and <code>abstract</code> marks, and table nodes with keys, indexes and relations</td>
    </tr>
    <tr>
      <td>Connections</td>
      <td>Smooth or elbow lines with labels, colors, line styles, arrowheads and moving flow</td>
    </tr>
    <tr>
      <td>Arranging</td>
      <td>Alignment guides, snap to grid, groups, layers, locking and one click auto layout</td>
    </tr>
    <tr>
      <td>Templates</td>
      <td>Starter diagrams for microservices, AWS and Google Cloud that you can copy and edit</td>
    </tr>
    <tr>
      <td>Your work</td>
      <td>Many diagrams in one place, with automatic saving, undo and redo</td>
    </tr>
    <tr>
      <td>Sharing</td>
      <td>Save as <code>png</code>, <code>svg</code>, <code>pdf</code> or the <code>.arko</code> file format, and copy a selection as an image</td>
    </tr>
    <tr>
      <td>Comfort</td>
      <td>A light and dark theme, plus keyboard shortcuts</td>
    </tr>
  </tbody>
</table>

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

### Configuration

Click any node or line to edit it in the **Configuration** panel, including its label, description, layout, shape, color, icon, border and text style.

### Tidy up

A few small steps keep a busy diagram easy to read.

- Select several nodes and press `Ctrl+G` to group them.
- Use the **Auto layout** button in the top bar to arrange the whole diagram. Choose a direction and spacing from the menu next to it.
- Turn on **Snap to grid** from the toolbar to line things up as you drag.

Together they turn a rough sketch into a clean picture.

### Export and share

Use **Export** in the top bar to get a `png`, `svg` or `pdf`. Choose **Arko file** to save the diagram as a `.arko` file, and use **Import** to open it again, on this or any other computer.

### Work with an ai agent

Arko can read a short `.arko` file that an agent writes for you. The agent only says what the parts are and how they connect. Arko places every node, sizes every group and routes every line, so the result is tidy without any coordinates.

1. Give your agent the skill or the mcp server below. Both carry the guide and the list of every icon Arko knows.
2. Ask in plain words, for example "draw a three tier web app on aws with a database and a cache", or share an image of a diagram.
3. Save the file the agent gives you and use **Import**.

If the file has a mistake, Arko lists every problem with a hint, such as the closest icon name. Send the message back to the agent and it can fix the file.

The same guide lives in the repository as a skill, in `skills/arko`, and is available from the app at `/agent.md`.

#### Add the skill

Copy the skill into the skills folder of your agent. This one is for claude code.

```bash
cp -r skills/arko ~/.claude/skills/arko
```

#### Add the mcp server

Arko serves an mcp server at `/api/mcp`. Add it to claude code with this command, and give other agents such as cursor the same address in their mcp settings.

```bash
claude mcp add --transport http arko https://arko.tbin.com/api/mcp
```

The agent reads the guide, finds icons with `arko_icons`, fixes its file with `arko_check` and finishes with `arko_create`. It then hands you a link that opens the diagram in Arko, so there is no file to import. To change a diagram later it reads it back with `arko_read`, edits it and creates it again. More details are in [docs/mcp.md](docs/mcp.md).

### Shortcuts

Use `Cmd` instead of `Ctrl` on a Mac.

<table width="100%">
  <thead>
    <tr>
      <th width="50%" align="left">Shortcut</th>
      <th width="50%" align="left">What it does</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>Ctrl+Z</code></td>
      <td>Undo</td>
    </tr>
    <tr>
      <td><code>Ctrl+Shift+Z</code> / <code>Ctrl+Y</code></td>
      <td>Step forward again</td>
    </tr>
    <tr>
      <td><code>Ctrl+D</code></td>
      <td>Make a copy of the selection</td>
    </tr>
    <tr>
      <td><code>Ctrl+A</code></td>
      <td>Select everything</td>
    </tr>
    <tr>
      <td><code>Ctrl+G</code></td>
      <td>Group the selection</td>
    </tr>
    <tr>
      <td><code>Ctrl+Shift+G</code></td>
      <td>Ungroup</td>
    </tr>
    <tr>
      <td><code>Ctrl+Shift+L</code></td>
      <td>Switch the lock on or off</td>
    </tr>
    <tr>
      <td><code>Ctrl+]</code> / <code>Ctrl+[</code></td>
      <td>Move up or down one layer</td>
    </tr>
    <tr>
      <td><code>Delete</code> / <code>Backspace</code></td>
      <td>Take out the selection</td>
    </tr>
  </tbody>
</table>

## Start with `docker`

```bash
docker compose up -d --build
```

Arko is now running at <http://localhost:3000>. Stop it with `docker compose down`.

To use another address or port, copy `.env.example` to `.env` and edit it before you start.

```
APP_URL=https://arko.tbin.com
ARKO_PORT=3000
```

## Configuration

<table width="100%">
  <thead>
    <tr>
      <th width="18%" align="left">Variable</th>
      <th width="12%" align="left">Must set</th>
      <th width="70%" align="left">Meaning</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>APP_URL</code></td>
      <td>yes</td>
      <td>The public address of your site, with <code>https://</code>. Sets the links, sitemap and social preview image.</td>
    </tr>
    <tr>
      <td><code>ARKO_PORT</code></td>
      <td>no</td>
      <td>The port that <code>docker compose</code> opens on your machine, with <code>3000</code> as the standard value.</td>
    </tr>
  </tbody>
</table>

## Working

<table width="100%">
  <thead>
    <tr>
      <th width="30%" align="left">Command</th>
      <th width="70%" align="left">What it does</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>npm run dev</code></td>
      <td>Starts the development server</td>
    </tr>
    <tr>
      <td><code>npm run build</code></td>
      <td>Makes a production build</td>
    </tr>
    <tr>
      <td><code>npm run check</code></td>
      <td>Checks formatting, lint, types and runs the unit tests</td>
    </tr>
    <tr>
      <td><code>npm run test</code></td>
      <td>Starts the unit tests</td>
    </tr>
    <tr>
      <td><code>npm run test:e2e</code></td>
      <td>Starts the browser tests with <code>playwright</code></td>
    </tr>
  </tbody>
</table>

Arko is built with `next.js`, `react`, TypeScript, Tailwind CSS, `react flow`, Zustand and `dexie`.

## Storage

Everything you draw lives in your browser, in `indexeddb` storage. Every browser and every address keeps its own data, so clearing site data removes your diagrams. Export an `.arko` file to keep a backup or to move a diagram to another computer.

## Terms of use

Arko is open source under the MIT license. See [the license file](LICENSE).
