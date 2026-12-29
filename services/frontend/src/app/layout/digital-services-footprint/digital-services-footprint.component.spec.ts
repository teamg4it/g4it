import { ChangeDetectorRef } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import {
    ActivatedRoute,
    convertToParamMap,
    NavigationEnd,
    Router,
} from "@angular/router";
import { TranslateModule, TranslateService } from "@ngx-translate/core";
import { MessageService } from "primeng/api";
import { of, Subject } from "rxjs";
import { DigitalServiceBusinessService } from "src/app/core/service/business/digital-services.service";
import { UserService } from "src/app/core/service/business/user.service";
import { DigitalServicesDataService } from "src/app/core/service/data/digital-services-data.service";
import { InDatacentersService } from "src/app/core/service/data/in-out/in-datacenters.service";
import { InventoryDataService } from "src/app/core/service/data/inventory-data.service";
import { AIFormsStore } from "src/app/core/store/ai-forms.store";
import { DigitalServiceStoreService } from "src/app/core/store/digital-service.store";
import { GlobalStoreService } from "src/app/core/store/global.store";
import { PageTitleService } from "../common/page-title.service";
import { DigitalServicesFootprintComponent } from "./digital-services-footprint.component";

describe("DigitalServicesFootprintComponent", () => {
    let component: DigitalServicesFootprintComponent;
    let fixture: ComponentFixture<DigitalServicesFootprintComponent>;
    let routerEvents: Subject<any>;
    let pageTitle: jasmine.SpyObj<PageTitleService>;
    let mockRouter: { events: Subject<any> };

    const mockRoute = {
        snapshot: {
            paramMap: {
                get: (key: string) => "test-uid",
            },
            queryParamMap: {
                get: (key: string) => null,
            },
        },
        firstChild: { snapshot: { routeConfig: { path: "dashboard" } } },
        paramMap: of(
            convertToParamMap({
                digitalServiceVersionId: "ABC-123",
            }),
        ),
    };

    const mockDigitalService = {
        uid: "test-uid",
        isAi: false,
        lastCalculationDate: new Date(),
    };

    const mockDigitalServicesDataService = {
        get: () => of(mockDigitalService),
        getNetworkReferential: () => of([]),
        getDeviceReferential: () => of([]),
        getHostServerReferential: (_type: string) => of([] as { value: string }[]),
        update: () => of(mockDigitalService),
        digitalService$: of(mockDigitalService),
        getServiceRenewalDetails: () => of(null),
        getDuplicateDigitalServiceAndVersionName: () =>
            of({ dsNames: [], versionNames: [] }),
    };

    const mockDigitalServiceStoreService = {
        setDigitalService: jasmine.createSpy(),
        setEnableCalcul: jasmine.createSpy(),
        setEcoMindEnableCalcul: jasmine.createSpy(),
        initInPhysicalEquipments: jasmine.createSpy(),
        initInVirtualEquipments: jasmine.createSpy(),
        setInDatacenters: jasmine.createSpy(),
        setNetworkTypes: jasmine.createSpy(),
        setTerminalDeviceTypes: jasmine.createSpy(),
        setServerTypes: jasmine.createSpy(),
    };

    const mockDigitalServiceBusinessService = {
        initCountryMap: jasmine.createSpy(),
    };

    const mockGlobal = {
        setLoading: jasmine.createSpy(),
    };

    const mockInDatacentersService = {
        get: () => of([]),
        create: () => of({}),
    };

    const mockUserService = {
        currentOrganization$: of({
            name: "Test Org",
            id: "test-org-id",
            ecomindai: false,
        }),
        currentWorkspace$: of({ name: "Test Workspace" }),
        user$: of({ email: "test@example.com" }),
    };

    const mockInventoryDataService = {
        getServiceRenewalDetails: () => of(null),
    };

    const mockAIFormsStore = {
        setParameterChange: jasmine.createSpy(),
        setInfrastructureChange: jasmine.createSpy(),
        clearForms: jasmine.createSpy(),
    };

    const mockCdr = { detectChanges: jasmine.createSpy() };

    const MockScrollPanel = { refresh: jasmine.createSpy("refresh") };

    beforeEach(async () => {
        routerEvents = new Subject();
        pageTitle = jasmine.createSpyObj<PageTitleService>("PageTitleService", [
            "setTranslatedTitle",
        ]);
        mockRouter = { events: routerEvents };

        await TestBed.configureTestingModule({
            imports: [TranslateModule.forRoot(), DigitalServicesFootprintComponent],
            providers: [
                MessageService,
                { provide: Router, useValue: mockRouter },
                { provide: PageTitleService, useValue: pageTitle },
                { provide: ActivatedRoute, useValue: mockRoute },
                {
                    provide: DigitalServicesDataService,
                    useValue: mockDigitalServicesDataService,
                },
                {
                    provide: DigitalServiceStoreService,
                    useValue: mockDigitalServiceStoreService,
                },
                {
                    provide: DigitalServiceBusinessService,
                    useValue: mockDigitalServiceBusinessService,
                },
                { provide: ChangeDetectorRef, useValue: mockCdr },
                { provide: GlobalStoreService, useValue: mockGlobal },
                { provide: InDatacentersService, useValue: mockInDatacentersService },
                { provide: UserService, useValue: mockUserService },
                { provide: InventoryDataService, useValue: mockInventoryDataService },
                { provide: AIFormsStore, useValue: mockAIFormsStore },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(DigitalServicesFootprintComponent);
        component = fixture.componentInstance;
    });

    it("should create", () => {
        expect(component).toBeTruthy();
    });

    it("should set tabItems for EcoMind AI", () => {
        component.isEcoMindAi = true;
        component.digitalService = { lastCalculationDate: new Date() } as any;
        component.updateTabItems();
        expect(component.tabItems).toHaveSize(2);
    });

    it("should set tabItems for normal service", () => {
        component.isEcoMindAi = false;
        component.digitalService = { lastCalculationDate: new Date() } as any;
        component.updateTabItems();
        expect(component.tabItems).toHaveSize(2);
        expect(component.tabItems?.find((item) => item.id === "resources")).toBeDefined();
    });

    it("should call asyncInit() with the UID from route params", () => {
        const asyncInitSpy = spyOn(component as any, "asyncInit").and.returnValue(
            Promise.resolve(),
        );

        component.ngOnInit();

        expect(asyncInitSpy).toHaveBeenCalledWith("ABC-123");
    });

    it("should compose the page title from the service, version, and active view", () => {
        component.digitalService = {
            name: "Compute service",
            description: "Version 2",
        } as any;

        mockRoute.firstChild.snapshot.routeConfig.path = "dashboard";
        component["updatePageTitle"]();
        expect(pageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.version.global-overview",
            ["Compute service", "Version 2"],
        );

        pageTitle.setTranslatedTitle.calls.reset();
        mockRoute.firstChild.snapshot.routeConfig.path = "resources";
        component["updatePageTitle"]();
        expect(pageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.view-resources",
            ["Compute service", "Version 2"],
        );

        pageTitle.setTranslatedTitle.calls.reset();
        mockRoute.firstChild.snapshot.routeConfig.path = "ecomind-parameters";
        component["updatePageTitle"]();
        expect(pageTitle.setTranslatedTitle).toHaveBeenCalledWith(
            "digital-services.visualize-parameters",
            ["Compute service", "Version 2"],
        );
    });

    it("should update the title after navigation and language changes", () => {
        const updateTitleSpy = spyOn(component as any, "updatePageTitle");
        spyOn(component as any, "asyncInit").and.returnValue(Promise.resolve());

        component.ngOnInit();
        routerEvents.next(new NavigationEnd(1, "/resources", "/resources"));
        TestBed.inject(TranslateService).onLangChange.emit({ lang: "fr" } as any);

        expect(updateTitleSpy).toHaveBeenCalledTimes(2);
    });

    it("should not set a title when the service name is missing", () => {
        component.digitalService = {} as any;

        component["updatePageTitle"]();

        expect(pageTitle.setTranslatedTitle).not.toHaveBeenCalled();
    });

    it("should sort server host referentials and set server types without mutating the original arrays", async () => {
        const computeItems = [
            { value: "Custom Compute B" },
            { value: "Server Compute M" },
            { value: "Custom Compute A" },
        ];
        const storageItems = [
            { value: "Custom Storage B" },
            { value: "Server Storage M" },
        ];
        const aiItems = [{ value: "AI B" }, { value: "AI A" }];

        const originalComputeItems = [...computeItems];
        const originalStorageItems = [...storageItems];
        const originalAiItems = [...aiItems];

        spyOn(mockDigitalServicesDataService, "getHostServerReferential").and.callFake(
            (type: string) => {
                if (type === "Compute") return of(computeItems);
                if (type === "Storage") return of(storageItems);
                return of(aiItems);
            },
        );

        component.isEcoMindAi = false;
        await (component as any).asyncInit("test-uid");

        expect(mockDigitalServiceStoreService.setServerTypes).toHaveBeenCalledWith([
            { value: "Server Storage M" },
            { value: "Server Compute M" },
            { value: "Custom Compute A" },
            { value: "Custom Compute B" },
            { value: "Custom Storage B" },
            { value: "AI A" },
            { value: "AI B" },
        ]);

        // The source arrays returned by the data service must remain untouched.
        expect(computeItems).toEqual(originalComputeItems);
        expect(storageItems).toEqual(originalStorageItems);
        expect(aiItems).toEqual(originalAiItems);
    });
});
