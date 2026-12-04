import { HTTPException } from "hono/http-exception";

import { classifyDbError } from "./db-errors";

export const NOT_FOUND = "Not found.";

export type ErrorStatus = 400 | 403 | 404 | 409 | 413 | 415;

export function httpError(status: ErrorStatus, message: string, field?: string) {
  return new HTTPException(status, {
    message,
    res: Response.json(field ? { message, field } : { message }, { status }),
  });
}

export function conflictOrBadRequest(error: unknown, conflictMessage: string): never {
  const failure = classifyDbError(error);
  if (failure.kind === "unique" || failure.kind === "exists") throw httpError(409, conflictMessage);
  throw httpError(400, failure.message);
}

type WriteColumn = { columnName: string; name: string; checkExpression?: string | null };

export function writeFailure(error: unknown, columns: WriteColumn[] = []): never {
  const failure = classifyDbError(error);
  const find = (key: string | undefined) => columns.find((item) => item.columnName === key);
  const reject = (
    status: ErrorStatus,
    column: WriteColumn | undefined,
    reason: string,
    fallback: string,
  ) => httpError(status, column ? `${column.name}: ${reason}` : fallback, column?.columnName);

  switch (failure.kind) {
    case "unique":
      throw reject(
        409,
        find(failure.column),
        "another record already uses this value.",
        "Another record already uses this value.",
      );
    case "check": {
      const column = find(/CHECK constraint failed: "?([\w$]+)"?/i.exec(failure.message)?.[1]);
      const readable = (expression: string) =>
        expression.replace(/\{(\w+)\}/g, (_, name: string) => `{${find(name)?.name ?? name}}`);
      throw reject(
        400,
        column,
        column?.checkExpression
          ? `the value must satisfy ${readable(column.checkExpression)}.`
          : "the value doesn't meet this column's rules.",
        "A value doesn't meet its column's rules.",
      );
    }
    case "not_null":
      throw httpError(400, "A required value is missing.");
    case "foreign_key":
      throw httpError(400, "A linked record or user doesn't exist.");
    default:
      throw httpError(400, "The change couldn't be saved.");
  }
}
