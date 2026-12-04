import { useState } from "react";

import { toastManager } from "@/components/ui/toast";
import { buildCreate, toDefaultFormValues } from "@/lib/records/form";

import type { ViewerColumn } from "../columns";
import { useRecordWrites } from "../use-record-writes";
import { useRecordForm } from "./use-record-form";

export function useCreateRecord({
  tableId,
  columns,
  onCreated,
}: {
  tableId: number;
  columns: ViewerColumn[];
  onCreated: () => void;
}) {
  const writes = useRecordWrites(tableId);
  const [error, setError] = useState<Error | null>(null);

  const form = useRecordForm({
    initial: toDefaultFormValues(columns),
    validate: (value) => buildCreate(columns, value).errors,
    onSubmit: async (value) => {
      setError(null);
      const payload = buildCreate(columns, value).payload;
      if (navigator.onLine) {
        try {
          await writes.createOnline(payload);
        } catch (failure) {
          setError(failure instanceof Error ? failure : new Error("Couldn't create the record"));
          return;
        }
      } else writes.create(payload);
      toastManager.add({ type: "success", title: "Record created" });
      onCreated();
    },
  });

  return { form, error };
}
