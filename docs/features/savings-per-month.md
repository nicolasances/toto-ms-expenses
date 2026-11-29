# Savings Per Month (stats)

## Summary
Answers: *"How much did I save in each month?"* For each month in which the authenticated user has expenses, returns `income - expenses` in the requested currency.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such. It is the monthly counterpart of [Savings Per Year](savings-per-year.md).

## Endpoint

`GET /stats/savingsPerMonth`

Registered in `src/index.ts`, handled by the delegate `src/dlg/stats/GetSavingsPerMonth.ts`. It calls `ExpenseStore.getTotalsPerMonth` and `IncomeStore.getTotalsPerMonth` and combines the results in the `SavingsPerMonth` class defined in the delegate file. The exchange rate comes from `CurrencyConversion.getRateEURToTargetCurrency` (`src/util/CurrencyConversion.ts`).

### Query parameters

| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `yearMonthGte` | no | `190001` | `YYYYMM`, parsed with `parseInt`. Only months `>= yearMonthGte` are considered. |
| `yearMonthLte` | no | The current month in the `Europe/Rome` timezone | `YYYYMM`, parsed with `parseInt`. Only months `<= yearMonthLte` are considered. |
| `currency` | no | `EUR` | The currency the savings are expressed in. |

The user is **taken from the authenticated user context** (`userContext.email`), not from the query string.

## Response

```json
{
  "savings": [
    { "year": "2025", "month": "09", "saving": 1889.6 },
    { "year": "2025", "month": "10", "saving": 1615.25 }
  ]
}
```

| Field | Description |
|-------|-------------|
| `savings[].year` | The year, as a **string** (`YYYY`). |
| `savings[].month` | The month, as a **string** (`MM`, zero padded). |
| `savings[].saving` | Total incomes minus total expenses of the month, in the requested `currency`. Can be negative. Not rounded. |

Months are in ascending order. If the user has no expenses in the window, `savings` is `[]` and the status is `200`.

## How it works

1. Reads `yearMonthGte`, `yearMonthLte` and `currency` (defaults above).
2. Gets the expense totals per month and the income totals per month for the same window and currency (see [Expenses Per Month](expenses-per-month.md) and [Incomes Per Month](incomes-per-month.md) for how those are computed, including currency conversion).
3. For each month **that has expenses**: `saving = -expenses + income`, where `income` is the income total of the same month, or `0` if there is none. `year` and `month` are obtained by splitting the `yearMonth` string (first 4 characters / the rest).

### Surprising behavior (not changed)
- **Months with incomes but no expenses are omitted**, because the loop iterates over the expense months only.
- **Currency conversion assumes every non-target currency is EUR**, and failures of the exchange rate API produce a rate of `0`. See [Expenses Per Month](expenses-per-month.md#surprising-behavior-not-changed).
- The `incomesPerMonth == null` branch in the code is never hit in practice, since the store always returns an object.

## Out of scope
- Any change to the behavior above.

## Related code
- `src/index.ts`: where the endpoint is registered.
- `src/dlg/stats/GetSavingsPerMonth.ts`: the delegate and `SavingsPerMonth` / `MonthSaving`.
- `src/model/ExpenseStore.ts`: `getTotalsPerMonth`, `MonthsTotals`.
- `src/model/IncomeStore.ts`: `getTotalsPerMonth`.
- `src/util/CurrencyConversion.ts`: `getRateEURToTargetCurrency`.
