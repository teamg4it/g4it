import { Pipe, PipeTransform } from "@angular/core";

const MILLION = 1_000_000;
const MILLION_DISPLAY_THRESHOLD = 100_000;

/**
 * Displays the full number of tokens below 100,000 and a value in millions
 * (up to two decimals, "M" suffix) from 100,000. Display only.
 */
@Pipe({
    name: "tokens",
    standalone: true,
})
export class TokensPipe implements PipeTransform {
    private readonly formatter = new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 2,
    });

    transform(value: number | null | undefined): string {
        if (value === undefined || value === null) return "";
        const tokens = Number(value);
        if (!Number.isFinite(tokens)) return String(value);

        return tokens >= MILLION_DISPLAY_THRESHOLD
            ? `${this.formatter.format(tokens / MILLION)}M`
            : this.formatter.format(tokens);
    }
}
