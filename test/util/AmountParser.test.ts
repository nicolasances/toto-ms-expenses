import assert from "assert";
import { ValidationError } from "totoms";
import { parseAmount } from "../../src/util/AmountParser";

describe("AmountParser.parseAmount", () => {

    it("converts a numeric string to a number", () => {

        assert.strictEqual(parseAmount("24"), 24);

    })

    it("leaves a number unchanged", () => {

        assert.strictEqual(parseAmount(24.5), 24.5);

    })

    it("rejects a string that is not a valid number with a 400 ValidationError", () => {

        assert.throws(() => parseAmount("abc"), (error: any) => error instanceof ValidationError && error.code === 400);

    })

})
