# Category Totals Per Month (stats)

## Summary
Answers: *"How much did I spend in each category, month by month?"* For every expense category of the authenticated user, returns the monthly totals in the requested currency.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such.

## Endpoint

`GET /stats/categoryTotalsPerMonth`

Registered in `src/index.ts`, handled by the delegate `src/dlg/stats/GetCategoriesTotalsPerMonth.ts`, which calls `ExpenseStore.getCategoryTotalsPerMonth` (`src/model/ExpenseStore.ts`). Results are accumulated in `CategoryMonthsTotals` / `MonthTotal`. The exchange rate comes from `CurrencyConversion.getRateEURToTargetCurrency` (`src/util/CurrencyConversion.ts`).

### Query parameters

| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `yearMonthGte` | no | `190001` | `YYYYMM`, parsed with `parseInt`. Only months `>= yearMonthGte` are included. |
| `currency` | no | `EUR` | The currency the totals are expressed in. |
| `yearMonthLte` | no | - | **Read by the delegate but never used.** It has no effect: there is no upper bound. |

The user is **taken from the authenticated user context** (`userContext.email`), not from the query string.

## Response

```json
{
  "categories": [
    {
      "category": "GROCERIES",
      "months": [
        { "yearMonth": 202509, "amount": 412.3 },
        { "yearMonth": 202510, "amount": 389.9 }
      ],
      "yearMonthGte": 190001
    },
    {
      "category": "RENT",
      "months": [
        { "yearMonth": 202509, "amount": 1200 },
        { "yearMonth": 202510, "amount": 1200 }
      ],
      "yearMonthGte": 190001
    }
  ]
}
```

| Field | Description |
|-------|-------------|
| `categories[].category` | The expense category, as stored on the expenses. |
| `categories[].months[].yearMonth` | The year month (`YYYYMM`). |
| `categories[].months[].amount` | Sum of the user's expenses of that category in that month, in the requested `currency`. |
| `categories[].yearMonthGte` | Echo of the `yearMonthGte` used. |

Categories are sorted alphabetically and months ascending. Only categories and months **with at least one expense** are present. If nothing matches, `categories` is `[]` and the status is `200`.

## How it works

1. Reads `yearMonthGte` and `currency` (defaults above).
2. Fetches the EUR-to-target-currency rate (`1` when the target currency is `EUR` or missing).
3. Runs a MongoDB aggregation on the expenses collection: match `user` and `yearMonth >= yearMonthGte`, group by `(category, yearMonth, currency)` summing `amount`, sort by category and `yearMonth`.
4. For every group whose `currency` differs from the target currency, the sum is multiplied by the rate **and rounded to 2 decimals**. Groups of the same category and month (different currencies) are added together.

### Surprising behavior (not changed)
- **`yearMonthLte` is ignored**, unlike in [Expenses Per Month](expenses-per-month.md). Future-dated expenses are included.
- **Rounding is partial:** converted groups are rounded to 2 decimals, groups already in the target currency are not.
- **Currency conversion assumes every non-target currency is EUR**, and failures of the exchange rate API produce a rate of `0`. See [Expenses Per Month](expenses-per-month.md#surprising-behavior-not-changed).

## Out of scope
- Any change to the behavior above.
- Yearly averages per category: see [Category Average Monthly Spend Per Year](category-avg-monthly-spend-per-year.md).

## Related code
- `src/index.ts`: where the endpoint is registered.
- `src/dlg/stats/GetCategoriesTotalsPerMonth.ts`: the delegate.
- `src/model/ExpenseStore.ts`: `getCategoryTotalsPerMonth`, `CategoryMonthsTotals`, `MonthTotal`.
- `src/util/CurrencyConversion.ts`: `getRateEURToTargetCurrency`.
