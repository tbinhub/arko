import type { LucideIcon } from "lucide-react";
import {
    Bot,
    Box,
    Boxes,
    Braces,
    Cloud,
    Code2,
    Container,
    Cpu,
    Database,
    FileJson,
    GitBranch,
    Globe2,
    HardDrive,
    KeyRound,
    Layers3,
    ListTree,
    LockKeyhole,
    Mail,
    MemoryStick,
    MonitorSmartphone,
    Network,
    RadioTower,
    Search,
    Server,
    ShieldCheck,
    User,
    Users,
    Waypoints,
    Webhook,
    Workflow,
    Zap,
} from "lucide-react";

export const componentIconRegistry = {
    bot: Bot,
    box: Box,
    boxes: Boxes,
    braces: Braces,
    cloud: Cloud,
    "code-2": Code2,
    container: Container,
    cpu: Cpu,
    database: Database,
    "file-json": FileJson,
    "git-branch": GitBranch,
    globe: Globe2,
    "hard-drive": HardDrive,
    key: KeyRound,
    layers: Layers3,
    "list-tree": ListTree,
    lock: LockKeyhole,
    mail: Mail,
    memory: MemoryStick,
    "monitor-smartphone": MonitorSmartphone,
    network: Network,
    "radio-tower": RadioTower,
    search: Search,
    server: Server,
    "shield-check": ShieldCheck,
    user: User,
    users: Users,
    waypoints: Waypoints,
    webhook: Webhook,
    workflow: Workflow,
    zap: Zap,
} satisfies Record<string, LucideIcon>;

export type ComponentIconName = keyof typeof componentIconRegistry;

export const componentIconNames = Object.keys(componentIconRegistry) as ComponentIconName[];

export function isComponentIconName(value: string): value is ComponentIconName {
    return value in componentIconRegistry;
}

export function getComponentIcon(name: string): LucideIcon {
    return isComponentIconName(name) ? componentIconRegistry[name] : componentIconRegistry.box;
}
