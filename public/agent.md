# Draw diagrams for Arko

Arko is a diagram editor for software architecture. You describe a diagram in a short JSON file and Arko turns it into a finished diagram. You decide **what** is in the diagram and **where** each node sits on a simple grid of rows and columns. Arko does the rest: it sizes every node, spaces rows and columns evenly, draws every group around its nodes and routes every line with square corners around the nodes. **Never write pixel coordinates or sizes.**

The user opens the file with the **Import** button in Arko. The file can have any name that ends with `.arko`.

## What you control

Arko draws exactly what you place. It never moves a part to a better spot, so balance, symmetry and tightness are your design. Everything below is yours to decide.

| You decide | With |
| --- | --- |
| Where each part sits | `row` and `col` on a grid. Parts are centered in their cell, so partners in the same row or column give straight, symmetric lines |
| How tight it is | `spacing` `compact`, `normal` or `spacious` |
| How a node is built | `layout` `stack`, `inline`, `text`, `icon` |
| The box around a node | `frame` `card`, `outline`, `plain`, `circle`, `dashed` |
| Size and color of a node | `size` `sm`, `md`, `lg` and `color` |
| What a node shows | `label`, `icon` and a `description` for the side panel |
| Boundaries | `groups`, which can nest and have a `color` |
| What a line says | `label`, `line` style, `width`, `color`, `head`, `arrow` and `animated` |
| How a line is drawn | `shape`. Leave it on the default and Arko draws straight lines where ends line up and square corners elsewhere |

Arko decides only the pixels: node sizes, exact positions, group rectangles, line routes and label places. Never write pixel coordinates.

A good diagram has few empty cells, mirrors parts above and below its main row, keeps partners in one row or column and uses a small, consistent set of looks. The sections below show how.

## Steps

1. **Understand the request.**
   - Name the one main flow, for example user to gateway to service to database.
   - If the user only says "draw my system" and nothing tells you what the system is, ask one short question about it. If you can not ask, draw the common version of what they named and say what you assumed in one line.
   - Write labels in the language the user writes in and keep product names as they are. Reply in that language too.
   - When the user pastes Mermaid, docker compose, a list of cloud resources or another text diagram, keep every part it names and every link it draws, then place them with the layout rules. A database shape in Mermaid such as `[(Orders DB)]` is a database.
2. **Read the image when there is one.**
   - Take every box, label, arrow and grouping from it.
   - Keep which parts sit together and the order of the flow. Rebuild the placement with the layout rules below instead of copying messy positions.
   - Turn a top to bottom image into a left to right main row unless the user asks to keep it.
   - An image with no words from the user means "recreate this diagram".
   - Ignore the colors of the image and follow the style rules below. A line without an arrow head gets `"arrow": "none"`.
   - Several drawn copies of one thing become one node, as in the copies pattern below. Say so in your reply when their lines differed.
   - If the user asks for a change, such as adding a part or moving to another cloud, apply it and keep the rest as it was. When moving to another cloud, use the closest service of that cloud. If a part has no match, keep it with a generic icon outside the cloud group, for example in an `On premises` group, and say so in your reply. A service that stays on the old cloud keeps its own icon and sits outside the new cloud group. When two services of the new cloud would both fit, pick one and name the other in the node `description`.
3. **Cut.** Keep only what helps the reader. Follow the budget below.
4. **Place every node** on the grid with `row` and `col` by the layout rules and patterns below. Sketch the grid as a small table first.
5. **Pick an icon** for every component from the icon list. Use the exact name.
6. **Write the JSON file** in the format below. Save it with the `.arko` extension, for example `payments.arko`. If you cannot write files, print the JSON in one code block so the user can save it.
7. **Check it** with the self check below and fix what it finds.
8. **Tell the user** to open Arko, choose **Import** and pick the file. Mention anything you assumed or left out.
9. **Fix errors.** If the user pastes an error from Arko, fix every problem it lists and write the file again. Arko lists all problems at once.

## Budget

| Diagram | Nodes |
| --- | --- |
| Simple flow | 5 to 9 |
| System overview | 6 to 15 |
| Detailed service or data flow | 10 to 25 |

- **Large requests.** When the user lists more parts than the budget allows, draw an overview that merges parts into one node per domain, such as `Commerce services` or `Data platform`, and offer a detailed diagram for any domain. Put the merged names in the node `description`.
- **Lines.** Use about as many lines as nodes, from one less than the node count to two more. Draw the main flows of data and requests, not every dependency. When several peers all call the same shared part, such as every service writing to one event bus, draw the line from the peer that matters most and name the others in the shared part's `description`.
- **Busy nodes.** A node has four sides, so four partners can sit straight beside it. A node with more partners needs a fan, a group of its partners merged into one node, or a line left out and mentioned in a `description`.
- **Columns.** A column should hold one to four nodes. A column made only of parts that have a single line each, such as the leaves of one stack, may hold up to seven.
- **Incoming lines.** No node should receive more than four lines. Group the senders or leave some lines out.
- **Shape.** Keep the grid about two to three times as wide as it is tall. A long thin strip is the most common defect. If the main row needs more than seven columns, merge steps that the reader does not need apart, move side steps above or below the row, or split the diagram. Trees may be wider.

## Layout rules

The grid starts at row 0 and col 0. Rows go down and columns go right. Every node needs both `row` and `col`, and two nodes can not share a cell. Empty rows and columns are removed, so numbers may skip.

**Half steps.** `row` and `col` may also end in `.5`. A node on `row` 1.5 sits exactly midway between rows 1 and 2, and one on `col` 2.5 midway between cols 2 and 3. Use this to centre a node on the nodes it serves, so its lines are even above and below. A node with two partners in one column on rows 1 and 2 sits on row 1.5. A node with three partners on rows 0, 1 and 2 sits on row 1, and with four partners on rows 0 to 3 it sits on row 1.5. A half step needs the cells beside it, in that column for a half row and in that row for a half column, to hold no node, because the node sits in the space between them. Rows and columns that sit next to a half step must both be used, or the half step becomes a line of its own.

Arko draws every line with straight segments and square corners, never diagonal. **A line looks clean when it is straight or bends once through empty cells. It looks cluttered when another node sits in its way and it must detour.**

1. **One straight main flow.** Put the main flow on one row, left to right, one column per step. This row is the spine of the diagram and every line on it is a straight arrow.
2. **Side parts beside their owner.** A part that serves one node, such as its database, coordinator, scheduler, cache or config, goes in the **same column** directly above or below that node. Its line is then a short straight vertical arrow.
3. **Balance.** Spread side parts above and below the main row so the diagram looks even. A node with two side parts gets one directly above and one directly below it, never both on one side.
4. **Straight before bent.** A part with one or two lines sits in the row or column of its partner so its line is straight. Do not drop it in a diagonal cell when the cell straight above, below, before or after its partner is free. A bend is right only in a fan where three or more partners stack around a hub.
5. **Keep the path free.** Place the two ends of every line so the cells between them are empty, ideally next to each other in the same row or column.
6. **Groups are blocks.** A group covers the rectangle of cells around all of its nodes. No other node may sit inside that rectangle, and two groups either nest or keep apart. Empty cells inside a group are fine. Place groups side by side along the main row. When a part that is not in the group must sit near it, put it in a row above or below the group or in a column before or after it. A group title must fit its width, about 16 characters for a group one column wide and about 23 more for each extra column, so keep titles short, such as `Services` or `Private subnets`.
7. **Cross cutting parts in a band.** Shared parts such as monitoring, secrets, identity, CI and governance go together in their own row below or above the main flow. Give them at most one or two dotted lines, often none. A single line goes to the part they serve most, such as the entry point or the main service, and the others stay in the band without lines.
8. **People and outside systems at the edges.** Users and clients start the main row on the left. Outside services end it on the right or sit in the band.
9. **Fill the grid.** Leave few empty cells. A diagram with holes looks scattered even when every line is straight. Aim for at least half of the cells of the grid, and of every group, to hold a node. When a corner is empty, move a part into it, put a lonely part beside its owner instead of on a row of its own, or merge two small parts. Supporting parts can use `size` `sm` or `layout` `inline` to make a row lower.

A sketch of a good grid

```
row 0              metadata DB     coordinator
row 1    client -> service      -> broker      -> processor -> store
row 2                              dashboard      registry
row 3    monitoring band
```

## Patterns

**A node with up to four partners.** Use its four sides before you stack anything. The step before it sits on the left, the next step on the right, one side part directly above and one directly below. Every line is then straight.

```
row 0                       webhook
row 1    shop -> payments -> card network
row 2                       bank
```

**Hub with many partners.** A gateway, broker or load balancer that talks to three or more peers of the same kind puts them in the next column, stacked so the hub sits level with the middle of the stack.
- With an odd count the hub row holds the middle peer.
- With an even count put the hub on a half row, such as row 1.5 for peers on rows 0, 1, 2 and 3. Leaving its own row empty in that column also works.
- Each peer's own database or cache goes in the column after it, on the peer's row.
- Parts that connect only to one node, such as the providers behind a service, form a stack in the column after it. Put the node level with the middle of that stack, on a half row when the count is even, so its lines leave as one even fork. Do not spread them over two columns, because the line to the far one then has to bend. When a side such as the cell below is already taken by another part, the stack uses the other sides, or the leaves get their own cells straight in line.
- Apply the same rule at every level. A peer with its own leaves sits level with the middle of its own stack, and the rows of the outer stack leave enough room for it.
- When peers have different numbers of leaves, give each peer as many rows as it has leaves, at least one. Each peer sits level with the middle of its own leaves, on a half row when their number is even. The hub then sits level with the middle between the top row and the bottom row of the whole stack, not between the peers. For example peers with 2, 1 and 3 leaves use rows 0 and 1, row 2, and rows 3 to 5. Their rows are 0.5, 2 and 4, and the hub sits on row 2.5.
- A side chain that continues from the hub, such as events, reports or storage, runs straight up or down in the hub's own column, on the side that holds fewer nodes. The peers' stack fills the column after the hub, so nothing is left on its right. Do not run the chain back to the left against the main flow.
- The same holds for many senders into one node, such as sensors into a gateway. The senders stack in the column before it.
- The fan lines share a trunk in the gap after the hub, so the cells straight above and below the hub stay free for its own side parts, such as its cache, identity or logging. Their lines are then straight.
- Peers that are linked to each other sit next to each other in the stack.
- Lines of a fan share one trunk, so give a label to at most one of them.

```
row 0                    users svc   -> users db
row 1    web -> gateway  orders svc  -> orders db
row 2                    pay svc     -> stripe
```

A hub with a fan and its own side parts

```
row 0             traces     openai
row 1    apps  -> gateway    anthropic
row 2             billing    self hosted
```

The gateway fans out to three providers in the next column. Its own side parts, traces and billing, sit straight above and below it.

**Return and feedback paths.** A webhook, a callback, a sync back or a retrain loop runs on a row above or below the main row. It may run right to left there. Use a `dashed` line. When the two parts sit next to each other, such as an app and Stripe with its webhooks, one line with `"arrow": "both"` is cleaner. For a plain request and reply pair use one line with `"arrow": "both"` instead of two lines.

**Everything runs on a platform.** When all parts run on Kubernetes, Docker or one cloud account, draw that platform as a group around those parts, not as a node. Keep users and outside services outside its rectangle.

**Copies of one thing.** Draw replicas, workers or a server fleet as one node, for example `Web servers x3`. Draw them apart only when the copies are the point, such as two regions. With a database per service, draw the database only for the services the story is about and mention the rest in a `description`.

**Two regions or two sites.** Stack the copies as two groups, one above the other, with the same inner layout. Put the shared entry, such as DNS or a CDN, on a row between them on the left and shared data between them on the right.

**Trees.** For an org chart, a hierarchy or a taxonomy put the root on row 0 and each level on the next row. This is the one case where the flow goes down. Lines of an org chart use `"arrow": "none"`.
- Give every leaf its own column first.
- Put each parent in the middle column of its children. A parent with an even number of children sits on a half column between the two middle children, for example children on cols 0 to 3 and the parent on col 1.5.

**Steps that happen in order.** When the story is a sequence such as a payment or a checkout, put the steps on the main row in order and label each line with a short verb. Arko draws architecture, not sequence diagrams. For a protocol such as an OAuth login, draw each party once and number the lines in order, such as `1 redirect` and `2 code`, using `"arrow": "both"` for a request and its reply. When the same two parties talk more than once, keep one line and put both numbers on it, such as `2, 5 login`, then list every step in order in your reply.

**Two flows that share parts.** When the story has two flows, such as ingest and query or control and traffic, give each its own row and let the shared parts sit between them or at the ends.

**Line direction.** Point a line from the caller to the part it calls or the way the data moves. A dependency such as `depends_on` points from the part that needs it to the part it needs.

**When a warning will not go away.** After two honest tries it is fine to leave one detour warning, or to drop the least important line and mention it in the description of a node.

## Looks

You decide how every node and line looks. Choose one visual language for the whole diagram, apply it the same way everywhere and let it carry meaning. A diagram where every node is an identical card with an icon above a name looks flat. One where the look follows the role looks designed.

**Node layout** says how the node is built.

| layout | Use it for |
| --- | --- |
| `stack` | Icon above the name. The default. Good for the main flow and most parts |
| `inline` | Icon left of the name. Good for lists of services in a group and for long names. It is wider and shorter, so rows get lower |
| `text` | Name only. Good for people, environments, labels and notes that need no icon |
| `icon` | Logo only. The name is not shown on the canvas, so use it only for logos everyone knows, such as Stripe or Kafka, and put the name in `description` |

**Node frame** is the box around it.

| frame | Use it for |
| --- | --- |
| `card` | Border and fill. The default for parts you own |
| `outline` | Border only. Good for outside systems, SaaS and third parties |
| `plain` | No border and no fill. The icon and name float on the canvas. Good for brand logos, which already have a clear shape, and for quiet supporting parts. Its `color` has no effect, so let the icon and the group color do the work. Do not use it for generic icons, which read poorly without a box |
| `circle` | Round. Good for a hub, an event or a start and end point. Use it for one or two nodes |
| `dashed` | Dashed border. Good for optional, planned or external parts |

**Node size.** Use `lg` for the one or two hero nodes the diagram is about, `md` for most, `sm` for supporting parts such as monitoring, secrets or config.

**Color by role.** Color every node by what it is, the same way across the whole diagram. A reader then learns the colors once and reads the diagram faster.

| Role | color |
| --- | --- |
| People, clients and apps | `default` or `slate` |
| Edge and network, such as CDN, DNS, gateway and load balancer | `blue` |
| Compute and services | `green` |
| Data stores and caches | `amber` |
| Messaging and events | `orange` |
| Security and identity | `violet` |
| AI and machine learning | `fuchsia` |
| Monitoring and operations | `cyan` |
| Outside systems and third parties | `slate` with frame `outline` |

A diagram of five parts or fewer can stay uncolored. A `plain` node shows no color, so color it only when its frame is `card`, `outline`, `circle` or `dashed`. Group colors work as a calm backdrop, so pick group colors that differ from the node colors inside them.

**Line looks** carry meaning too.

| Line | Meaning |
| --- | --- |
| `solid`, `width` 2 | Normal flow. Leave it as it is |
| `width` 3 with an accent `color` | The one main path or hot path. Use it on one chain only |
| `width` 1 | Minor or secondary links |
| `dashed` | Events, async work, optional paths and returns |
| `dotted` | Monitoring, config and secrets |
| `head` `dot` | A source or an optional link |
| `head` `hollow-diamond` or `diamond` | Ownership or containment |
| `head` `open` | A call or a reference |
| `arrow` `none` | A plain relation with no direction, such as a tree |

Keep line colors quiet. Color only the main path, or color all lines of one role the same, for example orange for every event line.

**Pick a language and keep to it.** Three short recipes.
- *Product architecture with logos.* `plain` frames, `stack` layout, brand icons, `lg` on the hero, groups for boundaries. Few lines, one `width` 3 main path.
- *Service map.* `card` and `inline` nodes colored by role inside colored groups. Supporting parts `sm`.
- *Hierarchy or org chart.* `inline` or `text` nodes, one color per level, lines with `arrow` `none`.

Use at most three different looks in one diagram. Give the same role the same look. Do not mix looks without a reason, because a look that appears once reads as a mistake.

A small diagram in the product architecture look

```json
{
  "format": "arko-spec",
  "version": 1,
  "title": "Web platform",
  "groups": [{ "id": "cloud", "label": "AWS", "color": "amber" }],
  "nodes": [
    { "id": "users", "label": "Customers", "icon": "users", "layout": "icon", "frame": "plain", "row": 1, "col": 0 },
    { "id": "cdn", "label": "CloudFront", "icon": "aws:cloudfront", "frame": "plain", "group": "cloud", "row": 1, "col": 1 },
    { "id": "api", "label": "API service", "icon": "aws:ecs", "frame": "plain", "size": "lg", "group": "cloud", "row": 1, "col": 2 },
    { "id": "db", "label": "Orders DB", "icon": "data:postgresql", "frame": "plain", "group": "cloud", "row": 0, "col": 2 },
    { "id": "queue", "label": "Jobs", "icon": "aws:sqs", "frame": "plain", "group": "cloud", "row": 2, "col": 2 },
    { "id": "stripe", "label": "Stripe", "icon": "ops:stripe", "layout": "icon", "frame": "plain", "row": 1, "col": 3 }
  ],
  "edges": [
    { "from": "users", "to": "cdn", "width": 3, "color": "blue" },
    { "from": "cdn", "to": "api", "width": 3, "color": "blue" },
    { "from": "api", "to": "db" },
    { "from": "api", "to": "queue", "line": "dashed" },
    { "from": "api", "to": "stripe", "arrow": "both" }
  ]
}
```

## Format

```json
{
  "format": "arko-spec",
  "version": 1,
  "title": "Diagram title",
  "groups": [],
  "nodes": [],
  "edges": []
}
```

Top level fields

| Field | Meaning |
| --- | --- |
| `format` | Always `"arko-spec"` |
| `version` | Always `1` |
| `title` | Name of the diagram, up to 80 characters |
| `nodes` | The components. At least one |
| `groups` | Optional boxes that hold nodes and other groups |
| `edges` | Optional lines between nodes |
| `direction` | Only used when nodes have no `row` and `col`. `auto`, `horizontal`, `vertical` |
| `spacing` | Gap between rows and columns. `compact`, `normal`, `spacious`. Default `normal`. Use `compact` for 12 nodes or more and `spacious` only for a few big nodes |

Node fields

| Field | Meaning |
| --- | --- |
| `id` | Unique short id such as `orders-api`. Ids are shared by nodes and groups |
| `label` | Text on the node, up to 80 characters. Keep it to one to three words |
| `row`, `col` | Whole or half numbers from 0 to 99 that place the node on the grid, such as `1.5` for midway between two rows |
| `icon` | Exact icon name from the icon list. Leave it out for a plain `box` |
| `group` | Id of a group listed in `groups` that holds this node. Never a color, use `color` for that |
| `color` | `default`, `slate`, `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`, `pink`, `fuchsia` |
| `layout` | How the node is built. `stack`, `inline`, `text`, `icon`. Default `stack`. See Looks |
| `frame` | The box around the node. `card`, `outline`, `plain`, `circle`, `dashed`. Default `card`. See Looks |
| `size` | `sm`, `md`, `lg`. Size of the icon and the text. Default `md` |
| `description` | Optional note up to 240 characters. It shows in the editor panel and not on the canvas |

Group fields

| Field | Meaning |
| --- | --- |
| `id` | Unique id |
| `label` | Title of the group |
| `group` | Id of the group that holds this group, to nest groups |
| `color` | `gray`, `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`, `fuchsia`, `pink`, `rose` |
| `icon` | Optional icon name shown in front of the title |
| `frame` | `true` for a backdrop that may stay empty. Give it `x`, `y`, `width` and `height` |

Edge fields

| Field | Meaning |
| --- | --- |
| `from`, `to` | Ids of two nodes. A line can not start or end at a group |
| `label` | Short text on the line, at most three words. An event name such as `OrderCreated` counts as one word |
| `color` | `default`, `slate`, `red`, `orange`, `amber`, `lime`, `green`, `teal`, `cyan`, `blue`, `indigo`, `violet`, `pink`, `fuchsia` |
| `line` | `solid`, `dashed` or `dotted`. Default `solid` |
| `shape` | `auto`, `bezier`, `straight`, `step`. Default `auto`, which draws a straight line when the ends line up and square corners around nodes otherwise. Leave it out unless one line must look different |
| `arrow` | `forward`, `back`, `both`, `none`. Default `forward` which points at `to` |
| `width` | `1`, `2` or `3`. Default `2`. See Looks |
| `head` | `closed`, `open`, `dot`, `diamond`, `triangle`, `hollow-diamond`. Default `closed`. See Looks |
| `animated` | `true` makes the line flow. Use it rarely |

A diagram can have up to 400 nodes and groups and 1000 lines. Without `row` and `col` Arko arranges the nodes by itself. That is fine for a quick sketch of a few nodes, but a placed grid always looks better.

## Icons

Use the exact name from the icon list. The name tells you where the icon comes from.

| Prefix | Icons |
| --- | --- |
| no prefix | Generic shapes such as box, server, database, user, globe, cloud, queue like icons |
| `tabler:` | Generic software and AI ideas such as tabler:ai-agent, tabler:saga, tabler:cluster |
| `aws:` | Amazon Web Services |
| `gcp:` | Google Cloud |
| `k8s:` | Kubernetes objects |
| `ai:` | AI tools and model providers |
| `data:` | Databases, streaming and data tools |
| `ops:` | DevOps, networking, monitoring and security tools |
| `dev:` | Languages and frameworks |

Pick the most specific icon that fits. Use a brand icon when the real product is known, for example `data:postgresql` for PostgreSQL and `aws:s3` for Amazon S3. Use a generic icon for an idea, for example `waypoints` for an API gateway. Never invent a name.

When the exact product is missing, use the generic icon of its role from the table below, for example `logs` for a SIEM or `circle-dollar` for a payment provider, and put the product name in the label. Never borrow the logo of a different product. A managed service built on an open engine may use the engine icon, for example `data:postgresql` for Neon or `data:redis` for Upstash, with the product name in the label. A product with no icon of its own may use the logo of its vendor, for example `data:databricks` for Unity Catalog.

Names are checked strictly. Arko accepts a few extra spellings such as `postgres` or the label shown in the library, but icons of AWS and Google Cloud need the full name with the prefix.

Generic building blocks

| Component | Icon |
| --- | --- |
| User | `user` |
| API | `braces` |
| API Gateway | `waypoints` |
| Service | `box` |
| Server | `server` |
| Load Balancer | `network` |
| Storage | `database` |
| Cache | `database-zap` |
| Queue | `gallery-horizontal-end` |
| Worker | `cpu` |
| Function | `code-2` |
| Scheduler | `workflow` |
| CDN | `cloud` |
| Identity Provider | `shield-check` |
| External Service | `globe` |
| Container | `container` |
| Search Engine | `search` |
| Firewall | `shield` |
| Monitoring | `activity` |
| Logging | `logs` |
| Event Bus | `radio-tower` |
| Notification | `bell-ring` |
| Browser | `globe` |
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
| Region | `tabler:region` |

More roles for products that have no icon of their own

| Role | Icon |
| --- | --- |
| Dashboard or BI tool | `chart-combined` |
| ETL or sync tool | `tabler:etl-pipeline` |
| Connector or change data capture | `tabler:connector` |
| SaaS app such as a CRM or ERP | `panels-top-left` |
| Ticket or issue tracker | `scroll-text` |
| Email service | `mail` |
| Push notification service | `bell-ring` |
| Chat or alert channel | `send` |
| Payment provider or payment gateway | `circle-dollar` |
| Card network or card issuer | `credit-card` |
| Bank, acquirer or clearing house | `landmark` |
| Merchant, shop or storefront | `store` |
| Device or sensor | `tabler:edge-device` |
| Laptop or workstation | `laptop` |
| Team or group of people | `users` |
| Device management | `monitor-cog` |
| Notebook or console | `square-terminal` |
| Model training | `brain-circuit` |
| Model serving | `tabler:inference-endpoint` |
| Experiment tracking or data quality check | `test-tube` |
| Feature store | `database-zap` |
| Task queue worker | `cpu` |
| Webhook | `webhook` |
| Secrets | `key` |
| Policy engine | `tabler:policy-engine` |
| Data catalog | `tabler:data-catalog` |
| Schema registry | `tabler:schema-registry` |
| DNS | `tabler:dns-server` |
| Container or artifact registry | `boxes` |
| Model registry | `package-open` |
| Scheduled or nightly batch job | `calendar-clock` |
| Mainframe, core banking or legacy server | `server` |
| Network router, modem or switch | `network` |
| Wi-Fi access point | `wifi` |
| Identity verification or KYC provider | `fingerprint` |
| Health records system or EHR | `file-stack` |

## Style

- Show one real thing per node and keep labels short, like `Orders API` and not a sentence. Never draw the same component twice. Connect the one node more than once instead.
- Point every line the way the data or the request moves.
- Label a line only when the label adds meaning, such as a protocol or a verb like `https`, `sql` or `publish`. Labels read best on lines along a row. A label on a line along a column turns sideways, so keep those short or leave them out.
- Use `dashed` for events, async work and optional paths, and `dotted` for monitoring and configuration.
- Use groups for real boundaries such as a VPC, subnet, namespace, region, team or tier. Nest them as the real boundary nests. Never group for decoration and never leave a group empty.
- Color says what a node is. Follow the role table in Looks and keep it the same across the diagram. A diagram of five parts or fewer can stay uncolored.
- Choose the look of nodes and lines on purpose. Follow Looks and do not leave every node as the same card.

## Advanced features

Everything below is optional. Use it when the request asks for it.

**Node look.** `style` on a node takes `fill` (hex or `transparent`), `border`, `borderStyle` (solid, dashed, dotted, none), `borderWidth` (1 to 3), `shadow`, `textColor`, `textSize`, `textWeight`, `iconColor`, `iconBackground` and `iconSize`. `locked: true` stops dragging and editing. Groups take `description`, `transparent` and `locked`.

**Shapes and notes.** A node with `"kind": "shape"` and a `shape` of rectangle, ellipse, diamond, hexagon, database or queue is a plain drawn figure, and `label` is its text. A node with `"kind": "text"` is a free note with no border. Both take `fontSize` (sm, md, lg, xl), `align` (left, center, right), `bold` and `style`. A note has no connection points, so lines go to shapes and components only.

**Sequence diagrams.** Use a node with `"kind": "sequence"` when the request is about who calls whom in what order. The whole diagram is one node, and Arko places every part, so never draw lifelines with shapes and lines. `label` is the title. `sequence.participants` lists `{ "id", "label", "shape", "icon", "color" }` from left to right in the order they first act, where `shape` is rectangle, actor, database or queue. Give a person `"shape": "actor"`. `sequence.color` takes one of the component colors for the whole diagram. `sequence.messages` lists the steps from top to bottom. A step is a message `{ "from", "to", "label", "type" }` with `type` sync, async or reply, a note `{ "note", "over": ["a", "b"] }`, or a fragment `{ "fragment", "label", "messages", "else" }` where `fragment` is alt, opt, loop, par, break or critical and `else` is a list of `{ "label", "messages" }` for alt, par and critical. A message from a participant to itself is a step it does alone. Answer every sync call with a reply so its activation bar ends in the right place. `numbered: true` numbers the messages. Keep it to 7 participants and 25 messages, with labels under 40 characters. Lines cannot join a sequence node, and it takes no width, height or style.

**Pixel placement.** Give every node `x` and `y`, and optionally `width` and `height`, to place things by hand instead of on the grid. Groups then need `x`, `y`, `width` and `height` too. Never mix this with `row` and `col`.

**Line options.** `color` may be a hex value. `labelColor`, `metadata` (a small second line of text), `startHead` and `endHead` (none, arrow, arrow-closed, circle, diamond, triangle-open, diamond-open, crow-one, crow-zero-one, crow-many, crow-zero-many), `fromMultiplicity` and `toMultiplicity` (1, 0..1, *, 0..*, 1..*). `relationship` sets both ends and the line at once: association, inheritance, realization, dependency, aggregation, composition, one-to-one, one-to-many, many-to-one, many-to-many.

**Moving lines.** `animation` is an object with `enabled`, `mode` (dash, icon or text), `speed` (slow, normal, fast), `icon`, `text`, `color` and `background`. `animated: true` is the short form for moving dashes. Use it for the one flow the viewer should follow.

**UML classes.** A node with `"kind": "class"` and a `class` object. `class.type` is class, abstract, interface or enum. `fields` and `methods` are lists of one line strings such as `"- id: string"` and `"+ static create(): Account"`, or objects with `visibility`, `signature`, `static` and `abstract`. An enum has `values`. `generics` lists type parameters. Join classes with `relationship`.

**Database tables.** A node with `"kind": "table"` and a `table` object. `columns` are one line strings such as `"email varchar(255) nn uq"` (flags pk, fk, nn, uq) or objects with `name`, `type`, `pk`, `fk`, `notNull`, `unique`, `default`, `note` and `generation`. `indexes` are `{ "columns": [...], "unique": true }`. Link two tables column to column with `fromColumn` and `toColumn` on the edge, and Arko draws the crow's foot ends and the foreign key. `onDelete` and `onUpdate` are cascade, restrict, set null, set default or no action.

**Balanced diagrams with tables and classes.** Always place these on the grid with `row` and `col` because automatic layout packs them tightly. Put tables that join each other side by side on one row, in the order the keys point. Put a parent class on a row above its children and centre it over them, for example the parent at `col` 1.5 over children at 0, 1.5 and 3. Children of one parent then join its bottom edge like a tree. Keep the same number of nodes on each side of the centre so the picture looks even.

## Self check

Go through this list after you write the file.

- The main flow sits on one row and reads left to right.
- Every side part sits in the column of the node it serves, directly above or below it.
- No line has to detour around another node. Check each line and move one end until the cells between its ends are empty.
- Every line to a part with one or two lines is straight, unless that part belongs to a fan of three or more.
- A hub sits level with the middle of the stack it fans out to, on a half row when the count is even. A node that serves two rows sits on the half row between them.
- No line runs right to left across the main row.
- Every group covers a clean rectangle with no foreign node inside.
- Every `group` value is the id of a group in `groups`.
- Rows above and below the main row are roughly balanced.
- Few cells are empty. No corner of the grid or of a group is a hole.
- No node has more than four partners unless a fan serves the extra ones.
- The diagram uses at most three looks and the same role has the same look.
- The node and line counts fit the budget.
- Every icon name is copied exactly from the list.

## Example

This is a real time data pipeline. Airflow, Kafka, Spark and Cassandra form the main row. PostgreSQL and ZooKeeper sit above the node they serve, and the Kafka tools sit below Kafka.

```json
{
  "format": "arko-spec",
  "version": 1,
  "title": "Real time data pipeline",
  "groups": [
    {
      "id": "docker",
      "label": "Docker",
      "color": "blue"
    }
  ],
  "nodes": [
    {
      "id": "api",
      "label": "Random user api",
      "icon": "cloud-cog",
      "row": 1,
      "col": 0
    },
    {
      "id": "airflow",
      "label": "Airflow",
      "icon": "data:airflow",
      "group": "docker",
      "row": 1,
      "col": 1
    },
    {
      "id": "pg",
      "label": "PostgreSQL",
      "icon": "data:postgresql",
      "group": "docker",
      "row": 0,
      "col": 1
    },
    {
      "id": "kafka",
      "label": "Kafka",
      "icon": "data:kafka",
      "group": "docker",
      "row": 1,
      "col": 2
    },
    {
      "id": "zk",
      "label": "ZooKeeper",
      "icon": "data:zookeeper",
      "group": "docker",
      "row": 0,
      "col": 2
    },
    {
      "id": "cc",
      "label": "Control Center",
      "icon": "monitor-cog",
      "group": "docker",
      "row": 2,
      "col": 2
    },
    {
      "id": "sr",
      "label": "Schema Registry",
      "icon": "list-tree",
      "group": "docker",
      "row": 2,
      "col": 3
    },
    {
      "id": "master",
      "label": "Spark master",
      "icon": "data:apache-spark",
      "group": "docker",
      "row": 1,
      "col": 3
    },
    {
      "id": "workers",
      "label": "Spark workers",
      "icon": "data:apache-spark",
      "group": "docker",
      "row": 1,
      "col": 4
    },
    {
      "id": "cass",
      "label": "Cassandra",
      "icon": "data:cassandra",
      "row": 1,
      "col": 5,
      "group": "docker"
    }
  ],
  "edges": [
    {
      "from": "api",
      "to": "airflow",
      "label": "extract"
    },
    {
      "from": "airflow",
      "to": "pg",
      "label": "metadata"
    },
    {
      "from": "airflow",
      "to": "kafka",
      "label": "streaming"
    },
    {
      "from": "kafka",
      "to": "zk",
      "label": "coordination"
    },
    {
      "from": "kafka",
      "to": "cc"
    },
    {
      "from": "kafka",
      "to": "sr"
    },
    {
      "from": "sr",
      "to": "cc",
      "label": "schema"
    },
    {
      "from": "kafka",
      "to": "master",
      "label": "readStream"
    },
    {
      "from": "master",
      "to": "workers",
      "label": "coordinate"
    },
    {
      "from": "workers",
      "to": "cass",
      "label": "writeStream"
    }
  ]
}
```

## When something goes wrong

Arko reports each problem with its place, for example `nodes[2] ("db") icon "postgress" does not exist. Did you mean "data:postgresql"?` or `group "data" covers node "api" which is not in it`. Fix all of them and write the whole file again.

# Icon list

Every icon name that Arko accepts. Use the name in backticks exactly as written. The text after it is the name shown in the Arko library.

### Lucide icons

- `activity` Activity
- `app-window` App Window
- `bell-ring` Bell Ring
- `binary` Binary
- `blocks` Blocks
- `bot` Bot
- `box` Box
- `boxes` Boxes
- `braces` Braces
- `brain-circuit` Brain Circuit
- `cable` Cable
- `calendar-clock` Calendar Clock
- `chart-combined` Chart Combined
- `chart-spline` Chart Spline
- `circle-dollar` Circle Dollar
- `cloud` Cloud
- `cloud-cog` Cloud Cog
- `code-2` Code 2
- `container` Container
- `cpu` Cpu
- `database` Database
- `database-backup` Database Backup
- `database-zap` Database Zap
- `file-json` File Json
- `file-stack` File Stack
- `fingerprint` Fingerprint
- `folder-git` Folder Git
- `gauge` Gauge
- `git-branch` Git Branch
- `git-pull-request` Git Pull Request
- `globe` Globe
- `hard-drive` Hard Drive
- `key` Key
- `laptop` Laptop
- `layers` Layers
- `list-restart` List Restart
- `list-tree` List Tree
- `lock` Lock
- `logs` Logs
- `mail` Mail
- `mail-warning` Mail Warning
- `memory` Memory
- `monitor-cog` Monitor Cog
- `monitor-smartphone` Monitor Smartphone
- `network` Network
- `package-open` Package Open
- `panels-top-left` Panels Top Left
- `plug-zap` Plug Zap
- `radio` Radio
- `radio-tower` Radio Tower
- `route` Route
- `search` Search
- `scroll-text` Scroll Text
- `send` Send
- `server` Server
- `shield` Shield
- `shield-check` Shield Check
- `smartphone` Smartphone
- `square-terminal` Square Terminal
- `telescope` Telescope
- `test-tube` Test Tube
- `user` User
- `users` Users
- `waypoints` Waypoints
- `warehouse` Warehouse
- `webhook` Webhook
- `wifi` Wifi
- `workflow` Workflow
- `wrench` Wrench
- `hash` Hash
- `monitor` Monitor
- `zap` Zap
- `credit-card` Credit Card
- `landmark` Landmark
- `store` Store
- `gallery-horizontal-end` Gallery Horizontal End

### System and AI icons

- `tabler:ai-agent` AI Agent
- `tabler:multi-agent` Multi-Agent System
- `tabler:language-model` Language Model
- `tabler:model-gateway` Model Gateway
- `tabler:prompt-template` Prompt Template
- `tabler:chat-agent` Chat Agent
- `tabler:agent-automation` Agent Automation
- `tabler:embedding-model` Embedding Model
- `tabler:vector-database` Vector Database
- `tabler:knowledge-base` Knowledge Base
- `tabler:rag-pipeline` RAG Pipeline
- `tabler:tool-server` Tool Server
- `tabler:mcp-server` MCP Server
- `tabler:guardrail` Guardrail
- `tabler:model-evaluator` Model Evaluator
- `tabler:human-in-loop` Human in the Loop
- `tabler:planner` Planner
- `tabler:agent-memory` Agent Memory
- `tabler:agent-task` Agent Task
- `tabler:agent-loop` Agent Loop
- `tabler:context-manager` Context Manager
- `tabler:code-sandbox` Code Sandbox
- `tabler:agent-tracing` Agent Tracing
- `tabler:agent-hooks` Agent Hooks
- `tabler:permission-gate` Permission Gate
- `tabler:session-store` Session Store
- `tabler:small-model` Small Model
- `tabler:inference-endpoint` Inference Endpoint
- `tabler:fine-tuning` Fine-Tuning
- `tabler:ai-workflow` AI Workflow
- `tabler:speech-model` Speech Model
- `tabler:vision-model` Vision Model
- `tabler:multimodal-model` Multimodal Model
- `tabler:semantic-router` Semantic Router
- `tabler:content-filter` Content Filter
- `tabler:domain` Domain
- `tabler:bounded-context` Bounded Context
- `tabler:module` Module
- `tabler:plugin` Plugin
- `tabler:adapter` Adapter
- `tabler:facade` Facade
- `tabler:orchestrator` Orchestrator
- `tabler:controller` Controller
- `tabler:repository` Repository
- `tabler:entity` Entity
- `tabler:aggregate` Aggregate
- `tabler:event-store` Event Store
- `tabler:cqrs-command` CQRS Command
- `tabler:cqrs-query` CQRS Query
- `tabler:saga` Saga
- `tabler:circuit-breaker` Circuit Breaker
- `tabler:service-discovery` Service Discovery
- `tabler:topology` Topology
- `tabler:workflow-engine` Workflow Engine
- `tabler:policy-engine` Policy Engine
- `tabler:hierarchy` Hierarchy
- `tabler:dependency-graph` Dependency Graph
- `tabler:stream-processor` Stream Processor
- `tabler:etl-pipeline` ETL Pipeline
- `tabler:data-pipeline` Data Pipeline
- `tabler:data-source` Data Source
- `tabler:data-sink` Data Sink
- `tabler:data-catalog` Data Catalog
- `tabler:data-governance` Data Governance
- `tabler:integration-hub` Integration Hub
- `tabler:connector` Connector
- `tabler:event-consumer` Event Consumer
- `tabler:event-producer` Event Producer
- `tabler:batch-processor` Batch Processor
- `tabler:schema-registry` Schema Registry
- `tabler:compute-node` Compute Node
- `tabler:cluster` Cluster
- `tabler:virtual-machine` Virtual Machine
- `tabler:container-runtime` Container Runtime
- `tabler:edge-device` Edge Device
- `tabler:on-premises` On-Premises
- `tabler:cloud-network` Cloud Network
- `tabler:region` Region
- `tabler:public-network` Public Network
- `tabler:private-network` Private Network
- `tabler:bastion-host` Bastion Host
- `tabler:nat-gateway` NAT Gateway
- `tabler:dns-server` DNS Server
- `tabler:certificate` Certificate
- `tabler:proxy` Proxy
- `tabler:service-registry` Service Registry
- `tabler:failover` Failover
- `tabler:disaster-recovery` Disaster Recovery
- `tabler:user-group` User Group

### AWS icons

- `aws:ec2` Amazon EC2
- `aws:auto-scaling` Amazon EC2 Auto Scaling
- `aws:lambda` AWS Lambda
- `aws:ecs` Amazon ECS
- `aws:eks` Amazon EKS
- `aws:fargate` AWS Fargate
- `aws:app-runner` AWS App Runner
- `aws:elastic-beanstalk` AWS Elastic Beanstalk
- `aws:batch` AWS Batch
- `aws:ecr` Amazon ECR
- `aws:api-gateway` Amazon API Gateway
- `aws:appsync` AWS AppSync
- `aws:elastic-load-balancing` Elastic Load Balancing
- `aws:s3` Amazon S3
- `aws:ebs` Amazon EBS
- `aws:efs` Amazon EFS
- `aws:rds` Amazon RDS
- `aws:aurora` Amazon Aurora
- `aws:documentdb` Amazon DocumentDB
- `aws:dynamodb` Amazon DynamoDB
- `aws:elasticache` Amazon ElastiCache
- `aws:opensearch` Amazon OpenSearch Service
- `aws:redshift` Amazon Redshift
- `aws:sqs` Amazon SQS
- `aws:sns` Amazon SNS
- `aws:ses` Amazon SES
- `aws:kinesis` Amazon Kinesis
- `aws:msk` Amazon Managed Streaming for Apache Kafka
- `aws:mq` Amazon MQ
- `aws:eventbridge` Amazon EventBridge
- `aws:step-functions` AWS Step Functions
- `aws:cloudfront` Amazon CloudFront
- `aws:route-53` Amazon Route 53
- `aws:vpc` Amazon VPC
- `aws:direct-connect` AWS Direct Connect
- `aws:transit-gateway` AWS Transit Gateway
- `aws:global-accelerator` AWS Global Accelerator
- `aws:iam` AWS IAM
- `aws:cognito` Amazon Cognito
- `aws:kms` AWS Key Management Service
- `aws:secrets-manager` AWS Secrets Manager
- `aws:waf` AWS WAF
- `aws:shield` AWS Shield
- `aws:network-firewall` AWS Network Firewall
- `aws:certificate-manager` AWS Certificate Manager
- `aws:cloudwatch` Amazon CloudWatch
- `aws:cloudtrail` AWS CloudTrail
- `aws:cloudformation` AWS CloudFormation
- `aws:codebuild` AWS CodeBuild
- `aws:codedeploy` AWS CodeDeploy
- `aws:codepipeline` AWS CodePipeline
- `aws:systems-manager` AWS Systems Manager
- `aws:x-ray` AWS X-Ray
- `aws:backup` AWS Backup
- `aws:transfer-family` AWS Transfer Family
- `aws:dms` AWS Database Migration Service
- `aws:iot-core` AWS IoT Core
- `aws:emr` Amazon EMR
- `aws:sagemaker-ai` Amazon SageMaker AI
- `aws:guardduty` Amazon GuardDuty
- `aws:glue` AWS Glue
- `aws:athena` Amazon Athena
- `aws:bedrock` Amazon Bedrock

### Google Cloud icons

- `gcp:compute-engine` Compute Engine
- `gcp:batch` Batch
- `gcp:cloud-gpu` Cloud GPU
- `gcp:cloud-tpu` Cloud TPU
- `gcp:cloud-run` Cloud Run
- `gcp:cloud-functions` Cloud Functions
- `gcp:gke` Google Kubernetes Engine
- `gcp:app-engine` App Engine
- `gcp:artifact-registry` Artifact Registry
- `gcp:api-gateway` API Gateway
- `gcp:apigee` Apigee API Management
- `gcp:cloud-endpoints` Cloud Endpoints
- `gcp:cloud-load-balancing` Cloud Load Balancing
- `gcp:cloud-storage` Cloud Storage
- `gcp:persistent-disk` Persistent Disk
- `gcp:filestore` Filestore
- `gcp:cloud-sql` Cloud SQL
- `gcp:cloud-spanner` Cloud Spanner
- `gcp:firestore` Firestore
- `gcp:bigtable` Bigtable
- `gcp:memorystore` Memorystore
- `gcp:pub-sub` Pub/Sub
- `gcp:eventarc` Eventarc
- `gcp:cloud-tasks` Cloud Tasks
- `gcp:cloud-scheduler` Cloud Scheduler
- `gcp:workflows` Workflows
- `gcp:cloud-cdn` Cloud CDN
- `gcp:cloud-dns` Cloud DNS
- `gcp:vpc` Virtual Private Cloud
- `gcp:cloud-nat` Cloud NAT
- `gcp:cloud-router` Cloud Router
- `gcp:cloud-vpn` Cloud VPN
- `gcp:cloud-interconnect` Cloud Interconnect
- `gcp:network-connectivity-center` Network Connectivity Center
- `gcp:private-service-connect` Private Service Connect
- `gcp:firewall-rules` Cloud Firewall Rules
- `gcp:iam` Identity and Access Management
- `gcp:identity-platform` Identity Platform
- `gcp:kms` Cloud Key Management Service
- `gcp:secret-manager` Secret Manager
- `gcp:cloud-armor` Cloud Armor
- `gcp:certificate-manager` Certificate Manager
- `gcp:security-command-center` Security Command Center
- `gcp:cloud-logging` Cloud Logging
- `gcp:cloud-monitoring` Cloud Monitoring
- `gcp:error-reporting` Error Reporting
- `gcp:profiler` Cloud Profiler
- `gcp:trace` Cloud Trace
- `gcp:cloud-build` Cloud Build
- `gcp:cloud-deploy` Cloud Deploy
- `gcp:cloud-composer` Cloud Composer
- `gcp:dataflow` Dataflow
- `gcp:dataproc` Dataproc
- `gcp:dataplex` Dataplex
- `gcp:datastream` Datastream
- `gcp:database-migration` Database Migration Service
- `gcp:bigquery` BigQuery
- `gcp:vertex-ai` Vertex AI
- `gcp:document-ai` Document AI
- `gcp:speech-to-text` Speech-to-Text
- `gcp:text-to-speech` Text-to-Speech
- `gcp:vision-api` Cloud Vision API

### Kubernetes icons

- `k8s:pod` Pod
- `k8s:deployment` Deployment
- `k8s:stateful-set` StatefulSet
- `k8s:daemon-set` DaemonSet
- `k8s:replica-set` ReplicaSet
- `k8s:job` Job
- `k8s:cron-job` CronJob
- `k8s:hpa` Horizontal Pod Autoscaler
- `k8s:service` Service
- `k8s:ingress` Ingress
- `k8s:network-policy` NetworkPolicy
- `k8s:config-map` ConfigMap
- `k8s:secret` Secret
- `k8s:namespace` Namespace
- `k8s:persistent-volume` PersistentVolume
- `k8s:persistent-volume-claim` PersistentVolumeClaim
- `k8s:storage-class` StorageClass
- `k8s:volume` Volume
- `k8s:service-account` ServiceAccount
- `k8s:role` Role
- `k8s:cluster-role` ClusterRole
- `k8s:custom-resource` CustomResourceDefinition
- `k8s:worker-node` Worker Node
- `k8s:api-server` API Server
- `k8s:controller-manager` Controller Manager
- `k8s:scheduler` Scheduler
- `k8s:kubelet` Kubelet
- `k8s:kube-proxy` Kube Proxy
- `k8s:etcd` etcd Cluster
- `k8s:group` Group
- `k8s:user` User

### AI & ML tools

- `ai:openai` OpenAI
- `ai:anthropic` Anthropic
- `ai:claude` Claude
- `ai:gemini` Gemini
- `ai:mistral-ai` Mistral AI
- `ai:hugging-face` Hugging Face
- `ai:langchain` LangChain
- `ai:langgraph` LangGraph
- `ai:mastra` Mastra
- `ai:openrouter` OpenRouter
- `ai:llamaindex` LlamaIndex
- `ai:ollama` Ollama
- `ai:nvidia` NVIDIA
- `ai:pytorch` PyTorch
- `ai:tensorflow` TensorFlow
- `ai:deepseek` DeepSeek
- `ai:qdrant` Qdrant
- `ai:n8n` n8n
- `ai:grok` Grok
- `ai:qwen` Qwen
- `ai:vllm` vLLM
- `ai:nemotron` NVIDIA Nemotron
- `ai:crewai` CrewAI
- `ai:mcp` MCP
- `ai:litellm` LiteLLM
- `ai:langsmith` LangSmith
- `ai:langfuse` Langfuse
- `ai:phoenix` Arize Phoenix
- `ai:promptfoo` Promptfoo
- `ai:firecrawl` Firecrawl
- `ai:tavily` Tavily
- `ai:braintrust` Braintrust
- `ai:modal` Modal
- `ai:baseten` Baseten
- `ai:ray` Ray
- `ai:bentoml` BentoML
- `ai:dify` Dify
- `ai:langflow` Langflow
- `ai:gradio` Gradio
- `ai:streamlit` Streamlit
- `ai:replicate` Replicate
- `ai:mlflow` MLflow
- `ai:kubeflow` Kubeflow
- `ai:jupyter` Jupyter

### Databases & messaging

- `data:postgresql` PostgreSQL
- `data:mysql` MySQL
- `data:mongodb` MongoDB
- `data:redis` Redis
- `data:sqlite` SQLite
- `data:mariadb` MariaDB
- `data:cassandra` Apache Cassandra
- `data:clickhouse` ClickHouse
- `data:elasticsearch` Elasticsearch
- `data:neo4j` Neo4j
- `data:snowflake` Snowflake
- `data:databricks` Databricks
- `data:supabase` Supabase
- `data:firebase` Firebase
- `data:kafka` Apache Kafka
- `data:rabbitmq` RabbitMQ
- `data:airflow` Apache Airflow
- `data:minio` MinIO
- `data:apache-spark` Apache Spark
- `data:milvus` Milvus
- `data:duckdb` DuckDB
- `data:dagster` Dagster
- `data:prefect` Prefect
- `data:temporal` Temporal
- `data:memcached` Memcached
- `data:oracle` Oracle Database
- `data:sql-server` SQL Server
- `data:cockroachdb` CockroachDB
- `data:influxdb` InfluxDB
- `data:timescaledb` TimescaleDB
- `data:nats` NATS
- `data:apache-pulsar` Apache Pulsar
- `data:apache-flink` Apache Flink
- `data:apache-hadoop` Apache Hadoop
- `data:dbt` dbt
- `data:airbyte` Airbyte
- `data:couchdb` Apache CouchDB
- `data:scylladb` ScyllaDB
- `data:opensearch` OpenSearch
- `data:tidb` TiDB
- `data:etcd` etcd
- `data:zookeeper` Apache ZooKeeper
- `data:fivetran` Fivetran
- `data:apache-nifi` Apache NiFi
- `data:trino` Trino
- `data:presto` Presto
- `data:tableau` Tableau
- `data:looker` Looker
- `data:power-bi` Power BI
- `data:metabase` Metabase
- `data:superset` Apache Superset
- `data:celery` Celery
- `data:mqtt` MQTT
- `data:meilisearch` Meilisearch
- `data:typesense` Typesense

### DevOps & observability

- `ops:docker` Docker
- `ops:terraform` Terraform
- `ops:ansible` Ansible
- `ops:jenkins` Jenkins
- `ops:github-actions` GitHub Actions
- `ops:gitlab` GitLab
- `ops:argocd` Argo CD
- `ops:helm` Helm
- `ops:istio` Istio
- `ops:envoy` Envoy Proxy
- `ops:nginx` NGINX
- `ops:kong` Kong
- `ops:vault` Vault
- `ops:cloudflare` Cloudflare
- `ops:keycloak` Keycloak
- `ops:stripe` Stripe
- `ops:kubernetes` Kubernetes
- `ops:vercel` Vercel
- `ops:github` GitHub
- `ops:prometheus` Prometheus
- `ops:grafana` Grafana
- `ops:datadog` Datadog
- `ops:sentry` Sentry
- `ops:opentelemetry` OpenTelemetry
- `ops:haproxy` HAProxy
- `ops:traefik` Traefik
- `ops:apache-http` Apache HTTP Server
- `ops:caddy` Caddy
- `ops:jaeger` Jaeger
- `ops:loki` Grafana Loki
- `ops:kibana` Kibana
- `ops:logstash` Logstash
- `ops:new-relic` New Relic
- `ops:pagerduty` PagerDuty
- `ops:splunk` Splunk
- `ops:consul` Consul
- `ops:nomad` Nomad
- `ops:pulumi` Pulumi
- `ops:circleci` CircleCI
- `ops:bitbucket` Bitbucket
- `ops:auth0` Auth0
- `ops:okta` Okta
- `ops:slack` Slack
- `ops:twilio` Twilio
- `ops:mailgun` Mailgun
- `ops:openshift` OpenShift
- `ops:jira` Jira
- `ops:confluence` Confluence
- `ops:salesforce` Salesforce
- `ops:sap` SAP
- `ops:hubspot` HubSpot
- `ops:zendesk` Zendesk
- `ops:podman` Podman
- `ops:containerd` containerd
- `ops:portainer` Portainer
- `ops:harbor` Harbor
- `ops:argo` Argo
- `ops:flux` Flux
- `ops:k3s` K3s
- `ops:rancher` Rancher
- `ops:linkerd` Linkerd
- `ops:vagrant` Vagrant
- `ops:packer` Packer
- `ops:git` Git
- `ops:sonarqube` SonarQube
- `ops:artifactory` Artifactory
- `ops:trivy` Trivy
- `ops:snyk` Snyk
- `ops:falco` Falco
- `ops:tailscale` Tailscale
- `ops:wireguard` WireGuard
- `ops:openvpn` OpenVPN
- `ops:netlify` Netlify
- `ops:digitalocean` DigitalOcean
- `ops:railway` Railway
- `ops:render` Render
- `ops:heroku` Heroku
- `ops:appwrite` Appwrite
- `ops:pocketbase` PocketBase
- `ops:clerk` Clerk
- `ops:supertokens` SuperTokens
- `ops:paypal` PayPal
- `ops:resend` Resend
- `ops:postman` Postman
- `ops:swagger` Swagger
- `ops:openapi` OpenAPI
- `ops:insomnia` Insomnia
- `ops:figma` Figma
- `ops:notion` Notion
- `ops:discord` Discord
- `ops:telegram` Telegram
- `ops:whatsapp` WhatsApp
- `ops:zoom` Zoom
- `ops:wordpress` WordPress
- `ops:shopify` Shopify
- `ops:strapi` Strapi
- `ops:sanity` Sanity
- `ops:contentful` Contentful
- `ops:zapier` Zapier
- `ops:posthog` PostHog
- `ops:google-analytics` Google Analytics
- `ops:mixpanel` Mixpanel
- `ops:ubuntu` Ubuntu
- `ops:debian` Debian
- `ops:windows` Windows
- `ops:apple` Apple
- `ops:pm2` PM2
- `ops:tomcat` Tomcat
- `ops:gunicorn` Gunicorn

### Languages & frameworks

- `dev:nodejs` Node.js
- `dev:python` Python
- `dev:go` Go
- `dev:rust` Rust
- `dev:java` Java
- `dev:spring-boot` Spring Boot
- `dev:nextjs` Next.js
- `dev:fastapi` FastAPI
- `dev:django` Django
- `dev:nestjs` NestJS
- `dev:graphql` GraphQL
- `dev:grpc` gRPC
- `dev:react` React
- `dev:tailwindcss` Tailwind CSS
- `dev:vite` Vite
- `dev:typescript` TypeScript
- `dev:javascript` JavaScript
- `dev:dotnet` .NET
- `dev:vue` Vue
- `dev:angular` Angular
- `dev:express` Express
- `dev:flask` Flask
- `dev:laravel` Laravel
- `dev:rails` Ruby on Rails
- `dev:svelte` Svelte
- `dev:flutter` Flutter
- `dev:kotlin` Kotlin
- `dev:swift` Swift
- `dev:android` Android
- `dev:ios` iOS
- `dev:linux` Linux
- `dev:nuxt` Nuxt
- `dev:astro` Astro
- `dev:remix` Remix
- `dev:solidjs` SolidJS
- `dev:qwik` Qwik
- `dev:bootstrap` Bootstrap
- `dev:mui` MUI
- `dev:html5` HTML5
- `dev:css3` CSS3
- `dev:sass` Sass
- `dev:redux` Redux
- `dev:zod` Zod
- `dev:bun` Bun
- `dev:deno` Deno
- `dev:fastify` Fastify
- `dev:hono` Hono
- `dev:php` PHP
- `dev:ruby` Ruby
- `dev:elixir` Elixir
- `dev:scala` Scala
- `dev:symfony` Symfony
- `dev:spring` Spring
- `dev:webassembly` WebAssembly
- `dev:reactnative` React Native
- `dev:expo` Expo
- `dev:dart` Dart
- `dev:electron` Electron
- `dev:tauri` Tauri
- `dev:prisma` Prisma
- `dev:drizzle` Drizzle
- `dev:typeorm` TypeORM
- `dev:sequelize` Sequelize
- `dev:trpc` tRPC
- `dev:sidekiq` Sidekiq
- `dev:jest` Jest
- `dev:vitest` Vitest
- `dev:playwright` Playwright
- `dev:cypress` Cypress
- `dev:selenium` Selenium
- `dev:storybook` Storybook
- `dev:pytest` pytest
- `dev:junit` JUnit
- `dev:eslint` ESLint
- `dev:prettier` Prettier
- `dev:npm` npm
- `dev:pnpm` pnpm
- `dev:yarn` Yarn
- `dev:gradle` Gradle
- `dev:webpack` Webpack
- `dev:turbo` Turborepo
- `dev:nx` Nx
- `dev:intellij-idea` IntelliJ IDEA
- `dev:cursor` Cursor

### More Lucide icons

- `lc:server-cog` Server Cog
- `lc:server-crash` Server Crash
- `lc:server-nas` Server Nas
- `lc:server-off` Server Off
- `lc:server-plus` Server Plus
- `lc:cpu-ai` Cpu Ai
- `lc:microchip` Microchip
- `lc:circuit-board` Circuit Board
- `lc:hard-drive-download` Hard Drive Download
- `lc:hard-drive-upload` Hard Drive Upload
- `lc:power` Power
- `lc:database-arrow-down` Database Arrow Down
- `lc:database-arrow-up` Database Arrow Up
- `lc:database-check` Database Check
- `lc:database-cog` Database Cog
- `lc:database-search` Database Search
- `lc:database-x` Database X
- `lc:table` Table
- `lc:table-2` Table 2
- `lc:table-properties` Table Properties
- `lc:sheet` Sheet
- `lc:save` Save
- `lc:archive` Archive
- `lc:vault` Vault
- `lc:barrel` Barrel
- `lc:cloud-backup` Cloud Backup
- `lc:cloud-check` Cloud Check
- `lc:cloud-download` Cloud Download
- `lc:cloud-upload` Cloud Upload
- `lc:cloud-sync` Cloud Sync
- `lc:cloud-off` Cloud Off
- `lc:router` Router
- `lc:ethernet-port` Ethernet Port
- `lc:antenna` Antenna
- `lc:satellite` Satellite
- `lc:satellite-dish` Satellite Dish
- `lc:signal` Signal
- `lc:wifi-cog` Wifi Cog
- `lc:wifi-lock` Wifi Lock
- `lc:wifi-off` Wifi Off
- `lc:globe-lock` Globe Lock
- `lc:globe-code` Globe Code
- `lc:globe-check` Globe Check
- `lc:earth-lock` Earth Lock
- `lc:link` Link
- `lc:link-2` Link 2
- `lc:unlink` Unlink
- `lc:plug` Plug
- `lc:plug-2` Plug 2
- `lc:usb` Usb
- `lc:bluetooth` Bluetooth
- `lc:nfc` Nfc
- `lc:rss` Rss
- `lc:tower-control` Tower Control
- `lc:chart-network` Chart Network
- `lc:split` Split
- `lc:merge` Merge
- `lc:shuffle` Shuffle
- `lc:repeat` Repeat
- `lc:refresh-cw` Refresh Cw
- `lc:refresh-ccw` Refresh Ccw
- `lc:combine` Combine
- `lc:group` Group
- `lc:ungroup` Ungroup
- `lc:git-fork` Git Fork
- `lc:git-merge` Git Merge
- `lc:git-commit-horizontal` Git Commit Horizontal
- `lc:git-compare` Git Compare
- `lc:git-graph` Git Graph
- `lc:git-pull-request-draft` Git Pull Request Draft
- `lc:milestone` Milestone
- `lc:signpost` Signpost
- `lc:toggle-left` Toggle Left
- `lc:toggle-right` Toggle Right
- `lc:funnel` Funnel
- `lc:list-filter` List Filter
- `lc:arrow-left-right` Arrow Left Right
- `lc:arrow-right-left` Arrow Right Left
- `lc:arrow-up-down` Arrow Up Down
- `lc:import` Import
- `lc:upload` Upload
- `lc:download` Download
- `lc:share-2` Share 2
- `lc:log-in` Log In
- `lc:log-out` Log Out
- `lc:circle-dot-dashed` Circle Dot Dashed
- `lc:infinity` Infinity
- `lc:inbox` Inbox
- `lc:mails` Mails
- `lc:mail-check` Mail Check
- `lc:mail-open` Mail Open
- `lc:message-square` Message Square
- `lc:message-square-code` Message Square Code
- `lc:message-square-text` Message Square Text
- `lc:messages-square` Messages Square
- `lc:message-circle` Message Circle
- `lc:bell` Bell
- `lc:bell-off` Bell Off
- `lc:megaphone` Megaphone
- `lc:phone` Phone
- `lc:phone-call` Phone Call
- `lc:headset` Headset
- `lc:at-sign` At Sign
- `lc:file` File
- `lc:file-text` File Text
- `lc:file-code` File Code
- `lc:file-cog` File Cog
- `lc:file-key` File Key
- `lc:file-lock` File Lock
- `lc:file-search` File Search
- `lc:file-chart-column` File Chart Column
- `lc:file-spreadsheet` File Spreadsheet
- `lc:file-archive` File Archive
- `lc:file-check` File Check
- `lc:file-clock` File Clock
- `lc:file-terminal` File Terminal
- `lc:file-input` File Input
- `lc:file-output` File Output
- `lc:file-database` File Database
- `lc:files` Files
- `lc:folder` Folder
- `lc:folder-open` Folder Open
- `lc:folder-cog` Folder Cog
- `lc:folder-code` Folder Code
- `lc:folder-tree` Folder Tree
- `lc:folder-lock` Folder Lock
- `lc:folder-sync` Folder Sync
- `lc:folder-archive` Folder Archive
- `lc:folder-key` Folder Key
- `lc:clipboard-list` Clipboard List
- `lc:clipboard-check` Clipboard Check
- `lc:book` Book
- `lc:book-open` Book Open
- `lc:library` Library
- `lc:notebook-text` Notebook Text
- `lc:scroll` Scroll
- `lc:receipt` Receipt
- `lc:receipt-text` Receipt Text
- `lc:newspaper` Newspaper
- `lc:terminal` Terminal
- `lc:code` Code
- `lc:brackets` Brackets
- `lc:bug` Bug
- `lc:bug-play` Bug Play
- `lc:variable` Variable
- `lc:regex` Regex
- `lc:square-function` Square Function
- `lc:parentheses` Parentheses
- `lc:square-code` Square Code
- `lc:component` Component
- `lc:package` Package
- `lc:package-2` Package 2
- `lc:package-check` Package Check
- `lc:package-search` Package Search
- `lc:puzzle` Puzzle
- `lc:toy-brick` Toy Brick
- `lc:toolbox` Toolbox
- `lc:hammer` Hammer
- `lc:cog` Cog
- `lc:settings` Settings
- `lc:settings-2` Settings 2
- `lc:sliders-horizontal` Sliders Horizontal
- `lc:command` Command
- `lc:keyboard` Keyboard
- `lc:shield-ban` Shield Ban
- `lc:shield-cog` Shield Cog
- `lc:shield-user` Shield User
- `lc:shield-x` Shield X
- `lc:shield-exclamation-point` Shield Exclamation Point
- `lc:shield-keyhole` Shield Keyhole
- `lc:shield-lock` Shield Lock
- `lc:lock` Lock
- `lc:lock-open` Lock Open
- `lc:key` Key
- `lc:key-square` Key Square
- `lc:scan` Scan
- `lc:scan-eye` Scan Eye
- `lc:scan-face` Scan Face
- `lc:scan-search` Scan Search
- `lc:scan-text` Scan Text
- `lc:id-card` Id Card
- `lc:badge-check` Badge Check
- `lc:user-check` User Check
- `lc:user-cog` User Cog
- `lc:user-key` User Key
- `lc:user-lock` User Lock
- `lc:user-search` User Search
- `lc:user-plus` User Plus
- `lc:user-shield` User Shield
- `lc:user-round` User Round
- `lc:contact` Contact
- `lc:door-closed-locked` Door Closed Locked
- `lc:siren` Siren
- `lc:eye` Eye
- `lc:eye-off` Eye Off
- `lc:chart-area` Chart Area
- `lc:chart-bar` Chart Bar
- `lc:chart-column` Chart Column
- `lc:chart-line` Chart Line
- `lc:chart-pie` Chart Pie
- `lc:chart-scatter` Chart Scatter
- `lc:chart-gantt` Chart Gantt
- `lc:chart-no-axes-column` Chart No Axes Column
- `lc:circle-gauge` Circle Gauge
- `lc:trending-up` Trending Up
- `lc:trending-down` Trending Down
- `lc:heart-pulse` Heart Pulse
- `lc:alarm-clock` Alarm Clock
- `lc:clock` Clock
- `lc:timer` Timer
- `lc:hourglass` Hourglass
- `lc:square-activity` Square Activity
- `lc:triangle-exclamation-point` Triangle Exclamation Point
- `lc:octagon-exclamation-point` Octagon Exclamation Point
- `lc:circle-exclamation-point` Circle Exclamation Point
- `lc:circle-check` Circle Check
- `lc:circle-x` Circle X
- `lc:circle-play` Circle Play
- `lc:circle-pause` Circle Pause
- `lc:circle-stop` Circle Stop
- `lc:circle-question-mark` Circle Question Mark
- `lc:info` Info
- `lc:ban` Ban
- `lc:calendar` Calendar
- `lc:calendar-check` Calendar Check
- `lc:calendar-sync` Calendar Sync
- `lc:brain` Brain
- `lc:brain-cog` Brain Cog
- `lc:sparkles` Sparkles
- `lc:wand-sparkles` Wand Sparkles
- `lc:bot-message-square` Bot Message Square
- `lc:audio-lines` Audio Lines
- `lc:audio-waveform` Audio Waveform
- `lc:image` Image
- `lc:mic` Mic
- `lc:speech` Speech
- `lc:languages` Languages
- `lc:lightbulb` Lightbulb
- `lc:target` Target
- `lc:tablet` Tablet
- `lc:tablet-smartphone` Tablet Smartphone
- `lc:laptop-minimal` Laptop Minimal
- `lc:monitor-cloud` Monitor Cloud
- `lc:monitor-check` Monitor Check
- `lc:monitor-activity` Monitor Activity
- `lc:tv` Tv
- `lc:printer` Printer
- `lc:qr-code` Qr Code
- `lc:scan-barcode` Scan Barcode
- `lc:barcode` Barcode
- `lc:layout-dashboard` Layout Dashboard
- `lc:layout-grid` Layout Grid
- `lc:layout-template` Layout Template
- `lc:layout-list` Layout List
- `lc:panel-left` Panel Left
- `lc:camera` Camera
- `lc:video` Video
- `lc:webcam` Webcam
- `lc:watch` Watch
- `lc:gamepad-2` Gamepad 2
- `lc:map-pin` Map Pin
- `lc:map` Map
- `lc:shopping-cart` Shopping Cart
- `lc:shopping-bag` Shopping Bag
- `lc:wallet` Wallet
- `lc:banknote` Banknote
- `lc:coins` Coins
- `lc:handshake` Handshake
- `lc:briefcase` Briefcase
- `lc:building` Building
- `lc:building-complex` Building Complex
- `lc:factory` Factory
- `lc:hospital` Hospital
- `lc:school` School
- `lc:house` House
- `lc:truck` Truck
- `lc:ship` Ship
- `lc:plane` Plane
- `lc:car` Car
- `lc:scale` Scale
- `lc:tag` Tag
- `lc:tags` Tags
- `lc:ticket` Ticket
- `lc:percent` Percent
- `lc:rocket` Rocket
- `lc:flag` Flag
- `lc:calculator` Calculator
- `lc:presentation` Presentation
- `lc:flask-conical` Flask Conical
- `lc:test-tubes` Test Tubes
- `lc:microscope` Microscope
- `lc:flame` Flame
- `lc:snowflake` Snowflake
- `lc:recycle` Recycle
- `lc:trash` Trash
- `lc:life-buoy` Life Buoy
- `lc:list` List
- `lc:list-checks` List Checks
- `lc:list-ordered` List Ordered
- `lc:list-todo` List Todo
- `lc:kanban` Kanban
- `lc:square-kanban` Square Kanban
- `lc:grid-3x-3` Grid 3x 3
- `lc:columns-3` Columns 3
- `lc:rows-3` Rows 3
- `lc:square-stack` Square Stack
- `lc:square-dashed` Square Dashed
- `lc:circle` Circle
- `lc:square` Square
- `lc:hexagon` Hexagon
- `lc:triangle` Triangle
- `lc:diamond` Diamond
- `lc:cylinder` Cylinder
- `lc:cuboid` Cuboid
- `lc:sigma` Sigma
- `lc:star` Star
- `lc:play` Play
- `lc:loader` Loader
- `lc:timer-reset` Timer Reset

### More Tabler icons

- `tb:access-point` Access Point
- `tb:api` Api
- `tb:api-book` Api Book
- `tb:ai` Ai
- `tb:ai-agent` Ai Agent
- `tb:ai-agents` Ai Agents
- `tb:ai-gateway` Ai Gateway
- `tb:serverless` Serverless
- `tb:load-balancer` Load Balancer
- `tb:topology-bus` Topology Bus
- `tb:topology-complex` Topology Complex
- `tb:topology-full` Topology Full
- `tb:topology-full-hierarchy` Topology Full Hierarchy
- `tb:topology-ring` Topology Ring
- `tb:topology-ring-2` Topology Ring 2
- `tb:topology-ring-3` Topology Ring 3
- `tb:topology-star` Topology Star
- `tb:topology-star-2` Topology Star 2
- `tb:topology-star-ring` Topology Star Ring
- `tb:topology-star-ring-2` Topology Star Ring 2
- `tb:http-connect` Http Connect
- `tb:http-delete` Http Delete
- `tb:http-get` Http Get
- `tb:http-head` Http Head
- `tb:http-options` Http Options
- `tb:http-patch` Http Patch
- `tb:http-post` Http Post
- `tb:http-put` Http Put
- `tb:json` Json
- `tb:csv` Csv
- `tb:sql` Sql
- `tb:binary-tree-2` Binary Tree 2
- `tb:cylinder` Cylinder
- `tb:database` Database
- `tb:database-share` Database Share
- `tb:database-code` Database Code
- `tb:database-leak` Database Leak
- `tb:server` Server
- `tb:server-2` Server 2
- `tb:server-bolt` Server Bolt
- `tb:cloud-code` Cloud Code
- `tb:cloud-data-connection` Cloud Data Connection
- `tb:cloud-lock` Cloud Lock
- `tb:cloud-key` Cloud Key
- `tb:cloud-search` Cloud Search
- `tb:cloud-share` Cloud Share
- `tb:cloud-bolt` Cloud Bolt
- `tb:device-desktop-analytics` Device Desktop Analytics
- `tb:device-desktop-code` Device Desktop Code
- `tb:device-cctv` Device Cctv
- `tb:device-sim` Device Sim
- `tb:device-sd-card` Device Sd Card
- `tb:device-workstation` Device Workstation
- `tb:device-remote` Device Remote
- `tb:device-floppy` Device Floppy
- `tb:device-usb` Device Usb
- `tb:device-mobile-code` Device Mobile Code
- `tb:device-mobile-message` Device Mobile Message
- `tb:device-tablet-code` Device Tablet Code
- `tb:devices` Devices
- `tb:devices-2` Devices 2
- `tb:devices-code` Devices Code
- `tb:devices-pc` Devices Pc
- `tb:git-cherry-pick` Git Cherry Pick
- `tb:git-merge-queue` Git Merge Queue
- `tb:git-commit` Git Commit
- `tb:logic-and` Logic And
- `tb:logic-or` Logic Or
- `tb:logic-not` Logic Not
- `tb:logic-nand` Logic Nand
- `tb:logic-nor` Logic Nor
- `tb:logic-xor` Logic Xor
- `tb:hierarchy-2` Hierarchy 2
- `tb:hierarchy-3` Hierarchy 3
- `tb:arrows-join` Arrows Join
- `tb:arrows-shuffle` Arrows Shuffle
- `tb:arrows-exchange` Arrows Exchange
- `tb:arrows-random` Arrows Random
- `tb:arrows-diff` Arrows Diff
- `tb:arrows-transfer-up` Arrows Transfer Up
- `tb:arrows-transfer-down` Arrows Transfer Down
- `tb:relation-one-to-one` Relation One To One
- `tb:relation-one-to-many` Relation One To Many
- `tb:table-alias` Table Alias
- `tb:table-export` Table Export
- `tb:table-import` Table Import
- `tb:table-column` Table Column
- `tb:table-row` Table Row
- `tb:table-shortcut` Table Shortcut
- `tb:table-options` Table Options
- `tb:stack` Stack
- `tb:stack-3` Stack 3
- `tb:stack-push` Stack Push
- `tb:stack-pop` Stack Pop
- `tb:transfer` Transfer
- `tb:transfer-in` Transfer In
- `tb:transfer-out` Transfer Out
- `tb:transaction-dollar` Transaction Dollar
- `tb:lambda` Lambda
- `tb:math-function` Math Function
- `tb:function` Function
- `tb:file-lambda` File Lambda
- `tb:file-function` File Function
- `tb:world` World
- `tb:world-www` World Www
- `tb:world-code` World Code
- `tb:world-download` World Download
- `tb:world-upload` World Upload
- `tb:world-share` World Share
- `tb:world-search` World Search
- `tb:world-bolt` World Bolt
- `tb:lock-password` Lock Password
- `tb:lock-code` Lock Code
- `tb:password` Password
- `tb:password-user` Password User
- `tb:password-fingerprint` Password Fingerprint
- `tb:shield-code` Shield Code
- `tb:shield-key` Shield Key
- `tb:shield-search` Shield Search
- `tb:shield-bolt` Shield Bolt
- `tb:certificate` Certificate
- `tb:certificate-2` Certificate 2
- `tb:rubber-stamp` Rubber Stamp
- `tb:license` License
- `tb:fingerprint-scan` Fingerprint Scan
- `tb:building-bank` Building Bank
- `tb:building-store` Building Store
- `tb:building-warehouse` Building Warehouse
- `tb:building-factory-2` Building Factory 2
- `tb:building-hospital` Building Hospital
- `tb:building-broadcast-tower` Building Broadcast Tower
- `tb:building-skyscraper` Building Skyscraper
- `tb:building-community` Building Community
- `tb:building-airport` Building Airport
- `tb:building-cog` Building Cog
- `tb:buildings` Buildings
- `tb:message-code` Message Code
- `tb:messages` Messages
- `tb:robot` Robot
- `tb:robot-face` Robot Face
- `tb:user-code` User Code
- `tb:user-scan` User Scan
- `tb:spy` Spy
- `tb:report-analytics` Report Analytics
- `tb:report-search` Report Search
- `tb:report-money` Report Money
- `tb:cell-signal-5` Cell Signal 5
- `tb:signal-4g` Signal 4g
- `tb:signal-5g` Signal 5g
- `tb:signal-lte` Signal Lte
- `tb:antenna-bars-5` Antenna Bars 5
- `tb:broadcast` Broadcast
- `tb:versions` Versions
- `tb:timeline` Timeline
- `tb:subtask` Subtask
- `tb:source-code` Source Code
- `tb:container` Container
- `tb:components` Components
- `tb:cube` Cube
- `tb:cube-send` Cube Send
- `tb:hexagons` Hexagons
- `tb:box-model` Box Model
- `tb:blocks` Blocks
- `tb:packages` Packages
- `tb:package-export` Package Export
- `tb:package-import` Package Import
- `tb:protocol` Protocol
- `tb:pipeline` Pipeline
- `tb:matrix` Matrix
- `tb:vector` Vector
- `tb:vector-triangle` Vector Triangle
- `tb:outbound` Outbound
- `tb:script` Script
- `tb:settings-automation` Settings Automation
- `tb:settings-code` Settings Code
- `tb:adjustments-horizontal` Adjustments Horizontal
- `tb:test-pipe` Test Pipe
- `tb:test-pipe-2` Test Pipe 2
- `tb:tournament` Tournament
- `tb:spider` Spider
- `tb:virus-search` Virus Search
- `tb:traffic-lights` Traffic Lights
- `tb:barrier-block` Barrier Block
- `tb:wall` Wall
- `tb:progress` Progress
- `tb:progress-check` Progress Check
- `tb:progress-bolt` Progress Bolt
- `tb:replace` Replace
- `tb:code-dots` Code Dots
- `tb:code-variable` Code Variable
- `tb:code-ai` Code Ai
- `tb:codeblock` Codeblock
- `tb:truck-delivery` Truck Delivery
- `tb:tool` Tool
- `tb:tools` Tools
- `tb:credit-card-pay` Credit Card Pay
- `tb:cash-register` Cash Register
- `tb:chart-dots-2` Chart Dots 2
- `tb:chart-sankey` Chart Sankey
- `tb:chart-histogram` Chart Histogram
- `tb:chart-treemap` Chart Treemap
- `tb:chart-funnel` Chart Funnel
- `tb:chart-infographic` Chart Infographic
- `tb:chart-candle` Chart Candle
- `tb:chart-radar` Chart Radar
- `tb:alert-hexagon` Alert Hexagon
- `tb:bell-ringing` Bell Ringing
- `tb:bucket` Bucket
- `tb:clock-play` Clock Play
- `tb:clock-cog` Clock Cog
- `tb:calendar-event` Calendar Event
- `tb:calendar-time` Calendar Time
- `tb:file-certificate` File Certificate
- `tb:file-invoice` File Invoice
- `tb:file-rss` File Rss
- `tb:file-delta` File Delta
- `tb:file-zip` File Zip
- `tb:file-code-2` File Code 2
- `tb:cookie` Cookie
- `tb:puzzle-2` Puzzle 2
- `tb:refresh-dot` Refresh Dot
- `tb:route-scan` Route Scan
- `tb:route-square` Route Square
- `tb:route-alt-left` Route Alt Left
- `tb:analyze` Analyze
- `tb:heart-rate-monitor` Heart Rate Monitor
- `tb:zoom-code` Zoom Code
- `tb:circles-relation` Circles Relation
- `tb:circuit-switch-closed` Circuit Switch Closed
- `tb:math-function-y` Math Function Y
- `tb:switch-horizontal` Switch Horizontal
- `tb:switch-3` Switch 3
- `tb:transition-right` Transition Right
- `tb:webhook-off` Webhook Off
- `tb:gauge` Gauge
- `tb:dashboard` Dashboard
- `tb:cpu` Cpu
- `tb:waveform` Waveform
- `tb:waves-electricity` Waves Electricity
- `tb:perspective` Perspective
- `tb:note` Note
- `tb:checklist` Checklist
- `tb:mailbox` Mailbox
- `tb:send` Send
- `tb:speakerphone` Speakerphone
- `tb:id-badge-2` Id Badge 2
- `tb:user-shield` User Shield
- `tb:lifebuoy` Lifebuoy
- `tb:scan-traces` Scan Traces
- `tb:scan-cube` Scan Cube
- `tb:viewfinder` Viewfinder
- `tb:text-scan-2` Text Scan 2
- `tb:bandage` Bandage
- `tb:building-bridge` Building Bridge
- `tb:building-tunnel` Building Tunnel
