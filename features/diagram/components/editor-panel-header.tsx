import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";

export function EditorPanelHeader({
    icon: Icon,
    title,
    actions,
}: {
    icon: LucideIcon;
    title: string;
    actions?: ReactNode;
}) {
    return (
        <Item size="sm" className="rounded-none border-0 px-4 py-3.5">
            <ItemMedia
                variant="icon"
                className="size-8 rounded-lg border border-primary/20 bg-primary/10 text-primary"
            >
                <Icon className="size-4" />
            </ItemMedia>
            <ItemContent className="gap-0">
                <ItemTitle>
                    <span className="text-sm leading-tight truncate font-medium text-foreground">
                        {title}
                    </span>
                </ItemTitle>
            </ItemContent>
            {actions ? <ItemActions className="gap-1">{actions}</ItemActions> : null}
        </Item>
    );
}
