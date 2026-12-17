"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArchiveRestore, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { toggleCustomerArchiveAction } from "@/app/(app)/customers/actions";

export function CustomerArchiveToggle({
  customerId,
  archived,
}: {
  customerId: string;
  archived: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  return (
    <div className="space-y-2">
      {message ? <Alert tone="info">{message}</Alert> : null}
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await toggleCustomerArchiveAction(customerId, !archived);
            setMessage(result.message);
            if (result.ok) router.refresh();
          })
        }
      >
        {archived ? <ArchiveRestore className="size-3.5" /> : <Archive className="size-3.5" />}
        {pending ? "Working..." : archived ? "Restore customer" : "Archive customer"}
      </Button>
    </div>
  );
}
