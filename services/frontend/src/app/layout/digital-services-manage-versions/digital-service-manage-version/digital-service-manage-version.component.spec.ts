import { TestBed } from "@angular/core/testing";
import { ActivatedRoute } from "@angular/router";
import { TranslateService } from "@ngx-translate/core";
import { Subject, of } from "rxjs";
import { DigitalService } from "src/app/core/interfaces/digital-service.interfaces";
import { DigitalServicesDataService } from "src/app/core/service/data/digital-services-data.service";
import { PageTitleService } from "../../common/page-title.service";
import { DigitalServiceManageVersionComponent } from "./digital-service-manage-version.component";

describe("DigitalServiceManageVersionComponent title", () => {
    let onLangChange: Subject<unknown>;
    let pageTitle: jasmine.SpyObj<PageTitleService>;
    let dataService: jasmine.SpyObj<DigitalServicesDataService>;

    beforeEach(() => {
        onLangChange = new Subject();
        pageTitle = jasmine.createSpyObj<PageTitleService>("PageTitleService", [
            "setTranslatedTitle",
        ]);
        dataService = jasmine.createSpyObj<DigitalServicesDataService>(
            "DigitalServicesDataService",
            ["get"],
        );
        dataService.get.and.returnValue(
            of({ name: "Compute service" } as DigitalService),
        );

        TestBed.configureTestingModule({
            providers: [
                {
                    provide: ActivatedRoute,
                    useValue: {
                        snapshot: {
                            paramMap: { get: () => "version-uid" },
                        },
                    },
                },
                { provide: DigitalServicesDataService, useValue: dataService },
                { provide: PageTitleService, useValue: pageTitle },
                { provide: TranslateService, useValue: { onLangChange } },
            ],
        });
    });

    it("should title the fetched service and refresh it when the language changes", async () => {
        const component = TestBed.runInInjectionContext(
            () => new DigitalServiceManageVersionComponent(),
        );

        await component.getDigitalService();
        expect(dataService.get).toHaveBeenCalledWith("version-uid");
        expect(pageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.version.versions-management-title",
            ["Compute service"],
        );

        pageTitle.setTranslatedTitle.calls.reset();
        component.ngOnInit();
        onLangChange.next({});
        expect(pageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.version.versions-management-title",
            ["Compute service"],
        );
    });

    it("should not set a title when the service name is missing", () => {
        const component = TestBed.runInInjectionContext(
            () => new DigitalServiceManageVersionComponent(),
        );

        component["updatePageTitle"]();

        expect(pageTitle.setTranslatedTitle).not.toHaveBeenCalled();
    });
});
