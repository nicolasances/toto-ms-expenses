# Get Expenses (of a year month)

## Summary
Provides an endpoint to retrieve a list of expenses, filtered and optionally sorted. The most common use is retrieving **the expenses of a given year month** (`yearMonth=YYYYMM`), but every filter below can be used alone or combined.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such.

## Endpoint

`GET /expenses`

Registered in `src/index.ts`, handled by the delegate `src/dlg/GetExpenses.ts`. Filtering and sorting are built in `ExpenseModel.filterExpenses` and `ExpenseModel.sortExpenses` (`src/model/ExpenseModel.ts`).

### Query parameters: filters
All filters are combined with a logical `$and`. A filter that is not provided is not applied.

| Name | Required | Description |
|------|----------|-------------|
| `user` | **yes** | The user whose expenses are returned. If absent, the endpoint answers `400` with `Missing user field`. It is taken **from the query string, not from the authenticated user**. The special value `user=all` removes the user filter and returns the expenses of **all users**. |
| `yearMonth` | no | `YYYYMM`, parsed as an integer. Exact match on `yearMonth`. |
| `category` | no | Exact match on `category`. |
| `currency` | no | Exact match on the expense's `currency`. This is a filter only: **no currency conversion** takes place. |
| `dateGte` | no | `YYYYMMDD`, parsed as an integer. Matches expenses with `date >= dateGte`. |
| `tag` | no | Formatted as `tagName:tagValue`. Matched against `additionalData.<tagName>` equal to `tagValue`. |
| `monthly` | no | Matches `monthly` against `Boolean(<query string value>)`. Note: any non-empty string, **including `"false"`, is truthy**, so `monthly=false` behaves like `monthly=true`. |
| `monthlyIsNull` | no | If truthy (same `Boolean` caveat, so any non-empty value), matches expenses where `monthly` is null. |
| `maxResults` | no | Maximum number of results. Defaults to `0`, which means **no limit**. |
| `cardId`, `cardMonth`, `cardYear` | no | Listed in the JSDoc of `GetExpenses.ts` but **ignored** by the implementation. They have no effect. |

### Query parameters: sorting
Sorting is optional and **only one sort applies**. The sort flags are enabled with the literal value `true`; the first enabled one, in this precedence order, wins and the others are ignored:

1. `sortAmount=true`: sort by `amount`
2. `sortYearMonth=true`: sort by `yearMonth`
3. `sortDate=true`: sort by `date`

`sortDesc=true` makes the chosen sort **descending**; otherwise it is ascending. `sortDesc` alone does nothing.

**Default:** if no sort flag is `true`, no sort is applied and the results come back in the database's natural order (no ordering guarantee).

Note that sorting by `amount` uses the amount in the original currency, not a converted one.

### Response

```json
{
  "expenses": [
    {
      "id": "6650f0c2a1b2c3d4e5f60718",
      "amount": 54.3,
      "amountInEuro": 54.3,
      "category": "GROCERIES",
      "date": 20251014,
      "description": "Weekly groceries",
      "yearMonth": 202510,
      "consolidated": true,
      "currency": "EUR",
      "user": "john@example.com",
      "monthly": null,
      "tags": []
    }
  ]
}
```

Each item is mapped by `ExpenseModel.fromPersistedObject`, with the fields `id`, `amount`, `amountInEuro`, `category`, `date`, `description`, `yearMonth`, `consolidated`, `currency`, `user`, `monthly`, `tags`.

- Amounts are returned **in their original currency** (`amount` + `currency`). No conversion is applied; `amountInEuro` is the value stored with the expense.
- When nothing matches, the response is `{ "expenses": [] }` with status `200`.

## Example: expenses of a year month

Request: all October 2025 expenses of a user, biggest first, at most 10.

```
GET /expenses?user=john@example.com&yearMonth=202510&sortAmount=true&sortDesc=true&maxResults=10
```

Response (`200`):

```json
{
  "expenses": [
    {
      "id": "6650f0c2a1b2c3d4e5f60001",
      "amount": 1200,
      "amountInEuro": 1200,
      "category": "RENT",
      "date": 20251001,
      "description": "October rent",
      "yearMonth": 202510,
      "consolidated": true,
      "currency": "EUR",
      "user": "john@example.com",
      "monthly": true,
      "tags": []
    },
    {
      "id": "6650f0c2a1b2c3d4e5f60718",
      "amount": 54.3,
      "amountInEuro": 54.3,
      "category": "GROCERIES",
      "date": 20251014,
      "description": "Weekly groceries",
      "yearMonth": 202510,
      "consolidated": true,
      "currency": "EUR",
      "user": "john@example.com",
      "monthly": null,
      "tags": []
    }
  ]
}
```

Missing `user`:

```
GET /expenses?yearMonth=202510   ->   400  Missing user field
```

## Out of scope
- Any change to the endpoint behavior (including taking `user` from the authenticated context, or the `user=all` behavior).
- Implementing the `cardId` / `cardMonth` / `cardYear` filters.
- Fixing the outdated JSDoc in `src/dlg/GetExpenses.ts` or the `Boolean("false")` behavior of the `monthly` filter.
- Other expense endpoints (e.g. `GET /expenses/:yearMonth/total`, stats endpoints).

## Related code
- `src/index.ts`: where the endpoint is registered.
- `src/dlg/GetExpenses.ts`: the delegate (validation, `maxResults` default, query execution).
- `src/model/ExpenseModel.ts`: `filterExpenses`, `sortExpenses`, `fromPersistedObject`.
