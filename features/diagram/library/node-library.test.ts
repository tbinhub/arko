import { isBrandedComponentIconName } from "@/features/diagram/nodes/component/component-icon-names";
import { describe, expect, it } from "vitest";
import { findNodeLibraryItem, nodeLibraryGroups } from "./node-library";

describe("node library", () => {
    it("provides a focused systems library", () => {
        const serviceGroup = nodeLibraryGroups.find((group) => group.id === "service");

        expect(serviceGroup?.label).toBe("System");
        expect(serviceGroup?.items.length).toBeGreaterThanOrEqual(30);
    });

    it("keeps the service group first", () => {
        expect(nodeLibraryGroups[0]?.id).toBe("service");
    });

    it("provides curated AWS and Google Cloud service groups", () => {
        const awsGroup = nodeLibraryGroups.find((group) => group.id === "aws");
        const gcpGroup = nodeLibraryGroups.find((group) => group.id === "gcp");

        expect(awsGroup?.items).toHaveLength(63);
        expect(gcpGroup?.items).toHaveLength(62);
        expect(awsGroup?.items.find((item) => item.id === "aws-ec2")?.createData().icon).toBe(
            "aws:ec2",
        );
        expect(gcpGroup?.items.find((item) => item.id === "gcp-cloud-run")?.createData().icon).toBe(
            "gcp:cloud-run",
        );
        expect(awsGroup?.items.find((item) => item.id === "aws-bedrock")?.createData().icon).toBe(
            "aws:bedrock",
        );
        expect(gcpGroup?.items.find((item) => item.id === "gcp-bigquery")?.createData().icon).toBe(
            "gcp:bigquery",
        );
    });

    it("provides the official Kubernetes resource collection", () => {
        const kubernetesGroup = nodeLibraryGroups.find((group) => group.id === "k8s");

        expect(kubernetesGroup?.items).toHaveLength(31);
        expect(
            kubernetesGroup?.items.find((item) => item.id === "k8s-deployment")?.createData().icon,
        ).toBe("k8s:deployment");
        expect(
            kubernetesGroup?.items.find((item) => item.id === "k8s-service")?.createData().icon,
        ).toBe("k8s:service");
    });

    it("groups the library into a few focused sections", () => {
        expect(nodeLibraryGroups.map((group) => group.label)).toEqual([
            "System",
            "Advance",
            "AWS",
            "Google Cloud",
            "Kubernetes",
            "DevOps",
            "Technical",
            "Agent",
            "Storage",
        ]);
    });

    it("keeps architecture, AI and data patterns in the merged groups", () => {
        const find = (groupId: string, itemId: string) =>
            nodeLibraryGroups
                .find((group) => group.id === groupId)
                ?.items.find((item) => item.id === itemId)
                ?.createData().icon;

        expect(find("service", "ai-agent")).toBe("tabler:ai-agent");
        expect(find("agent", "ai-openai")).toBe("ai:openai");
        expect(find("agent", "ai-mastra")).toBe("ai:mastra");
        expect(find("agent", "ai-openrouter")).toBe("ai:openrouter");
        expect(find("service", "orchestrator")).toBe("tabler:orchestrator");
        expect(find("service", "stream-processor")).toBe("tabler:stream-processor");
        expect(find("devops", "ops-docker")).toBe("ops:docker");
        expect(find("technical", "dev-python")).toBe("dev:python");
        expect(find("technical", "ops-figma")).toBe("ops:figma");
        expect(find("devops", "ops-figma")).toBeUndefined();
    });

    it("creates nodes with independent empty metadata", () => {
        for (const item of nodeLibraryGroups.flatMap((group) => group.items)) {
            const data = item.createData();

            expect(data.title).toBe(item.label);
            expect(data.description).toBe("");
            expect(data.layout).toBe("vertical");
        }
    });

    it("uses unique ids and resolves every item by id", () => {
        const items = nodeLibraryGroups.flatMap((group) => group.items);
        const ids = items.map((item) => item.id);

        expect(new Set(ids).size).toBe(ids.length);
        for (const item of items) {
            expect(findNodeLibraryItem(item.id)).toBe(item);
        }
    });

    it("uses transparent icon surfaces only for branded icons", () => {
        for (const item of nodeLibraryGroups.flatMap((group) => group.items)) {
            expect(item.createData().appearance.iconBackgroundTransparent).toBe(
                isBrandedComponentIconName(item.iconName),
            );
        }
    });
});
