import { Injectable } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { TranslateService } from "@ngx-translate/core";
import { Constants } from "src/constants";

@Injectable({
    providedIn: "root",
})
export class PageTitleService {
    constructor(
        private readonly title: Title,
        private readonly translate: TranslateService,
    ) {}

    setTranslatedTitle(
        titleKey: string,
        before: (string | undefined)[] = [],
        after: (string | undefined)[] = [],
        interpolateParams?: Record<string, unknown>,
    ): void {
        const translatedTitle = this.translate.instant(titleKey, interpolateParams);
        this.title.setTitle(
            [...before, translatedTitle, ...after]
                .filter((part): part is string => !!part)
                .join(" - "),
        );
    }

    setInventoryTitle(
        inventoryName: string | undefined,
        inventoryType: string | undefined,
        view: "equipment" | "application",
        versionDate: string | undefined,
    ): void {
        if (!inventoryName) return;

        const isSimulation = inventoryType === Constants.INVENTORY_TYPE.SIMULATION;
        const titleKey = isSimulation
            ? `inventories.simulation-${view}-title`
            : `inventories.version-${view}-title`;
        const interpolateParams = isSimulation
            ? { simulationName: inventoryName }
            : { versionDate };

        this.setTranslatedTitle(titleKey, [], [], interpolateParams);
    }
}
