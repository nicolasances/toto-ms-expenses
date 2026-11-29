# Delete an Expense

## Summary
Provides an endpoint to delete a single expense. The delete is a **hard delete**: the document is permanently removed from the `expenses` collection and cannot be recovered through the API.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such.

## Endpoint

`DELETE /expenses/:id`

Registered in `src/index.ts`, handled by the delegate `src/dlg/DeleteExpense.ts`, which calls `ExpenseStore.deleteExpense` (`src/model/ExpenseStore.ts`).

### Path parameters
| Name | Required | Description |
|------|----------|-------------|
| `id` | yes | The id of the expense (the Mongo `_id`, as a 24-character hex string). |

There are no query parameters and no request body.

### Response

```json
{
  "deleted": true
}
```

The status code is `200`.

## Logic

1. Read `id` from the path.
2. Run `deleteOne({ _id: new ObjectId(id) })` on the `expenses` collection.
3. Return `{ "deleted": true }`.

Any error (for example an `id` that is not a valid ObjectId) is logged and re-thrown, so the framework answers with an error status.

## Known limitations
- **No ownership check.** The filter is only the `_id`; the authenticated user is not compared with the `user` field of the expense. Any authenticated user who knows an id can delete that expense.
- **No 404 when the id does not exist.** The result of `deleteOne` (`deletedCount`) is ignored, so deleting a non-existent expense still returns `200` with `{ "deleted": true }`. The response therefore does not prove that something was deleted.
- **Hard delete.** There is no soft delete, trash or undo.
- **No cleanup of related data** is done by this endpoint.

## Out of scope
- Adding an ownership check or a 404 for unknown ids.
- Switching to a soft delete.

## Related code
- `src/dlg/DeleteExpense.ts`: the endpoint delegate.
- `src/model/ExpenseStore.ts`: `deleteExpense`.
- `src/index.ts`: where the endpoint is registered.
