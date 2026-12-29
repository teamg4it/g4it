import { Title } from "@angular/platform-browser";
import { TranslateService } from "@ngx-translate/core";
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
});
