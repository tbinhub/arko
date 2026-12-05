import type { ReactNode } from "react";
import { Item, ItemActions, ItemContent, ItemTitle } from "@/components/ui/item";

export function EditorPanelHeader({ title, actions }: { title: string; actions?: ReactNode }) {
    return (
        <Item size="sm" className="h-12 flex-nowrap gap-2 rounded-none border-0 px-4 py-0">
            <ItemContent className="gap-0">
                <ItemTitle>
                    <span className="truncate text-[13px] leading-none font-medium text-foreground">
                        {title}
                    </span>
                </ItemTitle>
            </ItemContent>
            {actions ? <ItemActions className="gap-1">{actions}</ItemActions> : null}
        </Item>
    );
}
