# Category Average Monthly Spend Per Year (stats)

## Summary
Answers: *"On average, how much do I spend per month on each category, in each year?"* For every expense category of the authenticated user, returns for each year the yearly total divided by the number of months of that year.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such.

## Endpoint

`GET /stats/categoryAvgMonthlySpendPerYear`

Registered in `src/index.ts`, handled by the delegate `src/dlg/stats/GetCategoriesAvgMonthlySpendPerYear.ts`, which calls `ExpenseStore.getAverageYearlySpendPerCategory` (`src/model/ExpenseStore.ts`). Results are accumulated in `AverageMonthlyCategorySpendPerYear` / `AverageMonthlySpend`. The exchange rate comes from `CurrencyConversion.getRateEURToTargetCurrency` (`src/util/CurrencyConversion.ts`).

### Query parameters

| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `yearMonthGte` | no | `190001` | `YYYYMM`, parsed with `parseInt`. Only expenses with `yearMonth >= yearMonthGte` are considered. |
| `currency` | no | `EUR` | The currency the averages are expressed in. |
| `yearMonthLte` | no | - | **Read by the delegate but never used.** It has no effect: there is no upper bound. |

The user is **taken from the authenticated user context** (`userContext.email`), not from the query string.

## Response

```json
{
  "categories": [
    {
      "category": "GROCERIES",
      "avgMonthlySpend": [
        { "year": 2024, "amount": 395.12 },
        { "year": 2025, "amount": 410.5 }
      ]
    }
  ]
}
```

| Field | Description |
|-------|-------------|
| `categories[].category` | The expense category. |
| `categories[].avgMonthlySpend[].year` | The year, as a **number**. |
| `categories[].avgMonthlySpend[].amount` | Average monthly spend of that category in that year, in the requested `currency`, rounded to 2 decimals. |

Categories are sorted alphabetically and years ascending. Only categories and years **with at least one expense** are present. If nothing matches, `categories` is `[]` and the status is `200`.

## How it works

1. Reads `yearMonthGte` and `currency` (defaults above).
2. Fetches the EUR-to-target-currency rate (`1` when the target currency is `EUR` or missing).
3. Runs a MongoDB aggregation on the expenses collection: match `user` and `yearMonth >= yearMonthGte`, group by `(category, year, currency)` summing `amount`, sort by category and year.
4. For each group: convert to the target currency if the currency differs (multiply by the rate, round to 2 decimals), then divide by the **number of months** and round to 2 decimals. The number of months is:
   - `12` for every year except the current one;
   - for the **current year**, the current month number (January = 1), so the average covers the months elapsed so far, the current month included.
5. Groups of the same category and year (different currencies) are added together.

### Surprising behavior (not changed)
- **The divisor is always 12 for past years**, even if the user only has data for part of that year (for example when the data starts mid-year, or when `yearMonthGte` falls mid-year). The average is then understated.
- **Future years** are also divided by 12.
- **"Current year/month" uses the server's local time** (`new Date()`), while other stats use `Europe/Rome`. Around midnight on month and year boundaries, or on a server in another timezone, the divisor can differ.
- **`yearMonthLte` is ignored.**
- **Currency conversion assumes every non-target currency is EUR**, and failures of the exchange rate API produce a rate of `0`. See [Expenses Per Month](expenses-per-month.md#surprising-behavior-not-changed).

## Out of scope
- Any change to the behavior above.

## Related code
- `src/index.ts`: where the endpoint is registered.
- `src/dlg/stats/GetCategoriesAvgMonthlySpendPerYear.ts`: the delegate.
- `src/model/ExpenseStore.ts`: `getAverageYearlySpendPerCategory`, `AverageMonthlyCategorySpendPerYear`, `AverageMonthlySpend`.
- `src/util/CurrencyConversion.ts`: `getRateEURToTargetCurrency`.
