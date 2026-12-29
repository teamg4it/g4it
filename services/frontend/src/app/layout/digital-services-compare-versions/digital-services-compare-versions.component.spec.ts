import { TestBed } from "@angular/core/testing";
import { ActivatedRoute } from "@angular/router";
import { TranslateService } from "@ngx-translate/core";
import { of, Subject } from "rxjs";
import { DecimalsPipe } from "src/app/core/pipes/decimal.pipe";
import { IntegerPipe } from "src/app/core/pipes/integer.pipe";
import { CompareVersion } from "src/app/core/interfaces/digital-service-version.interface";
import { DigitalService } from "src/app/core/interfaces/digital-service.interfaces";
import { DigitalServiceVersionDataService } from "src/app/core/service/data/digital-service-version-data-service";
import { DigitalServicesDataService } from "src/app/core/service/data/digital-services-data.service";
import { PageTitleService } from "../common/page-title.service";
import { DigitalServicesCompareVersionsComponent } from "./digital-services-compare-versions.component";

describe("DigitalServicesCompareVersionsComponent title", () => {
    let onLangChange: Subject<unknown>;
    let pageTitle: jasmine.SpyObj<PageTitleService>;
    let versionDataService: jasmine.SpyObj<DigitalServiceVersionDataService>;
    let digitalServicesDataService: jasmine.SpyObj<DigitalServicesDataService>;

    beforeEach(() => {
        onLangChange = new Subject();
        pageTitle = jasmine.createSpyObj<PageTitleService>("PageTitleService", [
            "setTranslatedTitle",
        ]);
        versionDataService = jasmine.createSpyObj<DigitalServiceVersionDataService>(
            "DigitalServiceVersionDataService",
            ["compareVersions"],
        );
        versionDataService.compareVersions.and.returnValue(
            of([
                { versionName: "v1" } as CompareVersion,
                { versionName: "" } as CompareVersion,
                { versionName: "v2" } as CompareVersion,
            ]),
        );
        digitalServicesDataService = jasmine.createSpyObj<DigitalServicesDataService>(
            "DigitalServicesDataService",
            ["get"],
        );
        digitalServicesDataService.get.and.returnValue(
            of({ name: "Compute service" } as DigitalService),
        );

        TestBed.configureTestingModule({
            providers: [
                {
                    provide: ActivatedRoute,
                    useValue: {
                        snapshot: {
                            paramMap: { get: () => "service-version-uid" },
                        },
                        queryParams: of({ version1: "v1-id", version2: "v2-id" }),
                    },
                },
                { provide: TranslateService, useValue: { onLangChange } },
                { provide: PageTitleService, useValue: pageTitle },
                {
                    provide: DigitalServiceVersionDataService,
                    useValue: versionDataService,
                },
                {
                    provide: DigitalServicesDataService,
                    useValue: digitalServicesDataService,
                },
                IntegerPipe,
                DecimalsPipe,
            ],
        });
    });

    it("should title the service with the compared versions and refresh on language change", async () => {
        const component = TestBed.runInInjectionContext(
            () => new DigitalServicesCompareVersionsComponent(),
        );
        spyOn(component, "transformVersionData");

        component.ngOnInit();
        await component.getDigitalService();

        expect(versionDataService.compareVersions).toHaveBeenCalledWith("v1-id", "v2-id");
        expect(component.transformVersionData).toHaveBeenCalled();
        expect(digitalServicesDataService.get).toHaveBeenCalledWith(
            "service-version-uid",
        );
        expect(pageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.version.comparison-of-two-versions-title",
            ["Compute service"],
            ["v1", "v2"],
        );

        pageTitle.setTranslatedTitle.calls.reset();
        onLangChange.next({});
        expect(pageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.version.comparison-of-two-versions-title",
            ["Compute service"],
            ["v1", "v2"],
        );
    });

    it("should not set a title when the service name is missing", () => {
        const component = TestBed.runInInjectionContext(
            () => new DigitalServicesCompareVersionsComponent(),
        );

        component["updatePageTitle"]();

        expect(pageTitle.setTranslatedTitle).not.toHaveBeenCalled();
    });
});
