"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type ProjectNameDialogProps = {
    open: boolean;
    title: string;
    description: string;
    submitLabel: string;
    initialName?: string;
    onOpenChange: (open: boolean) => void;
    onSubmit: (name: string) => Promise<void>;
};

export function ProjectNameDialog({
    open,
    title,
    description,
    submitLabel,
    initialName = "",
    onOpenChange,
    onSubmit,
}: ProjectNameDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const name = String(form.get("projectName") ?? "").trim();
        if (!name.trim()) return;

        setIsSubmitting(true);
        await onSubmit(name.trim());
        setIsSubmitting(false);
        onOpenChange(false);
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <form className="contents" onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <Field className="gap-3">
                        <FieldLabel htmlFor="project-name">Project name</FieldLabel>
                        <Input
                            id="project-name"
                            name="projectName"
                            defaultValue={initialName}
                            autoFocus
                            maxLength={80}
                        />
                    </Field>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? "Saving…" : submitLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
