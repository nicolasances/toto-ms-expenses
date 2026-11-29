# Savings Per Year (stats)

## Summary
Answers: *"How much did I save in each year?"* For each year in which the authenticated user has expenses, returns `income - expenses` in the requested currency.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such.

## Endpoint

`GET /stats/savingsPerYear`

Registered in `src/index.ts`, handled by the delegate `src/dlg/stats/GetSavingsPerYear.ts`. It calls `ExpenseStore.getTotalsPerYear` and `IncomeStore.getTotalsPerYear`, and combines the results in the `SavingsPerYear` class defined in the delegate file. The exchange rate comes from `CurrencyConversion.getRateEURToTargetCurrency` (`src/util/CurrencyConversion.ts`).

### Query parameters

| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `yearMonthGte` | no | `190001` | `YYYYMM`, parsed with `parseInt`. Only expenses and incomes with `yearMonth >= yearMonthGte` are considered. |
| `currency` | no | `EUR` | The currency the savings are expressed in. |

There is **no upper bound** parameter (`yearMonthLte` is not read by this endpoint). The user is **taken from the authenticated user context** (`userContext.email`), not from the query string.

## Response

```json
{
  "savings": [
    { "year": "2024", "saving": 8120.5 },
    { "year": "2025", "saving": 6034.25 }
  ]
}
```

| Field | Description |
|-------|-------------|
| `savings[].year` | The year, as a **string** (`YYYY`). |
| `savings[].saving` | Total incomes minus total expenses of the year, in the requested `currency`. Can be negative. Not rounded. |

Years are in ascending order. If the user has no expenses, `savings` is `[]` and the status is `200`.

## How it works

1. Reads `yearMonthGte` and `currency` (defaults above).
2. Gets the **expense totals per year** (`ExpenseStore.getTotalsPerYear`) and the **income totals per year** (`IncomeStore.getTotalsPerYear`). Each runs a MongoDB aggregation matching the user and `yearMonth >= yearMonthGte`, grouping by `(year, currency)` (year = first 4 characters of `yearMonth`), then multiplying every group whose currency differs from the target currency by the EUR-to-target rate and adding up groups of the same year.
3. For each year **that has expenses**: `saving = -expenses + income`, where `income` is the income total of the same year, or `0` if there is none.

### Surprising behavior (not changed)
- **Years with incomes but no expenses are omitted.** The loop iterates over the expense years only, so such a year does not appear at all, even though its saving would be positive.
- **Currency conversion assumes every non-target currency is EUR**, and failures of the exchange rate API produce a rate of `0`. See [Expenses Per Month](expenses-per-month.md#surprising-behavior-not-changed).
- The current year is a partial year: it contains only what has been recorded so far.
- The `incomesPerYear == null` branch in the code (saving = negative expenses) is never hit in practice, since the store always returns an object.

## Out of scope
- Any change to the behavior above.
- Monthly granularity: see [Savings Per Month](savings-per-month.md).

## Related code
- `src/index.ts`: where the endpoint is registered.
- `src/dlg/stats/GetSavingsPerYear.ts`: the delegate and `SavingsPerYear` / `YearSaving`.
- `src/model/ExpenseStore.ts`: `getTotalsPerYear`, `YearsTotals`, `YearTotal`.
- `src/model/IncomeStore.ts`: `getTotalsPerYear`.
- `src/util/CurrencyConversion.ts`: `getRateEURToTargetCurrency`.
