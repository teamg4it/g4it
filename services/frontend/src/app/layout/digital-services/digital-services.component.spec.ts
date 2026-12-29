import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, NavigationEnd, NavigationStart, Router } from "@angular/router";
import { TranslateModule, TranslateService } from "@ngx-translate/core";
import { ConfirmationService, MessageService } from "primeng/api";
import { of, Subject } from "rxjs";
import { DigitalService } from "src/app/core/interfaces/digital-service.interfaces";
import { Role } from "src/app/core/interfaces/roles.interfaces";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
import { UserService } from "src/app/core/service/business/user.service";
import { DigitalServicesDataService } from "src/app/core/service/data/digital-services-data.service";
import { GlobalStoreService } from "src/app/core/store/global.store";
import { PageTitleService } from "../common/page-title.service";
import { DigitalServicesComponent } from "./digital-services.component";

describe("DigitalServicesComponent", () => {
    let component: DigitalServicesComponent;
    let fixture: ComponentFixture<DigitalServicesComponent>;
    let mockRouter: any;
    let mockRoute: any;
    let mockDigitalServicesData: any;
    let mockUserService: any;
    let mockGlobalStore: any;
    let mockPageTitle: jasmine.SpyObj<PageTitleService>;

    beforeEach(async () => {
        mockRouter = {
            navigate: jasmine.createSpy("navigate"),
            events: new Subject(),
        };
        mockRoute = {};
        mockDigitalServicesData = {
            list: jasmine
                .createSpy("list")
                .and.returnValue(of([{ uid: "1", name: "Service A" }])),
            create: jasmine.createSpy("create").and.returnValue(of({ uid: "2" })),
            delete: jasmine.createSpy("delete").and.returnValue(of(null)),
            get: jasmine
                .createSpy("get")
                .and.returnValue(of({ uid: "1", note: { content: "Note" } })),
            update: jasmine.createSpy("update").and.returnValue(of(null)),
        };
        mockUserService = {
            currentOrganization$: of({ name: "Org1" } as Organization),
            currentWorkspace$: of({ name: "Work1" } as Workspace),
            roles$: of([Role.DigitalServiceRead]),
        };
        mockGlobalStore = {
            setLoading: jasmine.createSpy("setLoading"),
        };
        mockPageTitle = jasmine.createSpyObj<PageTitleService>("PageTitleService", [
            "setTranslatedTitle",
        ]);

        await TestBed.configureTestingModule({
            imports: [TranslateModule.forRoot(), DigitalServicesComponent],
            providers: [
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: mockRoute },
                {
                    provide: DigitalServicesDataService,
                    useValue: mockDigitalServicesData,
                },
                { provide: UserService, useValue: mockUserService },
                { provide: GlobalStoreService, useValue: mockGlobalStore },
                { provide: PageTitleService, useValue: mockPageTitle },
                TranslateService,
                MessageService,
                ConfirmationService,
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(DigitalServicesComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it("should create the component", () => {
        expect(component).toBeTruthy();
    });

    it("should include the selected workspace in the standard and AI list titles", () => {
        component.selectedWorkspace = "Workspace A";

        component.isEcoMindAi.set(false);
        component["updatePageTitle"]();
        expect(mockPageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.page-title",
            [],
            ["Workspace A"],
        );

        component.isEcoMindAi.set(true);
        component["updatePageTitle"]();
        expect(mockPageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "welcome-page.eco-mind-ai.title",
            [],
            ["Workspace A"],
        );
    });

    it("should refresh the list title when the language changes", () => {
        mockPageTitle.setTranslatedTitle.calls.reset();

        TestBed.inject(TranslateService).onLangChange.emit({ lang: "fr" } as any);

        expect(mockPageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.page-title",
            [],
            ["Work1"],
        );
    });

    it("should initialize and retrieve digital services", () => {
        const fakeOrganization = { ecomindai: true };
        mockUserService.currentOrganization$ = of(fakeOrganization);
        spyOn(component, "retrieveDigitalServices").and.callThrough();
        component.ngOnInit();
        expect(component.retrieveDigitalServices).toHaveBeenCalled();
        expect(component.allDigitalServices).toHaveSize(0);
    });

    it("should update paginated items on page change", () => {
        component["allDigitalServices"] = Array.from(
            { length: 20 },
            (_, i) =>
                ({
                    uid: `${i}`,
                    name: `Service ${i}`,
                }) as DigitalService,
        );
        component.onPageChange({ first: 0, rows: 10, page: 1 } as any);
        expect(component.paginatedDigitalServices).toHaveSize(10);
        expect(component.paginatedDigitalServices[0].name).toBe("Service 10");
    });

    it("should navigate to digital service footprint", () => {
        const uid = "123";
        component.goToDigitalServiceFootprint(uid);
        expect(mockRouter.navigate).toHaveBeenCalledWith(
            [`../digital-service-version/${uid}/footprint/resources`],
            {
                relativeTo: mockRoute,
            },
        );
    });

    it("should create a new digital service and navigate to its footprint", async () => {
        mockDigitalServicesData.create.and.returnValue(of({ uid: 2 }));
        //for the else if
        component.isEcoMindAi.set(false);
        component.isAllowedDigitalService = true;
        await component.createNewDigitalServices({ dsName: "New DS", versionName: "v1" });
        expect(mockDigitalServicesData.create).toHaveBeenCalled();
    });

    it("should delete a digital service and refresh the list", () => {
        spyOn(component, "retrieveDigitalServices");
        component.itemDelete("1");
        expect(mockGlobalStore.setLoading).toHaveBeenCalledWith(true);
        expect(mockDigitalServicesData.delete).toHaveBeenCalledWith("1");
        expect(component.retrieveDigitalServices).toHaveBeenCalled();
    });

    it("should retrieve digital services on NavigationEnd event when isAllowedDigitalService is true", () => {
        spyOn(component, "retrieveDigitalServices");
        component.isAllowedDigitalService = true;

        const navigationEndEvent = new NavigationEnd(1, "/test", "/test");
        mockRouter.events.next(navigationEndEvent);

        expect(component.retrieveDigitalServices).toHaveBeenCalled();
    });

    it("should not retrieve digital services on NavigationEnd event when isAllowedDigitalService is false", () => {
        spyOn(component, "retrieveDigitalServices");
        component.isAllowedDigitalService = false;

        const navigationEndEvent = new NavigationEnd(1, "/test", "/test");
        mockRouter.events.next(navigationEndEvent);

        expect(component.retrieveDigitalServices).not.toHaveBeenCalled();
    });

    it("should not retrieve digital services on non-NavigationEnd events", () => {
        spyOn(component, "retrieveDigitalServices");
        component.isAllowedDigitalService = true;

        const navigationStartEvent = new NavigationStart(1, "/test");
        mockRouter.events.next(navigationStartEvent);

        expect(component.retrieveDigitalServices).not.toHaveBeenCalled();
    });
});
