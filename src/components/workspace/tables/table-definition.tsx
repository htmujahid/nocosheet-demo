import { Button } from "@/components/ui/button";
import {
  Card,
  CardFrame,
  CardFrameDescription,
  CardFrameFooter,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card";
import { Form } from "@/components/ui/form";

import { ColumnsEditor } from "./columns-editor";
import { TableFormFields, useTableForm } from "./table-form";

export function TableDefinition({ workspace, tableId }: { workspace: string; tableId: number }) {
  const tableForm = useTableForm({ workspace, tableId });
  const { table, form, mutation } = tableForm;

  return (
    <div className="flex flex-col gap-6">
      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>{table.name}</CardFrameTitle>
          <CardFrameDescription>Edit the table and manage its columns.</CardFrameDescription>
        </CardFrameHeader>
        <Card>
          <CardPanel>
            <Form
              id="table-definition-form"
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void form.handleSubmit();
              }}
            >
              <TableFormFields tableForm={tableForm} />
            </Form>
          </CardPanel>
        </Card>
        <CardFrameFooter className="flex justify-end">
          <Button type="submit" form="table-definition-form" loading={mutation.isPending}>
            Save changes
          </Button>
        </CardFrameFooter>
      </CardFrame>

      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>Columns</CardFrameTitle>
          <CardFrameDescription>
            Changes are saved as you make them. A column's type can't change after it is created.
          </CardFrameDescription>
        </CardFrameHeader>
        <Card>
          <CardPanel>
            <ColumnsEditor workspace={workspace} tableId={tableId} />
          </CardPanel>
        </Card>
      </CardFrame>
    </div>
  );
}
