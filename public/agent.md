# Draw diagrams for Arko

Arko is a diagram editor for software architecture. You describe a diagram in a short JSON file and Arko turns it into a finished diagram. Arko places every node, sizes every group and routes every line, so **never write coordinates or sizes**.

The user opens the file with the **Import** button in Arko. The file can have any name that ends with `.arko`.

## Steps

1. Work out the components and how they connect. When you are given an image, read every box, label, arrow and grouping from it.
2. Pick an icon for every component from the icon list. Use the exact name.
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

### Azure icons

- `azure:virtual-machine` Azure Virtual Machine
- `azure:app-services` Azure App Service
- `azure:function-apps` Azure Functions
- `azure:kubernetes-services` Azure Kubernetes Service (AKS)
- `azure:container-registries` Azure Container Registry
- `azure:cosmos-db` Azure Cosmos DB
- `azure:sql-database` Azure SQL Database
- `azure:database-postgresql-server` Azure Database for PostgreSQL
- `azure:database-mysql-server` Azure Database for MySQL
- `azure:cache-redis` Azure Cache for Redis
- `azure:storage-accounts` Azure Storage Account
- `azure:service-bus` Azure Service Bus
- `azure:event-hubs` Azure Event Hubs
- `azure:api-management-services` Azure API Management
- `azure:front-door-and-cdn-profiles` Azure Front Door and CDN
- `azure:application-gateways` Azure Application Gateway
- `azure:load-balancers` Azure Load Balancer
- `azure:virtual-networks` Azure Virtual Network
- `azure:firewalls` Azure Firewall
- `azure:key-vaults` Azure Key Vault
- `azure:application-insights` Application Insights
- `azure:log-analytics-workspaces` Log Analytics Workspace
- `azure:devops` Azure DevOps
- `azure:openai` Azure OpenAI
