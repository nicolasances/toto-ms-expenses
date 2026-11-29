# Incomes Per Month (stats)

## Summary
Answers: *"How much did I earn in each month?"* Returns the total amount of incomes of the authenticated user for every month that has at least one income, in a requested window and currency.

This document describes the **current implementation as-is**. Where the behavior is surprising it is flagged as such. It is the income counterpart of [Expenses Per Month](expenses-per-month.md) and works the same way, on the incomes collection.

## Endpoint

`GET /stats/incomesPerMonth`

Registered in `src/index.ts`, handled by the delegate `src/dlg/stats/GetIncomesTotalPerMonth.ts`, which calls `IncomeStore.getTotalsPerMonth` (`src/model/IncomeStore.ts`). Results are accumulated in `MonthsTotals` / `MonthTotal` (defined in `src/model/ExpenseStore.ts`). The exchange rate comes from `CurrencyConversion.getRateEURToTargetCurrency` (`src/util/CurrencyConversion.ts`).

### Query parameters

| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `yearMonthGte` | no | `190001` | `YYYYMM`, parsed with `parseInt`. Only months `>= yearMonthGte` are included. |
| `yearMonthLte` | no | The current month in the `Europe/Rome` timezone | `YYYYMM`, parsed with `parseInt`. Only months `<= yearMonthLte` are included. |
| `currency` | no | `EUR` | The currency the totals are expressed in. |

There is no `user` parameter: the user is **taken from the authenticated user context** (`userContext.email`). Non-numeric `yearMonthGte` / `yearMonthLte` values are not validated (`parseInt` yields `NaN`).

The store method also accepts an optional `category` filter, but this endpoint **does not expose it**: all incomes are included. (The category filter is used by [Salary Prediction](salary-prediction.md).)

## Response

```json
{
  "months": {
    "months": [
      { "yearMonth": 202509, "amount": 4200 },
      { "yearMonth": 202510, "amount": 4200 }
    ],
    "yearMonthGte": 190001
  }
}
```

Note the **double nesting**: the response is `{ "months": MonthsTotals }` and `MonthsTotals` itself has a `months` array.

| Field | Description |
|-------|-------------|
| `months.months[].yearMonth` | The year month of the total, as stored on the incomes (`YYYYMM`). |
| `months.months[].amount` | Sum of the user's incomes of that month, in the requested `currency`. Not rounded. |
| `months.yearMonthGte` | Echo of the `yearMonthGte` used. |

Months are sorted ascending by `yearMonth`. **Months without any income are not present.** If nothing matches, `months.months` is `[]` and the status is `200`.

## How it works

1. Reads `yearMonthGte`, `yearMonthLte` and `currency` (defaults above).
2. Fetches the EUR-to-target-currency rate (`1` when the target currency is `EUR` or missing).
3. Runs a MongoDB aggregation on the **incomes** collection: match `user` and `yearMonth` in `[yearMonthGte, yearMonthLte]`, group by `(yearMonth, currency)` summing `amount`, sort by `yearMonth`.
4. **Currency conversion:** for every group whose `currency` differs from the target currency, the sum is multiplied by the EUR-to-target rate; groups of the same month are then added up.

### Surprising behavior (not changed)
Same as [Expenses Per Month](expenses-per-month.md#surprising-behavior-not-changed):
- The conversion assumes every non-target currency is EUR (e.g. a `USD` income is not converted when `currency=EUR`).
- If the exchange rate API fails, the rate is `0` (except `DKK`, `7.5`), so converted amounts become `0`.
- Amounts are not rounded.

## Out of scope
- Any change to the behavior above.
- Exposing the `category` filter on this endpoint.

## Related code
- `src/index.ts`: where the endpoint is registered.
- `src/dlg/stats/GetIncomesTotalPerMonth.ts`: the delegate.
- `src/model/IncomeStore.ts`: `getTotalsPerMonth`.
- `src/model/ExpenseStore.ts`: `MonthsTotals`, `MonthTotal`.
- `src/util/CurrencyConversion.ts`: `getRateEURToTargetCurrency`.
