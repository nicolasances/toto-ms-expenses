# Expenses Per Month (stats)

## Summary
Answers: *"How much did I spend in each month?"* Returns the total amount of expenses of the authenticated user for every month that has at least one expense, in a requested window and currency.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such.

## Endpoint

`GET /stats/expensesPerMonth`

Registered in `src/index.ts`, handled by the delegate `src/dlg/stats/GetExpensesTotalPerMonth.ts`, which calls `ExpenseStore.getTotalsPerMonth` (`src/model/ExpenseStore.ts`). Results are accumulated in `MonthsTotals` / `MonthTotal`. The exchange rate comes from `CurrencyConversion.getRateEURToTargetCurrency` (`src/util/CurrencyConversion.ts`).

### Query parameters

| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `yearMonthGte` | no | `190001` | `YYYYMM`, parsed with `parseInt`. Only months `>= yearMonthGte` are included. |
| `yearMonthLte` | no | The current month in the `Europe/Rome` timezone | `YYYYMM`, parsed with `parseInt`. Only months `<= yearMonthLte` are included. |
| `currency` | no | `EUR` | The currency the totals are expressed in. |

There is no `user` parameter: the user is **taken from the authenticated user context** (`userContext.email`), not from the query string. Non-numeric `yearMonthGte` / `yearMonthLte` values are not validated (`parseInt` yields `NaN`).

## Response

```json
{
  "months": {
    "months": [
      { "yearMonth": 202509, "amount": 2310.4 },
      { "yearMonth": 202510, "amount": 2584.75 }
    ],
    "yearMonthGte": 190001
  }
}
```

Note the **double nesting**: the response is `{ "months": MonthsTotals }` and `MonthsTotals` itself has a `months` array.

| Field | Description |
|-------|-------------|
| `months.months[].yearMonth` | The year month of the total, as stored on the expenses (`YYYYMM`). |
| `months.months[].amount` | Sum of the user's expenses of that month, in the requested `currency`. Not rounded. |
| `months.yearMonthGte` | Echo of the `yearMonthGte` used. |

Months are sorted ascending by `yearMonth`. **Months without any expense are not present** (there are no zero-filled entries). If nothing matches, `months.months` is `[]` and the status is `200`.

## How it works

1. Reads `yearMonthGte`, `yearMonthLte` and `currency` (defaults above).
2. Fetches the EUR-to-target-currency rate (`1` when the target currency is `EUR` or missing).
3. Runs a MongoDB aggregation on the expenses collection: match `user` and `yearMonth` in `[yearMonthGte, yearMonthLte]`, group by `(yearMonth, currency)` summing `amount`, sort by `yearMonth`.
4. **Currency conversion:** for every `(yearMonth, currency)` group whose `currency` differs from the target currency, the sum is multiplied by the EUR-to-target rate. The result is added to the month total, so a month with expenses in several currencies yields one total.
5. The original `amount` is used, **not** the stored `amountInEuro`.

### Surprising behavior (not changed)
- **Conversion assumes every non-target currency is EUR.** The rate is always EUR-to-target, regardless of the expense's own currency. Example: with `currency=EUR` the rate is `1`, so an expense in `USD` is added **as is** (not converted). With `currency=DKK`, a `USD` expense is multiplied by the EUR-to-DKK rate.
- **Exchange rate failures yield `0`.** If the exchange rate API fails or is over quota, the rate is `0` (except for `DKK`, which falls back to `7.5`), so every converted amount becomes `0`. Rates are cached in memory per currency for the lifetime of the process.
- The amounts are not rounded (unlike the category stats endpoints).
- The `Europe/Rome` timezone is only used to compute the default of `yearMonthLte`.

## Out of scope
- Any change to the behavior above.
- Per-category totals: see [Category Totals Per Month](category-totals-per-month.md).
- Income totals: see [Incomes Per Month](incomes-per-month.md).

## Related code
- `src/index.ts`: where the endpoint is registered.
- `src/dlg/stats/GetExpensesTotalPerMonth.ts`: the delegate.
- `src/model/ExpenseStore.ts`: `getTotalsPerMonth`, `MonthsTotals`, `MonthTotal`.
- `src/util/CurrencyConversion.ts`: `getRateEURToTargetCurrency`.
