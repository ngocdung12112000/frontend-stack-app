"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@stackshop/ui";

/**
 * F03 AC-3: a 412 CATALOG_VERSION_MISMATCH means somebody else saved first. Offer to reload the
 * latest version (discarding local edits) or keep editing (a later save will conflict again).
 */
export function ConflictDialog({
  open,
  reloading,
  onReload,
  onKeepEditing,
}: {
  open: boolean;
  reloading?: boolean;
  onReload: () => void;
  onKeepEditing: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onKeepEditing()}>
      <DialogContent hideClose>
        <DialogHeader>
          <DialogTitle>This record was changed by someone else</DialogTitle>
          <DialogDescription>
            Another admin saved a newer version while you were editing. Reload to get the latest
            version; your unsaved changes in this editor will be discarded. You can also keep
            editing, but saving again will conflict until you reload.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onKeepEditing}>
            Keep editing
          </Button>
          <Button onClick={onReload} disabled={reloading} aria-busy={reloading}>
            {reloading ? "Reloading..." : "Reload latest"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
