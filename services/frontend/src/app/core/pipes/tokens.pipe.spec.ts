import { TokensPipe } from "./tokens.pipe";

describe("TokensPipe", () => {
    let pipe: TokensPipe;

    beforeEach(() => {
        pipe = new TokensPipe();
    });

    const cases: [number, string][] = [
        [0, "0"],
        [5000, "5 000"],
        [50000, "50 000"],
        [99999, "99 999"],
        [100000, "0,1M"],
        [123456, "0,12M"],
        [500000, "0,5M"],
        [1000000, "1M"],
        [1500000, "1,5M"],
        [20000000, "20M"],
        [47000000000, "47 000M"],
    ];

    // fr-FR groups digits with a (narrow) no-break space depending on the engine
    const normalize = (text: string) => text.replace(/\s/g, " ");

    for (const [value, expected] of cases) {
        it(`should display ${value} tokens as ${expected}`, () => {
            expect(normalize(pipe.transform(value))).toBe(expected);
        });
    }

    it("should return an empty string when the value is undefined or null", () => {
        expect(pipe.transform(undefined)).toBe("");
        expect(pipe.transform(null)).toBe("");
    });

    it("should return the raw value when it is not a finite number", () => {
        expect(pipe.transform(Number.NaN)).toBe("NaN");
    });
});
