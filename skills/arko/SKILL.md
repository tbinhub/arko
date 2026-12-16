---
name: arko
description: Draw software architecture and system diagrams as a .arko file that opens in Arko. Use it when asked to draw, sketch, map or document a system, cloud setup, microservices, data pipeline, network or any boxes and arrows diagram, or to recreate a diagram from an image.
---

# Draw diagrams for Arko

Arko is a diagram editor for software architecture. You describe a diagram in a short JSON file and Arko turns it into a finished diagram. Arko places every node, sizes every group and routes every line, so **never write coordinates or sizes**.

The user opens the file with the **Import** button in Arko. The file can have any name that ends with `.arko`.

## Steps

1. Work out the components and how they connect. When you are given an image, read every box, label, arrow and grouping from it.
2. Pick an icon for every component from [references/icons.md](references/icons.md). Use the exact name.
3. Write the JSON file in the format below. Save it with the `.arko` extension, for example `payments.arko`. If you cannot write files, print the JSON in one code block so the user can save it.
4. Tell the user to open Arko, choose **Import** and pick the file.
5. If the user pastes an error from Arko, fix every problem it lists and write the file again. Arko lists all problems at once.

## Format

```json
{
  "format": "arko-spec",
  "version": 1,
  "title": "Diagram title",
  "nodes": [],
  "groups": [],
  "edges": []
}
```

Top level fields

| Field | Meaning |
| --- | --- |
| `format` | Always `"arko-spec"` |
| `version` | Always `1` |
| `title` | Name of the diagram, up to 80 characters |
| `direction` | `auto`, `horizontal`, `vertical`. Leave it out for `auto`. Use `vertical` for hierarchies and org charts |
| `spacing` | `compact`, `normal`, `spacious`. Leave it out for `normal` |
| `nodes` | The components. At least one |
| `groups` | Optional boxes that hold nodes and other groups |
| `edges` | Optional lines between nodes |

Node fields

| Field | Meaning |
| --- | --- |
| `id` | Unique short id such as `orders-api`. Ids are shared by nodes and groups |
| `label` | Text on the node, up to 80 characters. Keep it to one to three words |
| `icon` | Exact icon name from the icon list. Leave it out for a plain `box` |
| `group` | Id of the group this node sits in |
| `color` | `default`, `slate`, `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`, `pink`, `fuchsia` |
| `description` | Optional note up to 240 characters. It shows in the editor panel and not on the canvas |

Group fields

| Field | Meaning |
| --- | --- |
| `id` | Unique id |
| `label` | Title of the group |
| `group` | Id of the group that holds this group, to nest groups |
| `color` | `gray`, `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`, `fuchsia`, `pink`, `rose` |

Edge fields

| Field | Meaning |
| --- | --- |
| `from`, `to` | Ids of two nodes. A line can not start or end at a group |
| `label` | Short text on the line, up to 80 characters |
| `color` | `default`, `slate`, `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`, `pink`, `fuchsia` |
| `line` | `solid`, `dashed` or `dotted`. Default `solid` |
| `shape` | `bezier`, `straight`, `step`. Default `bezier` |
| `arrow` | `forward`, `back`, `both`, `none`. Default `forward` which points at `to` |
| `animated` | `true` makes the line flow. Use it rarely |

A diagram can have up to 400 nodes and groups and 1000 lines.

## Icons

Use the exact name from the icon list. The name tells you where the icon comes from.

| Prefix | Icons |
| --- | --- |
| no prefix | Generic shapes such as box, server, database, user, globe, cloud, queue like icons |
| `tabler:` | Generic software and AI ideas such as tabler:ai-agent, tabler:saga, tabler:cluster |
| `aws:` | Amazon Web Services |
| `gcp:` | Google Cloud |
| `azure:` | Microsoft Azure |
| `k8s:` | Kubernetes objects |
| `ai:` | AI tools and model providers |
| `data:` | Databases, streaming and data tools |
| `ops:` | DevOps, networking, monitoring and security tools |
| `dev:` | Languages and frameworks |

Pick the most specific icon that fits. Use a brand icon when the real product is known, for example `data:postgresql` for PostgreSQL and `aws:s3` for Amazon S3. Use a generic icon for an idea, for example `waypoints` for an API gateway. Never invent a name. When nothing fits, use `box`.

Names are checked strictly. Arko accepts a few extra spellings such as `postgres` or the label shown in the library, but icons of AWS, Google Cloud and Azure need the full name with the prefix.

Generic building blocks

| Component | Icon |
| --- | --- |
| Client App | `monitor-smartphone` |
| User | `user` |
| API | `braces` |
| API Gateway | `waypoints` |
| Service | `box` |
| Microservice | `boxes` |
| Server | `server` |
| Load Balancer | `network` |
| Storage | `database` |
| Cache | `memory` |
| Queue | `list-tree` |
| Message Broker | `mail` |
| Worker | `cpu` |
| Function | `code-2` |
| Scheduler | `workflow` |
| Object Storage | `hard-drive` |
| CDN | `cloud` |
| Identity Provider | `shield-check` |
| External Service | `globe` |
| Container | `container` |
| Search Engine | `search` |
| Web App | `app-window` |
| Mobile App | `smartphone` |
| Firewall | `shield` |
| Monitoring | `activity` |
| Logging | `logs` |
| Event Bus | `radio-tower` |
| Notification | `bell-ring` |
| Browser | `globe` |
| Desktop App | `monitor` |
| Monolith | `layers` |
| Topic | `hash` |
| AI Agent | `tabler:ai-agent` |
| Multi-Agent System | `tabler:multi-agent` |
| Language Model | `tabler:language-model` |
| Vector Database | `tabler:vector-database` |
| Knowledge Base | `tabler:knowledge-base` |
| Tool Server | `tabler:tool-server` |
| MCP Server | `tabler:mcp-server` |
| Orchestrator | `tabler:orchestrator` |
| Stream Processor | `tabler:stream-processor` |
| Cluster | `tabler:cluster` |
| Virtual Machine | `tabler:virtual-machine` |
| Region | `tabler:region` |

## How to draw a good diagram

- Show one real thing per node and keep labels short, like `Orders API` and not a sentence.
- Aim for 6 to 30 nodes. Merge details that do not help the reader.
- List the nodes in the order of the flow, from the user to the data. Arko uses the order to break ties.
- Make every line mean a request, a call or a flow of data. Point it the way the data or the request moves.
- Label a line only when the label adds meaning, such as a protocol or a verb: `https`, `sql`, `publish`. Use one or two words.
- Use `dashed` for events, async work, monitoring and optional paths, and `dotted` for configuration.
- Use groups for real boundaries such as a VPC, subnet, namespace, region, team or tier. Nest them as the real boundary nests. Do not group for decoration and never leave a group empty.
- Connect nodes inside a group and across groups freely. Arko plans the lines so they avoid other nodes.
- Use color to say what a node is and keep it consistent in one diagram, for example blue for network and edge, green for compute, amber for data, violet for security and identity.
- Do not repeat the same component twice. Draw one node and connect it more than once.
- Leave out `direction` unless you want a top down layout.

## Example

```json
{
  "format": "arko-spec",
  "version": 1,
  "title": "Orders platform",
  "groups": [
    {
      "id": "backend",
      "label": "Backend",
      "color": "blue"
    },
    {
      "id": "data",
      "label": "Data",
      "group": "backend",
      "color": "amber"
    }
  ],
  "nodes": [
    {
      "id": "web",
      "label": "Web app",
      "icon": "app-window",
      "color": "indigo"
    },
    {
      "id": "gateway",
      "label": "API gateway",
      "icon": "waypoints",
      "color": "indigo"
    },
    {
      "id": "orders",
      "label": "Orders",
      "icon": "dev:spring-boot",
      "group": "backend",
      "color": "green"
    },
    {
      "id": "queue",
      "label": "Order events",
      "icon": "data:kafka",
      "group": "backend",
      "color": "green"
    },
    {
      "id": "db",
      "label": "Orders DB",
      "icon": "data:postgresql",
      "group": "data"
    },
    {
      "id": "cache",
      "label": "Cache",
      "icon": "data:redis",
      "group": "data"
    }
  ],
  "edges": [
    {
      "from": "web",
      "to": "gateway",
      "label": "https"
    },
    {
      "from": "gateway",
      "to": "orders",
      "label": "rest"
    },
    {
      "from": "orders",
      "to": "db",
      "label": "sql"
    },
    {
      "from": "orders",
      "to": "cache"
    },
    {
      "from": "orders",
      "to": "queue",
      "label": "publish",
      "line": "dashed"
    }
  ]
}
```

## When something goes wrong

Arko reports each problem with its place, for example `nodes[2] ("db") icon "postgress" does not exist. Did you mean "data:postgresql"?`. Fix all of them and write the whole file again.

Not supported yet: class and table nodes, free text and shapes. Draw those parts with normal nodes.
