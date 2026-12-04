import { eq, useDbClient, useLiveSuspenseQuery } from "@tanstack/react-db";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { notFound, useRouter } from "@tanstack/react-router";

import { z } from "zod";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toastManager } from "@/components/ui/toast";
import { columnsCollection } from "@/data/workspace/columns";
import { tablesCollection, updateTableMutationOptions } from "@/data/workspace/tables";
import { formSchema } from "@/lib/tables/form";
import { TITLE_FORMATS } from "@/lib/tables/formats";
import { tableInputSchema } from "@/lib/tables/validation";

import { IconPicker } from "./icon-picker";
import { TABLE_FLAGS, TableFlag } from "./table-flags";
import { TitleSelect } from "./title-select";

type TableValues = {
  name: string;
  icon: string;
  groupName: string;
  description: string;
  titleColumn: string | null;
  isAudit: boolean;
  isHidden: boolean;
};

const schema = z.object({ name: tableInputSchema.shape.name });

export function useTableForm({
  workspace,
  tableId,
  onSaved,
}: {
  workspace: string;
  tableId: number;
  onSaved?: () => void;
}) {
  const dbClient = useDbClient();
  const router = useRouter();
  const { data: table } = useLiveSuspenseQuery((q) =>
    q
      .from({ table: tablesCollection })
      .where(({ table }) => eq(table.id, tableId))
      .findOne(),
  );
  if (!table) throw notFound();
  const { data: columns } = useLiveSuspenseQuery((q) =>
    q.from({ column: columnsCollection(tableId) }).orderBy(({ column }) => column.position),
  );

  const titleOptions = columns
    .filter((column) => TITLE_FORMATS.includes(column.format as never))
    .map((column) => ({ value: column.columnName, label: column.name }));
  const savedTitle =
    columns.find((column) => column.id === table.titleColumnId)?.columnName ?? null;

  const mutation = useMutation({
    ...updateTableMutationOptions,
    onSuccess: async (updated) => {
      dbClient.collection(tablesCollection).utils.writeUpsert(updated);
      await router.invalidate();
      toastManager.add({ type: "success", title: "Table saved" });
      onSaved?.();
    },
  });

  const form = useForm({
    defaultValues: {
      name: table.name,
      icon: table.icon ?? "table",
      groupName: table.groupName ?? "",
      description: table.description ?? "",
      titleColumn: savedTitle,
      isAudit: table.isAudit,
      isHidden: table.isHidden,
    } as TableValues,
    validators: { onSubmit: formSchema<TableValues>(schema) },
    onSubmit: ({ value }) =>
      mutation.mutate({
        workspace,
        id: tableId,
        values: {
          name: value.name,
          icon: value.icon,
          groupName: value.groupName,
          description: value.description,
          titleColumn: value.titleColumn,
          isAudit: value.isAudit,
          isHidden: value.isHidden,
        },
      }),
  });

  return { table, form, mutation, titleOptions };
}

export function TableFormFields({ tableForm }: { tableForm: ReturnType<typeof useTableForm> }) {
  const { form, mutation, titleOptions } = tableForm;

  return (
    <>
      <div className="flex items-start gap-3">
        <form.Field name="icon">
          {(field) => (
            <Field name={field.name} className="w-auto">
              <FieldLabel>Icon</FieldLabel>
              <IconPicker
                label="Table icon"
                value={field.state.value}
                onChange={field.handleChange}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="name">
          {(field) => (
            <Field
              name={field.name}
              className="flex-1"
              invalid={field.state.meta.isTouched && !field.state.meta.isValid}
            >
              <FieldLabel>Name</FieldLabel>
              <Input
                autoComplete="off"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              <FieldError match={field.state.meta.isTouched && !field.state.meta.isValid}>
                {field.state.meta.errors.map((item) => item?.message).join(", ")}
              </FieldError>
            </Field>
          )}
        </form.Field>
      </div>

      <form.Field name="groupName">
        {(field) => (
          <Field name={field.name}>
            <FieldLabel>Group</FieldLabel>
            <Input
              autoComplete="off"
              placeholder="Optional, e.g. Sales"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            <FieldDescription>
              Tables in the same group are listed together in the sidebar.
            </FieldDescription>
          </Field>
        )}
      </form.Field>

      <form.Field name="description">
        {(field) => (
          <Field name={field.name}>
            <FieldLabel>Description</FieldLabel>
            <Textarea
              placeholder="Optional"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
          </Field>
        )}
      </form.Field>

      <form.Field name="titleColumn">
        {(field) => (
          <TitleSelect
            options={titleOptions}
            value={
              titleOptions.some((option) => option.value === field.state.value)
                ? field.state.value
                : null
            }
            onValueChange={field.handleChange}
          />
        )}
      </form.Field>

      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {TABLE_FLAGS.map((flag) => (
          <form.Field key={flag.name} name={flag.name}>
            {(field) => (
              <TableFlag
                label={flag.label}
                checked={field.state.value}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
        ))}
      </div>

      {mutation.error && (
        <Alert variant="error">
          <AlertDescription>{mutation.error.message}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
