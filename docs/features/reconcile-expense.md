# Reconcile an Expense

## Summary
"Reconciling" an expense means marking it as checked (for example against the bank statement). There is **no dedicated reconcile endpoint**: reconciliation is the `consolidated` boolean flag on the expense (`TotoExpense`), set through the generic update `PUT /expenses/:id`.

The read side is `GET /insights/unconsolidated`, which lists the past months that still contain unreconciled expenses.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such.

## The `consolidated` field
- Field `consolidated` on `TotoExpense` (`src/model/ExpenseStore.ts`) and on the expense model (`src/model/ExpenseModel.ts`).
- New expenses default to `consolidated: false`.
- `true` = reconciled, `false` = not reconciled.

## Reconcile / un-reconcile an expense

`PUT /expenses/:id`

Registered in `src/index.ts`, handled by `src/dlg/PutExpense.ts`; the update document is built by `ExpenseModel.updateExpense`.

### Path parameters
| Name | Required | Description |
|------|----------|-------------|
| `id` | yes | The id of the expense (Mongo `_id`). |

### Request body

Reconcile:
```json
{ "consolidated": true }
```

Un-reconcile:
```json
{ "consolidated": false }
```

`updateExpense` builds a `$set` with only the fields present in the body, so sending just `consolidated` leaves all other fields untouched. The flag is applied whenever `consolidated != null`, so `false` is honored as well as `true`. The same endpoint can update other fields (date, category, description, amount, ...) in the same call. `amount` is converted with `parseFloat`, consistent with `POST /expenses` (see [API endpoints](../interfaces/api-endpoints.md#post-expenses)).

### Response
The delegate returns nothing (`undefined`), so no payload is produced by the code itself; the exact HTTP body is decided by the `totoms` framework.

## Unreconciled months

`GET /insights/unconsolidated`

Registered in `src/index.ts`, handled by `src/dlg/insights/GetUnreviewedMonths.ts`.

### Query parameters
| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `targetCurrency` | no | `EUR` | The currency the totals are expressed in. |

### Response

```json
{
  "unconsolidated": [
    { "yearMonth": "202610", "totalAmount": 1520.4, "currency": "EUR" },
    { "yearMonth": "202609", "totalAmount": 980.0, "currency": "EUR" }
  ]
}
```

- `yearMonth`: the month (`YYYYMM`).
- `totalAmount`: sum of the unreconciled expenses of that month, in `currency`.
- `currency`: the `targetCurrency` that was requested.
- When nothing is unreconciled, `unconsolidated` is an empty array.

### Logic
1. Match expenses where:
   - `user` is the authenticated user's email;
   - `consolidated != true` (so `false`, `null` and a missing field all count as unreconciled);
   - `yearMonth` is **not the current month**. The current month is computed in the `Europe/Rome` timezone.
2. Group by `yearMonth`, summing `amountInEuro`.
3. Sort by `yearMonth`, descending (most recent month first).
4. If `targetCurrency` is not `EUR`, multiply each total by the EUR-to-target rate (`CurrencyConversion.getRateEURToTargetCurrency`). The currency is set on every item.

### Example
Today is November 2026. The user has unreconciled expenses in 202611, 202610 and 202609. The response lists only 202610 and 202609, because the current month (202611) is excluded.

## Known limitations
- **No dedicated reconcile endpoint.** Reconciliation is a flag on the generic update.
- **No ownership check on `PUT /expenses/:id`.** The update filter is only the `_id`, so any authenticated user who knows an id can change an expense, including its `consolidated` flag. (The insights endpoint, in contrast, filters by user.)
- **The current month is never reported**, even if it has unreconciled expenses.
- **Whole months only.** The insight reports a month as unreconciled if at least one expense is; it does not list which expenses.
- **The rate is fetched before the query** (outside the `try` block), even when `targetCurrency` is `EUR`. Non-`EUR` conversion is a plain multiplication of the EUR total.

## Out of scope
- Reconciliation of incomes (`consolidated` on `TotoIncome`).
- Adding a dedicated reconcile endpoint or an ownership check.

## Related code
- `src/dlg/PutExpense.ts`: update endpoint.
- `src/model/ExpenseModel.ts`: `updateExpense`.
- `src/model/ExpenseStore.ts`: `TotoExpense` with the `consolidated` default.
- `src/dlg/insights/GetUnreviewedMonths.ts`: unreconciled months insight.
- `src/util/CurrencyConversion.ts`: currency conversion.
