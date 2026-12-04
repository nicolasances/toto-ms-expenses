import { ValidationError } from "totoms";

/**
 * Converts an amount received from a client (number or numeric string) to a number.
 *
 * Rules:
 * - Numeric strings (e.g. "24") are converted with parseFloat
 * - Numbers are returned unchanged
 * - Anything that results in NaN is rejected with a 400 ValidationError
 *
 * @param {any} amount - the amount as received in the request
 *
 * @returns {number} the amount as a number
 */
export function parseAmount(amount: any): number {

    const parsedAmount = parseFloat(amount);

    if (isNaN(parsedAmount)) throw new ValidationError(400, `Invalid amount provided: ${amount}`);

    return parsedAmount;
}
