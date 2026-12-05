# API Endpoints

> Note: this document currently covers only the endpoints listed below. Endpoints added before this document was created are not documented here yet.

- [Predictions](#predictions)
- [Expenses](#expenses)

## Predictions
| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| GET | `/predictions/salary` | Predicts the next salary as the average of the last three completed months |

### GET /predictions/salary
**Used for:** showing the user the salary they can expect next, for example to plan savings. The logic is a plain average (no ML), described in [Salary Prediction](../features/salary-prediction.md).

**Request:** no body. Optional query parameter `currency` (default `EUR`).

**Response:** [`SalaryPrediction`](../../src/model/SalaryPredictor.ts)
```json
{ "predictedSalary": 4200.5, "currency": "EUR", "basedOnMonths": [202608, 202609, 202610] }
```
When there is no salary in the window, the status is `200` and `predictedSalary` is `null`, with an empty `basedOnMonths`.

**Implementation:** [`GetSalaryPrediction`](../../src/dlg/predictions/GetSalaryPrediction.ts)


## Expenses
| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| POST | `/expenses` | Creates an expense |

### POST /expenses
**Used for:** recording a new expense for the authenticated user.

**Request:** JSON body with `amount`, `date`, `currency` (mandatory) and `description`, `category`, `monthly` (optional). `amount` is accepted as a number or a numeric string (e.g. `24` or `"24"`) and is always stored as a number. An `amount` that is not a valid number (e.g. `"abc"`) is rejected with a `400` `ValidationError`. Missing `amount`, `date` or `currency` also returns `400`.

**Response:** `{ "id": "<expenseId>" }`

**Implementation:** [`PostExpense`](../../src/dlg/PostExpense.ts), amount conversion in [`parseAmount`](../../src/util/AmountParser.ts)
