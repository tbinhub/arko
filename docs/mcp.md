# Arko MCP server

Arko exposes a Model Context Protocol server so any agent can draw diagrams in Arko. The agent does the thinking. Arko checks the spec, lays the diagram out and returns a link that opens it.

The server is stateless and runs inside the app at `/api/mcp` over streamable HTTP. Nothing is stored on the server, and the diagram travels in the part of the link after the hash.

## Connect an agent

Claude Code

```
claude mcp add --transport http arko https://arko.tbin.com/api/mcp
```

Cursor, VS Code and other clients that read `mcp.json`

```json
{
    "mcpServers": {
        "arko": { "url": "https://arko.tbin.com/api/mcp" }
    }
}
```

Clients that only speak stdio can use a bridge such as `npx mcp-remote https://arko.tbin.com/api/mcp`.

Set `APP_URL` to the public address of the app so the links point at the right host.

## Tools

| Tool           | What it does                                                                            |
| -------------- | --------------------------------------------------------------------------------------- |
| `arko_guide`   | The rules for a clear diagram and the full spec format                                  |
| `arko_catalog` | Every option the spec accepts, from node kinds to line animation, plus the limits       |
| `arko_icons`   | Searches the icon library by words, lists groups                                        |
| `arko_check`   | Validates a spec and returns every problem with a fix hint, plus layout warnings        |
| `arko_create`  | Builds and lays out the diagram and returns an `Open in Arko` link, optionally the file |
| `arko_read`    | Turns a `.arko` file or a link back into an editable spec with every place and size     |
| `arko_trace`   | Lists what a node reaches and what reaches it                                           |

The guide is also served as the resource `arko://guide` and there is a prompt called `draw_diagram`.

## Typical flow

1. The agent reads `arko_guide` once.
2. It finds icons with `arko_icons` and writes a spec.
3. It calls `arko_check` until there are no problems.
4. It calls `arko_create` and gives the user the link.
5. To change a diagram it calls `arko_read`, edits the spec and calls `arko_create` again.

## What the spec can express

Components with any icon, color, frame, layout and size, custom fills, borders and text, locked nodes, groups, shapes and free notes, UML classes with fields and methods, database tables with columns, indexes and foreign keys between columns, lines with every arrow head, crow's foot and multiplicity, relationship presets, labels, line colors, and animated flows with dashes, icons or text. Place nodes on a grid, by pixels or leave it to Arko.

## Limits

Requests are limited to 2 MB and 90 per minute for each address. A spec holds up to 400 nodes and 1000 lines.
