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
        <Item size="sm" className="h-14 flex-nowrap gap-2.5 rounded-none border-0 px-4 py-0">
            <ItemMedia variant="icon" className="size-4.5 text-primary">
                <Icon className="size-4.5" strokeWidth={1.9} />
            </ItemMedia>
            <ItemContent className="gap-0">
                <ItemTitle>
                    <span className="truncate text-sm leading-tight font-semibold text-foreground">
                        {title}
                    </span>
                </ItemTitle>
            </ItemContent>
            {actions ? <ItemActions className="gap-1">{actions}</ItemActions> : null}
        </Item>
    );
}
