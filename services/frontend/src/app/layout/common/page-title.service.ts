import { DestroyRef, Injectable } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Title } from "@angular/platform-browser";
import { TranslateService } from "@ngx-translate/core";
import { Inventory } from "src/app/core/interfaces/inventory.interfaces";
import { MonthYearPipe } from "src/app/core/pipes/monthyear.pipe";
import { Constants } from "src/constants";

@Injectable({
    providedIn: "root",
})
export class PageTitleService {
    constructor(
        private readonly title: Title,
        private readonly translate: TranslateService,
    ) { }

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

    setInventoryPageTitle(
        inventory: Pick<Inventory, "name" | "type"> | undefined,
        view: "equipment" | "application",
        monthYearPipe: MonthYearPipe,
    ): void {
        if (!inventory?.name) return;

        this.setInventoryTitle(
            inventory.name,
            inventory.type,
            view,
            monthYearPipe.transform(inventory.name),
        );
    }

    watchInventoryTitle(
        getInventory: () => Pick<Inventory, "name" | "type"> | undefined,
        view: "equipment" | "application",
        monthYearPipe: MonthYearPipe,
        destroyRef: DestroyRef,
    ): () => void {
        const updateTitle = () =>
            this.setInventoryPageTitle(getInventory(), view, monthYearPipe);
        this.translate.onLangChange
            .pipe(takeUntilDestroyed(destroyRef))
            .subscribe(updateTitle);
        return updateTitle;
    }
}
