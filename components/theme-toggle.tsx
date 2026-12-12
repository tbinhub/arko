"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, setTheme } = useTheme();

    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <Button
                        variant="ghost"
                        size="icon"
                        className={className}
                        aria-label="Toggle theme"
                        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                    />
                }
            >
                <Sun className="size-4.5 dark:hidden" />
                <Moon className="hidden size-4.5 dark:block" />
            </TooltipTrigger>
            <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>
    );
}
