import { createComponentNodeData } from "@/features/diagram/nodes/component/component-node.factory";
import {
    componentIconGroups,
    getComponentIcon,
    getComponentIconLabel,
    type ComponentIcon,
    type ComponentIconName,
} from "@/features/diagram/nodes/component/component-node-icons";
import type { ComponentNodeData } from "@/features/diagram/nodes/component/component-node.types";

export const ARKO_NODE_DRAG_TYPE = "application/x-arko-node";

export type NodeLibraryItem = {
    id: string;
    label: string;
    icon: ComponentIcon;
    iconName: ComponentIconName;
    createData: () => ComponentNodeData;
};

export type NodeLibraryGroup = {
    id: string;
    label: string;
    items: readonly NodeLibraryItem[];
};

type NodeLibraryItemDefinition = Pick<NodeLibraryItem, "id" | "label"> & {
    icon: ComponentIconName;
    brandIcon?: boolean;
};

function defineNodeLibraryItem({
    id,
    label,
    icon,
    brandIcon = false,
}: NodeLibraryItemDefinition): NodeLibraryItem {
    return {
        id,
        label,
        icon: getComponentIcon(icon),
        iconName: icon,
        createData: () =>
            createComponentNodeData({
                title: label,
                icon,
                layout: "vertical",
                appearance: brandIcon ? { iconBackgroundTransparent: true } : undefined,
            }),
    };
}

function defineCloudNodeLibraryItem(
    definition: Omit<NodeLibraryItemDefinition, "brandIcon">,
): NodeLibraryItem {
    return defineNodeLibraryItem({ ...definition, brandIcon: true });
}

const kubernetesIconNames =
    componentIconGroups.find((group) => group.id === "k8s")?.names ?? ([] as ComponentIconName[]);

const aiIconNames = [
    "tabler:ai-agent",
    "tabler:multi-agent",
    "tabler:language-model",
    "tabler:model-gateway",
    "tabler:prompt-template",
    "tabler:chat-agent",
    "tabler:agent-automation",
    "tabler:embedding-model",
    "tabler:vector-database",
    "tabler:knowledge-base",
    "tabler:rag-pipeline",
    "tabler:tool-server",
    "tabler:mcp-server",
    "tabler:guardrail",
    "tabler:model-evaluator",
    "tabler:human-in-loop",
    "tabler:planner",
    "tabler:agent-memory",
    "tabler:inference-endpoint",
    "tabler:fine-tuning",
    "tabler:ai-workflow",
    "tabler:speech-model",
    "tabler:vision-model",
    "tabler:multimodal-model",
    "tabler:semantic-router",
    "tabler:content-filter",
] satisfies readonly ComponentIconName[];

const architectureIconNames = [
    "tabler:domain",
    "tabler:bounded-context",
    "tabler:module",
    "tabler:plugin",
    "tabler:adapter",
    "tabler:facade",
    "tabler:orchestrator",
    "tabler:controller",
    "tabler:repository",
    "tabler:entity",
    "tabler:aggregate",
    "tabler:event-store",
    "tabler:cqrs-command",
    "tabler:cqrs-query",
    "tabler:saga",
    "tabler:circuit-breaker",
    "tabler:service-discovery",
    "tabler:topology",
    "tabler:workflow-engine",
    "tabler:policy-engine",
    "tabler:hierarchy",
    "tabler:dependency-graph",
] satisfies readonly ComponentIconName[];

const dataIconNames = [
    "tabler:stream-processor",
    "tabler:etl-pipeline",
    "tabler:data-pipeline",
    "tabler:data-source",
    "tabler:data-sink",
    "tabler:data-catalog",
    "tabler:data-governance",
    "tabler:integration-hub",
    "tabler:connector",
    "tabler:event-consumer",
    "tabler:event-producer",
    "tabler:batch-processor",
    "tabler:schema-registry",
] satisfies readonly ComponentIconName[];

const infrastructureIconNames = [
    "tabler:compute-node",
    "tabler:cluster",
    "tabler:virtual-machine",
    "tabler:container-runtime",
    "tabler:edge-device",
    "tabler:on-premises",
    "tabler:cloud-network",
    "tabler:region",
    "tabler:public-network",
    "tabler:private-network",
    "tabler:bastion-host",
    "tabler:nat-gateway",
    "tabler:dns-server",
    "tabler:certificate",
    "tabler:proxy",
    "tabler:service-registry",
    "tabler:failover",
    "tabler:disaster-recovery",
    "tabler:user-group",
] satisfies readonly ComponentIconName[];

function defineBrandLibraryItems(groupId: string) {
    const names =
        componentIconGroups.find((group) => group.id === groupId)?.names ??
        ([] as ComponentIconName[]);

    return names.map((icon) =>
        defineCloudNodeLibraryItem({
            id: icon.replace(":", "-"),
            label: getComponentIconLabel(icon),
            icon,
        }),
    );
}

function defineGenericLibraryItems(iconNames: readonly ComponentIconName[]) {
    return iconNames.map((icon) =>
        defineNodeLibraryItem({
            id: icon.replace("tabler:", ""),
            label: getComponentIconLabel(icon),
            icon,
        }),
    );
}

function includeRemainingProviderIcons(
    providerId: "aws" | "gcp",
    curatedItems: readonly NodeLibraryItem[],
) {
    const existingNames = new Set(curatedItems.map((item) => item.iconName));
    const providerNames =
        componentIconGroups.find((group) => group.id === providerId)?.names ??
        ([] as ComponentIconName[]);

    return [
        ...curatedItems,
        ...providerNames
            .filter((icon) => !existingNames.has(icon))
            .map((icon) =>
                defineCloudNodeLibraryItem({
                    id: icon.replace(":", "-"),
                    label: getComponentIconLabel(icon),
                    icon,
                }),
            ),
    ];
}

const sourceGroups: readonly NodeLibraryGroup[] = [
    {
        id: "service",
        label: "Systems",
        items: [
            defineNodeLibraryItem({
                id: "client-app",
                label: "Client App",
                icon: "monitor-smartphone",
            }),
            defineNodeLibraryItem({
                id: "user",
                label: "User",
                icon: "user",
            }),
            defineNodeLibraryItem({
                id: "api",
                label: "API",
                icon: "braces",
            }),
            defineNodeLibraryItem({
                id: "api-gateway",
                label: "API Gateway",
                icon: "waypoints",
            }),
            defineNodeLibraryItem({
                id: "service",
                label: "Service",
                icon: "box",
            }),
            defineNodeLibraryItem({
                id: "microservice",
                label: "Microservice",
                icon: "boxes",
            }),
            defineNodeLibraryItem({
                id: "server",
                label: "Server",
                icon: "server",
            }),
            defineNodeLibraryItem({
                id: "load-balancer",
                label: "Load Balancer",
                icon: "network",
            }),
            defineNodeLibraryItem({
                id: "storage",
                label: "Storage",
                icon: "database",
            }),
            defineNodeLibraryItem({
                id: "cache",
                label: "Cache",
                icon: "memory",
            }),
            defineNodeLibraryItem({
                id: "queue",
                label: "Queue",
                icon: "list-tree",
            }),
            defineNodeLibraryItem({
                id: "event-bus",
                label: "Event Bus",
                icon: "radio-tower",
            }),
            defineNodeLibraryItem({
                id: "message-broker",
                label: "Message Broker",
                icon: "mail",
            }),
            defineNodeLibraryItem({
                id: "worker",
                label: "Worker",
                icon: "cpu",
            }),
            defineNodeLibraryItem({
                id: "function",
                label: "Function",
                icon: "code-2",
            }),
            defineNodeLibraryItem({
                id: "scheduler",
                label: "Scheduler",
                icon: "workflow",
            }),
            defineNodeLibraryItem({
                id: "object-storage",
                label: "Object Storage",
                icon: "hard-drive",
            }),
            defineNodeLibraryItem({
                id: "cdn",
                label: "CDN",
                icon: "cloud",
            }),
            defineNodeLibraryItem({
                id: "identity-provider",
                label: "Identity Provider",
                icon: "shield-check",
            }),
            defineNodeLibraryItem({
                id: "external-service",
                label: "External Service",
                icon: "globe",
            }),
            defineNodeLibraryItem({
                id: "webhook",
                label: "Webhook",
                icon: "webhook",
            }),
            defineNodeLibraryItem({
                id: "container",
                label: "Container",
                icon: "container",
            }),
            defineNodeLibraryItem({
                id: "search-engine",
                label: "Search Engine",
                icon: "search",
            }),
            defineNodeLibraryItem({
                id: "secrets-manager",
                label: "Secrets Manager",
                icon: "key",
            }),
            defineNodeLibraryItem({
                id: "web-app",
                label: "Web App",
                icon: "app-window",
            }),
            defineNodeLibraryItem({
                id: "mobile-app",
                label: "Mobile App",
                icon: "smartphone",
            }),
            defineNodeLibraryItem({
                id: "desktop-app",
                label: "Desktop App",
                icon: "laptop",
            }),
            defineNodeLibraryItem({
                id: "admin-portal",
                label: "Admin Portal",
                icon: "panels-top-left",
            }),
            defineNodeLibraryItem({ id: "cli", label: "CLI", icon: "square-terminal" }),
            defineNodeLibraryItem({
                id: "backend",
                label: "Backend",
                icon: "monitor-cog",
            }),
            defineNodeLibraryItem({ id: "graphql", label: "GraphQL", icon: "route" }),
            defineNodeLibraryItem({ id: "grpc", label: "gRPC", icon: "cable" }),
            defineNodeLibraryItem({ id: "websocket", label: "WebSocket", icon: "radio" }),
            defineNodeLibraryItem({
                id: "reverse-proxy",
                label: "Reverse Proxy",
                icon: "waypoints",
            }),
            defineNodeLibraryItem({ id: "firewall", label: "Firewall", icon: "shield" }),
            defineNodeLibraryItem({ id: "vpn", label: "VPN", icon: "wifi" }),
            defineNodeLibraryItem({
                id: "service-mesh",
                label: "Service Mesh",
                icon: "blocks",
            }),
            defineNodeLibraryItem({
                id: "ci-cd",
                label: "CI/CD",
                icon: "git-pull-request",
            }),
            defineNodeLibraryItem({
                id: "source-repository",
                label: "Source Repository",
                icon: "folder-git",
            }),
            defineNodeLibraryItem({
                id: "package-registry",
                label: "Package Registry",
                icon: "package-open",
            }),
            defineNodeLibraryItem({
                id: "data-warehouse",
                label: "Data Warehouse",
                icon: "warehouse",
            }),
            defineNodeLibraryItem({
                id: "data-lake",
                label: "Data Lake",
                icon: "file-stack",
            }),
            defineNodeLibraryItem({
                id: "analytics",
                label: "Analytics",
                icon: "chart-spline",
            }),
            defineNodeLibraryItem({
                id: "ml-model",
                label: "ML Model",
                icon: "brain-circuit",
            }),
            defineNodeLibraryItem({
                id: "observability",
                label: "Observability",
                icon: "gauge",
            }),
            defineNodeLibraryItem({
                id: "monitoring",
                label: "Monitoring",
                icon: "activity",
            }),
            defineNodeLibraryItem({ id: "logging", label: "Logging", icon: "logs" }),
            defineNodeLibraryItem({ id: "tracing", label: "Tracing", icon: "telescope" }),
            defineNodeLibraryItem({ id: "alerting", label: "Alerting", icon: "bell-ring" }),
            defineNodeLibraryItem({
                id: "cron-job",
                label: "Cron Job",
                icon: "calendar-clock",
            }),
            defineNodeLibraryItem({
                id: "notification-service",
                label: "Notification",
                icon: "send",
            }),
            defineNodeLibraryItem({
                id: "payment-service",
                label: "Payment",
                icon: "circle-dollar",
            }),
            defineNodeLibraryItem({
                id: "feature-flags",
                label: "Feature Flags",
                icon: "binary",
            }),
            defineNodeLibraryItem({
                id: "test-service",
                label: "Test Service",
                icon: "test-tube",
            }),
            defineNodeLibraryItem({
                id: "configuration-service",
                label: "Configuration",
                icon: "wrench",
            }),
            defineNodeLibraryItem({
                id: "auth-service",
                label: "Auth Service",
                icon: "fingerprint",
            }),
            defineNodeLibraryItem({
                id: "cloud-service",
                label: "Cloud Service",
                icon: "cloud-cog",
            }),
            defineNodeLibraryItem({
                id: "metrics-dashboard",
                label: "Metrics Dashboard",
                icon: "chart-combined",
            }),
            defineNodeLibraryItem({
                id: "audit-log",
                label: "Audit Log",
                icon: "scroll-text",
            }),
        ],
    },
    {
        id: "ai-agents",
        label: "AI & Agents",
        items: defineGenericLibraryItems(aiIconNames),
    },
    {
        id: "architecture",
        label: "Architecture Patterns",
        items: defineGenericLibraryItems(architectureIconNames),
    },
    {
        id: "data-integration",
        label: "Data & Integration",
        items: defineGenericLibraryItems(dataIconNames),
    },
    {
        id: "infrastructure",
        label: "Infrastructure & Network",
        items: defineGenericLibraryItems(infrastructureIconNames),
    },
    {
        id: "k8s",
        label: "Kubernetes",
        items: kubernetesIconNames.map((icon) =>
            defineCloudNodeLibraryItem({
                id: icon.replace(":", "-"),
                label: getComponentIconLabel(icon),
                icon,
            }),
        ),
    },
    {
        id: "aws",
        label: "AWS",
        items: includeRemainingProviderIcons("aws", [
            defineCloudNodeLibraryItem({ id: "aws-ec2", label: "EC2", icon: "aws:ec2" }),
            defineCloudNodeLibraryItem({
                id: "aws-lambda",
                label: "Lambda",
                icon: "aws:lambda",
            }),
            defineCloudNodeLibraryItem({ id: "aws-ecs", label: "ECS", icon: "aws:ecs" }),
            defineCloudNodeLibraryItem({ id: "aws-eks", label: "EKS", icon: "aws:eks" }),
            defineCloudNodeLibraryItem({
                id: "aws-fargate",
                label: "Fargate",
                icon: "aws:fargate",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-app-runner",
                label: "App Runner",
                icon: "aws:app-runner",
            }),
            defineCloudNodeLibraryItem({ id: "aws-ecr", label: "ECR", icon: "aws:ecr" }),
            defineCloudNodeLibraryItem({
                id: "aws-api-gateway",
                label: "API Gateway",
                icon: "aws:api-gateway",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-appsync",
                label: "AppSync",
                icon: "aws:appsync",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-load-balancing",
                label: "Load Balancing",
                icon: "aws:elastic-load-balancing",
            }),
            defineCloudNodeLibraryItem({ id: "aws-s3", label: "S3", icon: "aws:s3" }),
            defineCloudNodeLibraryItem({ id: "aws-ebs", label: "EBS", icon: "aws:ebs" }),
            defineCloudNodeLibraryItem({ id: "aws-efs", label: "EFS", icon: "aws:efs" }),
            defineCloudNodeLibraryItem({ id: "aws-rds", label: "RDS", icon: "aws:rds" }),
            defineCloudNodeLibraryItem({
                id: "aws-aurora",
                label: "Aurora",
                icon: "aws:aurora",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-documentdb",
                label: "DocumentDB",
                icon: "aws:documentdb",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-dynamodb",
                label: "DynamoDB",
                icon: "aws:dynamodb",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-elasticache",
                label: "ElastiCache",
                icon: "aws:elasticache",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-opensearch",
                label: "OpenSearch",
                icon: "aws:opensearch",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-redshift",
                label: "Redshift",
                icon: "aws:redshift",
            }),
            defineCloudNodeLibraryItem({ id: "aws-sqs", label: "SQS", icon: "aws:sqs" }),
            defineCloudNodeLibraryItem({ id: "aws-sns", label: "SNS", icon: "aws:sns" }),
            defineCloudNodeLibraryItem({ id: "aws-ses", label: "SES", icon: "aws:ses" }),
            defineCloudNodeLibraryItem({
                id: "aws-kinesis",
                label: "Kinesis",
                icon: "aws:kinesis",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-eventbridge",
                label: "EventBridge",
                icon: "aws:eventbridge",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-step-functions",
                label: "Step Functions",
                icon: "aws:step-functions",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-cloudfront",
                label: "CloudFront",
                icon: "aws:cloudfront",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-route-53",
                label: "Route 53",
                icon: "aws:route-53",
            }),
            defineCloudNodeLibraryItem({ id: "aws-vpc", label: "VPC", icon: "aws:vpc" }),
            defineCloudNodeLibraryItem({
                id: "aws-direct-connect",
                label: "Direct Connect",
                icon: "aws:direct-connect",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-transit-gateway",
                label: "Transit Gateway",
                icon: "aws:transit-gateway",
            }),
            defineCloudNodeLibraryItem({ id: "aws-iam", label: "IAM", icon: "aws:iam" }),
            defineCloudNodeLibraryItem({
                id: "aws-cognito",
                label: "Cognito",
                icon: "aws:cognito",
            }),
            defineCloudNodeLibraryItem({ id: "aws-kms", label: "KMS", icon: "aws:kms" }),
            defineCloudNodeLibraryItem({
                id: "aws-secrets-manager",
                label: "Secrets Manager",
                icon: "aws:secrets-manager",
            }),
            defineCloudNodeLibraryItem({ id: "aws-waf", label: "WAF", icon: "aws:waf" }),
            defineCloudNodeLibraryItem({
                id: "aws-shield",
                label: "Shield",
                icon: "aws:shield",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-cloudwatch",
                label: "CloudWatch",
                icon: "aws:cloudwatch",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-cloudtrail",
                label: "CloudTrail",
                icon: "aws:cloudtrail",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-cloudformation",
                label: "CloudFormation",
                icon: "aws:cloudformation",
            }),
            defineCloudNodeLibraryItem({ id: "aws-glue", label: "Glue", icon: "aws:glue" }),
            defineCloudNodeLibraryItem({
                id: "aws-athena",
                label: "Athena",
                icon: "aws:athena",
            }),
            defineCloudNodeLibraryItem({
                id: "aws-bedrock",
                label: "Bedrock",
                icon: "aws:bedrock",
            }),
        ]),
    },
    {
        id: "gcp",
        label: "Google Cloud",
        items: includeRemainingProviderIcons("gcp", [
            defineCloudNodeLibraryItem({
                id: "gcp-compute-engine",
                label: "Compute Engine",
                icon: "gcp:compute-engine",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-run",
                label: "Cloud Run",
                icon: "gcp:cloud-run",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-functions",
                label: "Cloud Functions",
                icon: "gcp:cloud-functions",
            }),
            defineCloudNodeLibraryItem({ id: "gcp-gke", label: "GKE", icon: "gcp:gke" }),
            defineCloudNodeLibraryItem({
                id: "gcp-app-engine",
                label: "App Engine",
                icon: "gcp:app-engine",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-artifact-registry",
                label: "Artifact Registry",
                icon: "gcp:artifact-registry",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-api-gateway",
                label: "API Gateway",
                icon: "gcp:api-gateway",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-apigee",
                label: "Apigee",
                icon: "gcp:apigee",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-endpoints",
                label: "Cloud Endpoints",
                icon: "gcp:cloud-endpoints",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-load-balancing",
                label: "Load Balancing",
                icon: "gcp:cloud-load-balancing",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-storage",
                label: "Cloud Storage",
                icon: "gcp:cloud-storage",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-persistent-disk",
                label: "Persistent Disk",
                icon: "gcp:persistent-disk",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-filestore",
                label: "Filestore",
                icon: "gcp:filestore",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-sql",
                label: "Cloud SQL",
                icon: "gcp:cloud-sql",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-spanner",
                label: "Cloud Spanner",
                icon: "gcp:cloud-spanner",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-firestore",
                label: "Firestore",
                icon: "gcp:firestore",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-bigtable",
                label: "Bigtable",
                icon: "gcp:bigtable",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-memorystore",
                label: "Memorystore",
                icon: "gcp:memorystore",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-pub-sub",
                label: "Pub/Sub",
                icon: "gcp:pub-sub",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-eventarc",
                label: "Eventarc",
                icon: "gcp:eventarc",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-tasks",
                label: "Cloud Tasks",
                icon: "gcp:cloud-tasks",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-scheduler",
                label: "Cloud Scheduler",
                icon: "gcp:cloud-scheduler",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-workflows",
                label: "Workflows",
                icon: "gcp:workflows",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-cdn",
                label: "Cloud CDN",
                icon: "gcp:cloud-cdn",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-dns",
                label: "Cloud DNS",
                icon: "gcp:cloud-dns",
            }),
            defineCloudNodeLibraryItem({ id: "gcp-vpc", label: "VPC", icon: "gcp:vpc" }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-nat",
                label: "Cloud NAT",
                icon: "gcp:cloud-nat",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-router",
                label: "Cloud Router",
                icon: "gcp:cloud-router",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-vpn",
                label: "Cloud VPN",
                icon: "gcp:cloud-vpn",
            }),
            defineCloudNodeLibraryItem({ id: "gcp-iam", label: "IAM", icon: "gcp:iam" }),
            defineCloudNodeLibraryItem({
                id: "gcp-identity-platform",
                label: "Identity Platform",
                icon: "gcp:identity-platform",
            }),
            defineCloudNodeLibraryItem({ id: "gcp-kms", label: "Cloud KMS", icon: "gcp:kms" }),
            defineCloudNodeLibraryItem({
                id: "gcp-secret-manager",
                label: "Secret Manager",
                icon: "gcp:secret-manager",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-armor",
                label: "Cloud Armor",
                icon: "gcp:cloud-armor",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-security-command-center",
                label: "Security Center",
                icon: "gcp:security-command-center",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-logging",
                label: "Cloud Logging",
                icon: "gcp:cloud-logging",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-monitoring",
                label: "Cloud Monitoring",
                icon: "gcp:cloud-monitoring",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-build",
                label: "Cloud Build",
                icon: "gcp:cloud-build",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-cloud-composer",
                label: "Cloud Composer",
                icon: "gcp:cloud-composer",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-dataflow",
                label: "Dataflow",
                icon: "gcp:dataflow",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-dataproc",
                label: "Dataproc",
                icon: "gcp:dataproc",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-bigquery",
                label: "BigQuery",
                icon: "gcp:bigquery",
            }),
            defineCloudNodeLibraryItem({
                id: "gcp-vertex-ai",
                label: "Vertex AI",
                icon: "gcp:vertex-ai",
            }),
        ]),
    },
    { id: "azure", label: "Azure", items: defineBrandLibraryItems("azure") },
    { id: "ai-tools", label: "AI & ML Tools", items: defineBrandLibraryItems("ai-tools") },
    {
        id: "data-tools",
        label: "Databases & Messaging",
        items: defineBrandLibraryItems("data-tools"),
    },
    {
        id: "ops-tools",
        label: "DevOps & Observability",
        items: defineBrandLibraryItems("ops-tools"),
    },
    { id: "dev", label: "Languages", items: defineBrandLibraryItems("dev") },
];

function mergeGroups(id: string, label: string, sourceIds: readonly string[]): NodeLibraryGroup {
    return {
        id,
        label,
        items: sourceIds.flatMap(
            (sourceId) => sourceGroups.find((group) => group.id === sourceId)?.items ?? [],
        ),
    };
}

export const nodeLibraryGroups: readonly NodeLibraryGroup[] = [
    mergeGroups("service", "System", [
        "service",
        "ai-agents",
        "architecture",
        "data-integration",
        "infrastructure",
    ]),
    mergeGroups("aws", "AWS", ["aws"]),
    mergeGroups("gcp", "Google Cloud", ["gcp"]),
    mergeGroups("azure", "Azure", ["azure"]),
    mergeGroups("k8s", "Kubernetes", ["k8s"]),
    mergeGroups("devops", "DevOps", ["ops-tools", "dev"]),
    mergeGroups("agent", "Agent", ["ai-tools"]),
    mergeGroups("storage", "Storage", ["data-tools"]),
];

export function findNodeLibraryItem(id: string) {
    return nodeLibraryGroups.flatMap((group) => group.items).find((item) => item.id === id);
}
