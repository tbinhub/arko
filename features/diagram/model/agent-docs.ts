import { nodeLibraryGroups } from "@/features/diagram/library/node-library";
import { connectionColorPresets } from "@/features/diagram/edges/connection/connection-edge.types";
import { componentColorPresets } from "@/features/diagram/nodes/component/component-node.types";
import { groupColors } from "@/features/diagram/nodes/group/group-node.colors";
import {
    ARKO_SPEC_FORMAT,
    ARKO_SPEC_MAX_EDGES,
    ARKO_SPEC_MAX_NODES,
    ARKO_SPEC_VERSION,
    specDirections,
    specEdgeArrows,
    specEdgeShapes,
    specSpacings,
} from "./arko-spec";
import { getIconCatalog } from "./icon-catalog";

// A small diagram used as the example in the guide
// A test builds it so the example can never be wrong
export const agentGuideExample = {
    format: ARKO_SPEC_FORMAT,
    version: ARKO_SPEC_VERSION,
    title: "Orders platform",
    groups: [
        { id: "backend", label: "Backend", color: "blue" },
        { id: "data", label: "Data", group: "backend", color: "amber" },
    ],
    nodes: [
        { id: "web", label: "Web app", icon: "app-window", color: "indigo" },
        { id: "gateway", label: "API gateway", icon: "waypoints", color: "indigo" },
        {
            id: "orders",
            label: "Orders",
            icon: "dev:spring-boot",
            group: "backend",
            color: "green",
        },
        {
            id: "queue",
            label: "Order events",
            icon: "data:kafka",
            group: "backend",
            color: "green",
        },
        { id: "db", label: "Orders DB", icon: "data:postgresql", group: "data" },
        { id: "cache", label: "Cache", icon: "data:redis", group: "data" },
    ],
    edges: [
        { from: "web", to: "gateway", label: "https" },
        { from: "gateway", to: "orders", label: "rest" },
        { from: "orders", to: "db", label: "sql" },
        { from: "orders", to: "cache" },
        { from: "orders", to: "queue", label: "publish", line: "dashed" },
    ],
};

const iconPrefixes = [
    [
        "no prefix",
        "Generic shapes such as box, server, database, user, globe, cloud, queue like icons",
    ],
    [
        "tabler:",
        "Generic software and AI ideas such as tabler:ai-agent, tabler:saga, tabler:cluster",
    ],
    ["aws:", "Amazon Web Services"],
    ["gcp:", "Google Cloud"],
    ["azure:", "Microsoft Azure"],
    ["k8s:", "Kubernetes objects"],
    ["ai:", "AI tools and model providers"],
    ["data:", "Databases, streaming and data tools"],
    ["ops:", "DevOps, networking, monitoring and security tools"],
    ["dev:", "Languages and frameworks"],
];

function quoted(values: readonly string[]) {
    return values.map((value) => `\`${value}\``).join(", ");
}

// The generic building blocks of the library with the icon each one uses
function buildingBlocks() {
    const group = nodeLibraryGroups[0];
    return group.items.map((item) => `| ${item.label} | \`${item.iconName}\` |`).join("\n");
}

function guideBody() {
    return `# Draw diagrams for Arko

Arko is a diagram editor for software architecture. You describe a diagram in a short JSON file and Arko turns it into a finished diagram. Arko places every node, sizes every group and routes every line, so **never write coordinates or sizes**.

The user opens the file with the **Import** button in Arko. The file can have any name that ends with \`.arko\`.

## Steps

1. Work out the components and how they connect. When you are given an image, read every box, label, arrow and grouping from it.
2. Pick an icon for every component from the icon list. Use the exact name.
3. Write the JSON file in the format below. Save it with the \`.arko\` extension, for example \`payments.arko\`. If you cannot write files, print the JSON in one code block so the user can save it.
4. Tell the user to open Arko, choose **Import** and pick the file.
5. If the user pastes an error from Arko, fix every problem it lists and write the file again. Arko lists all problems at once.

## Format

\`\`\`json
{
  "format": "${ARKO_SPEC_FORMAT}",
  "version": ${ARKO_SPEC_VERSION},
  "title": "Diagram title",
  "nodes": [],
  "groups": [],
  "edges": []
}
\`\`\`

Top level fields

| Field | Meaning |
| --- | --- |
| \`format\` | Always \`"${ARKO_SPEC_FORMAT}"\` |
| \`version\` | Always \`${ARKO_SPEC_VERSION}\` |
| \`title\` | Name of the diagram, up to 80 characters |
| \`direction\` | ${quoted(specDirections)}. Leave it out for \`auto\`. Use \`vertical\` for hierarchies and org charts |
| \`spacing\` | ${quoted(specSpacings)}. Leave it out for \`normal\` |
| \`nodes\` | The components. At least one |
| \`groups\` | Optional boxes that hold nodes and other groups |
| \`edges\` | Optional lines between nodes |

Node fields

| Field | Meaning |
| --- | --- |
| \`id\` | Unique short id such as \`orders-api\`. Ids are shared by nodes and groups |
| \`label\` | Text on the node, up to 80 characters. Keep it to one to three words |
| \`icon\` | Exact icon name from the icon list. Leave it out for a plain \`box\` |
| \`group\` | Id of the group this node sits in |
| \`color\` | ${quoted(componentColorPresets)} |
| \`description\` | Optional note up to 240 characters. It shows in the editor panel and not on the canvas |

Group fields

| Field | Meaning |
| --- | --- |
| \`id\` | Unique id |
| \`label\` | Title of the group |
| \`group\` | Id of the group that holds this group, to nest groups |
| \`color\` | ${quoted(groupColors)} |

Edge fields

| Field | Meaning |
| --- | --- |
| \`from\`, \`to\` | Ids of two nodes. A line can not start or end at a group |
| \`label\` | Short text on the line, up to 80 characters |
| \`color\` | ${quoted(connectionColorPresets)} |
| \`line\` | \`solid\`, \`dashed\` or \`dotted\`. Default \`solid\` |
| \`shape\` | ${quoted(specEdgeShapes)}. Default \`bezier\` |
| \`arrow\` | ${quoted(specEdgeArrows)}. Default \`forward\` which points at \`to\` |
| \`animated\` | \`true\` makes the line flow. Use it rarely |

A diagram can have up to ${ARKO_SPEC_MAX_NODES} nodes and groups and ${ARKO_SPEC_MAX_EDGES} lines.

## Icons

Use the exact name from the icon list. The name tells you where the icon comes from.

| Prefix | Icons |
| --- | --- |
${iconPrefixes.map(([prefix, text]) => `| ${prefix === "no prefix" ? prefix : `\`${prefix}\``} | ${text} |`).join("\n")}

Pick the most specific icon that fits. Use a brand icon when the real product is known, for example \`data:postgresql\` for PostgreSQL and \`aws:s3\` for Amazon S3. Use a generic icon for an idea, for example \`waypoints\` for an API gateway. Never invent a name. When nothing fits, use \`box\`.

Names are checked strictly. Arko accepts a few extra spellings such as \`postgres\` or the label shown in the library, but icons of AWS, Google Cloud and Azure need the full name with the prefix.

Generic building blocks

| Component | Icon |
| --- | --- |
${buildingBlocks()}

## How to draw a good diagram

- Show one real thing per node and keep labels short, like \`Orders API\` and not a sentence.
- Aim for 6 to 30 nodes. Merge details that do not help the reader.
- List the nodes in the order of the flow, from the user to the data. Arko uses the order to break ties.
- Make every line mean a request, a call or a flow of data. Point it the way the data or the request moves.
- Label a line only when the label adds meaning, such as a protocol or a verb: \`https\`, \`sql\`, \`publish\`. Use one or two words.
- Use \`dashed\` for events, async work, monitoring and optional paths, and \`dotted\` for configuration.
- Use groups for real boundaries such as a VPC, subnet, namespace, region, team or tier. Nest them as the real boundary nests. Do not group for decoration and never leave a group empty.
- Connect nodes inside a group and across groups freely. Arko plans the lines so they avoid other nodes.
- Use color to say what a node is and keep it consistent in one diagram, for example blue for network and edge, green for compute, amber for data, violet for security and identity.
- Do not repeat the same component twice. Draw one node and connect it more than once.
- Leave out \`direction\` unless you want a top down layout.

## Example

\`\`\`json
${JSON.stringify(agentGuideExample, null, 2)}
\`\`\`

## When something goes wrong

Arko reports each problem with its place, for example \`nodes[2] ("db") icon "postgress" does not exist. Did you mean "data:postgresql"?\`. Fix all of them and write the whole file again.

Not supported yet: class and table nodes, free text and shapes. Draw those parts with normal nodes.
`;
}

function iconReference() {
    return getIconCatalog()
        .map(
            (group) =>
                `## ${group.label}\n\n${group.icons
                    .map((icon) => `- \`${icon.name}\` ${icon.label}`)
                    .join("\n")}`,
        )
        .join("\n\n");
}

export const AGENT_SKILL_NAME = "arko";
export const AGENT_SKILL_DESCRIPTION =
    "Draw software architecture and system diagrams as a .arko file that opens in Arko. Use it when asked to draw, sketch, map or document a system, cloud setup, microservices, data pipeline, network or any boxes and arrows diagram, or to recreate a diagram from an image.";

// The skill file that is installed into an agent
export function buildSkillFile() {
    return `---
name: ${AGENT_SKILL_NAME}
description: ${AGENT_SKILL_DESCRIPTION}
---

${guideBody().replace(
    "Pick an icon for every component from the icon list.",
    "Pick an icon for every component from [references/icons.md](references/icons.md).",
)}`;
}

// The icon list that sits next to the skill file
export function buildIconReferenceFile() {
    return `# Arko icon list

Every icon name that Arko accepts. Use the name in backticks exactly as written. The text after it is the name shown in the Arko library.

${iconReference()}
`;
}

// One self contained file with the guide and the icon list for agents that read a web page
export function buildAgentGuideFile() {
    return `${guideBody()}
# Icon list

Every icon name that Arko accepts. Use the name in backticks exactly as written. The text after it is the name shown in the Arko library.

${iconReference().replaceAll("\n## ", "\n### ").replace(/^## /, "### ")}
`;
}
