import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { Stat } from "src/app/core/interfaces/footprint.interface";
import { StatGroup } from "src/app/core/interfaces/indicator.interface";
import { SharedModule } from "src/app/core/shared/shared.module";

@Component({
    selector: "app-indicator-section",
    imports: [SharedModule],
    templateUrl: "./indicator-section.component.html",
    styleUrl: "./indicator-section.component.scss",
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IndicatorSectionComponent {
    statGroups = input<StatGroup[]>([]);
    /** When provided, indicators are displayed in a single area without group subtitles. */
    stats = input<Stat[] | undefined>(undefined);
    isApplication = input<boolean>(false);
    infoText = input<string>("");

    protected readonly groups = computed<StatGroup[]>(() => {
        const stats = this.stats();
        return stats ? [{ subtitle: "", items: stats }] : this.statGroups();
    });
    protected readonly isSingleArea = computed(() => this.stats() !== undefined);
}
