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

export function RenameDiagramDialog({
    open,
    initialTitle,
    onOpenChange,
    onRename,
}: {
    open: boolean;
    initialTitle: string;
    onOpenChange: (open: boolean) => void;
    onRename: (title: string) => void | Promise<void>;
}) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function rename(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const title = String(form.get("diagramTitle") ?? "").trim();
        if (!title) return;

        setIsSubmitting(true);
        try {
            await onRename(title);
            onOpenChange(false);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <form className="contents" onSubmit={rename}>
                    <DialogHeader>
                        <DialogTitle>Workflow name</DialogTitle>
                        <DialogDescription>
                            Choose a name that describes this workflow.
                        </DialogDescription>
                    </DialogHeader>
                    <Field className="gap-3">
                        <FieldLabel htmlFor="diagram-title">Workflow name</FieldLabel>
                        <Input
                            id="diagram-title"
                            name="diagramTitle"
                            defaultValue={initialTitle}
                            autoFocus
                            maxLength={80}
                        />
                    </Field>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isSubmitting}>
                            Save name
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
