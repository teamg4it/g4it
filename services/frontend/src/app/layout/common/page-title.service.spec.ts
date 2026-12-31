import { DestroyRef } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { TranslateService } from "@ngx-translate/core";
import { MonthYearPipe } from "src/app/core/pipes/monthyear.pipe";
import { Subject } from "rxjs";
import { PageTitleService } from "./page-title.service";

describe("PageTitleService", () => {
    let title: jasmine.SpyObj<Title>;
    let translate: jasmine.SpyObj<TranslateService>;
    let service: PageTitleService;

    beforeEach(() => {
        title = jasmine.createSpyObj<Title>("Title", ["setTitle"]);
        translate = jasmine.createSpyObj<TranslateService>("TranslateService", [
            "instant",
        ]);
        translate.instant.and.returnValue("Comparison of two versions");
        service = new PageTitleService(title, translate);
    });

    it("should compose translated title segments in order", () => {
        service.setTranslatedTitle(
            "comparison-title",
            ["Service name"],
            ["Version 1", "Version 2"],
        );

        expect(title.setTitle).toHaveBeenCalledWith(
            "Service name - Comparison of two versions - Version 1 - Version 2",
        );
    });

    it("should omit empty optional segments", () => {
        service.setTranslatedTitle("comparison-title", ["Service name", undefined]);

        expect(title.setTitle).toHaveBeenCalledWith(
            "Service name - Comparison of two versions",
        );
    });

    it("should use empty context segments by default", () => {
        service.setTranslatedTitle("comparison-title");

        expect(title.setTitle).toHaveBeenCalledWith("Comparison of two versions");
    });

    it("should omit the translated segment when it is empty", () => {
        translate.instant.and.returnValue("");

        service.setTranslatedTitle("missing-title", ["Service name"]);

        expect(title.setTitle).toHaveBeenCalledWith("Service name");
    });

    it("should pass interpolation parameters to the translation", () => {
        const params = { versionDate: "April 2025" };

        service.setTranslatedTitle("version-title", [], [], params);

        expect(translate.instant).toHaveBeenCalledWith("version-title", params);
    });

    it("should build version inventory titles", () => {
        service.setInventoryTitle(
            "06-2023",
            "INFORMATION_SYSTEM",
            "equipment",
            "June 2023",
        );

        expect(translate.instant).toHaveBeenCalledWith(
            "inventories.version-equipment-title",
            { versionDate: "June 2023" },
        );
    });

    it("should build simulation inventory titles", () => {
        service.setInventoryTitle(
            "Scenario Alpha",
            "SIMULATION",
            "application",
            undefined,
        );

        expect(translate.instant).toHaveBeenCalledWith(
            "inventories.simulation-application-title",
            { simulationName: "Scenario Alpha" },
        );
    });

    it("should suppress inventory titles without a name", () => {
        service.setInventoryTitle(undefined, "SIMULATION", "equipment", undefined);

        expect(title.setTitle).not.toHaveBeenCalled();
    });

    it("should format version names before setting inventory page titles", () => {
        const monthYearPipe = jasmine.createSpyObj<MonthYearPipe>("MonthYearPipe", [
            "transform",
        ]);
        monthYearPipe.transform.and.returnValue("June 2023");

        service.setInventoryPageTitle(
            { name: "06-2023", type: "INFORMATION_SYSTEM" },
            "equipment",
            monthYearPipe,
        );

        expect(monthYearPipe.transform).toHaveBeenCalledWith("06-2023");
        expect(translate.instant).toHaveBeenCalledWith(
            "inventories.version-equipment-title",
            { versionDate: "June 2023" },
        );
    });

    it("should refresh inventory titles when the language changes", () => {
        const languageChanges = new Subject();
        Object.defineProperty(translate, "onLangChange", { value: languageChanges });
        const destroyRef = jasmine.createSpyObj<DestroyRef>("DestroyRef", ["onDestroy"], {
            destroyed: false,
        });
        const monthYearPipe = jasmine.createSpyObj<MonthYearPipe>("MonthYearPipe", [
            "transform",
        ]);
        monthYearPipe.transform.and.returnValue("June 2023");

        service.watchInventoryTitle(
            () => ({ name: "06-2023", type: "INFORMATION_SYSTEM" }),
            "equipment",
            monthYearPipe,
            destroyRef,
        );

        languageChanges.next({});

        expect(translate.instant).toHaveBeenCalledWith(
            "inventories.version-equipment-title",
            { versionDate: "June 2023" },
        );
    });
});
