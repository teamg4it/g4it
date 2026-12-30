import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, Router, convertToParamMap } from "@angular/router";
import { TranslateService } from "@ngx-translate/core";
import { of } from "rxjs";
import { Criterias } from "src/app/core/interfaces/footprint.interface";
import { OutNonItActivityRest } from "src/app/core/interfaces/output.interface";
import { DigitalServiceBusinessService } from "src/app/core/service/business/digital-services.service";
import { FilterService } from "src/app/core/service/business/filter.service";
import { FootprintService } from "src/app/core/service/business/footprint.service";
import { InventoryUtilService } from "src/app/core/service/business/inventory-util.service";
import { InventoryService } from "src/app/core/service/business/inventory.service";
import { UserService } from "src/app/core/service/business/user.service";
import { EvaluationDataService } from "src/app/core/service/data/evaluation-data.service";
import { FootprintDataService } from "src/app/core/service/data/footprint-data.service";
import { InAiServicesService } from "src/app/core/service/data/in-out/in-ai-services.service";
import { InVirtualEquipmentsService } from "src/app/core/service/data/in-out/in-virtual-equipments.service";
import { OutAiServicesService } from "src/app/core/service/data/in-out/out-ai-services.service";
import { OutNonItActivitiesService } from "src/app/core/service/data/in-out/out-non-it-activities.service";
import { OutVirtualEquipmentsService } from "src/app/core/service/data/in-out/out-virtual-equipments.service";
import { DigitalServiceStoreService } from "src/app/core/store/digital-service.store";
import { FootprintStoreService } from "src/app/core/store/footprint.store";
import { GlobalStoreService } from "src/app/core/store/global.store";
import { Constants } from "src/constants";
import { InventoriesFootprintComponent } from "./inventories-footprint.component";
import { PageTitleService } from "../common/page-title.service";

describe("InventoriesFootprintComponent - non-IT activities", () => {
    let fixture: ComponentFixture<InventoriesFootprintComponent>;
    let component: InventoriesFootprintComponent;
    let outNonItActivitiesService: jasmine.SpyObj<OutNonItActivitiesService>;
    let inventoryUtilService: jasmine.SpyObj<InventoryUtilService>;
    let footprintDataService: jasmine.SpyObj<FootprintDataService>;
    let pageTitle: jasmine.SpyObj<PageTitleService>;

    const activity = (overrides: Partial<OutNonItActivityRest> = {}) =>
        ({
            name: "Business trip",
            criterion: "CLIMATE_CHANGE",
            category: "Architecture",
            reference: "plane-ref",
            itemType: "Plane",
            itemCategory: "Non_IT",
            statusIndicator: "OK",
            quantity: 2,
            unitImpact: 12.5,
            peopleEqImpact: 0.3,
            unit: "kgCO2eq",
            commonFilters: ["Entity A"],
            ...overrides,
        }) as OutNonItActivityRest;

    beforeEach(async () => {
        outNonItActivitiesService = jasmine.createSpyObj("OutNonItActivitiesService", [
            "getByInventory",
        ]);
        outNonItActivitiesService.getByInventory.and.returnValue(of([activity()]));

        inventoryUtilService = jasmine.createSpyObj("InventoryUtilService", [
            "computeEquipmentStats",
            "computeCloudStats",
            "computeDataCenterStats",
            "removeWorkspaceNameFromCriteriaType",
            "removeWorkspaceNameFromType",
        ]);
        inventoryUtilService.computeEquipmentStats.and.resolveTo([]);
        inventoryUtilService.computeCloudStats.and.resolveTo([]);
        inventoryUtilService.computeDataCenterStats.and.resolveTo([]);
        inventoryUtilService.removeWorkspaceNameFromCriteriaType.and.callFake(
            (data: any) => data,
        );
        inventoryUtilService.removeWorkspaceNameFromType.and.callFake(
            (data: any) => data,
        );

        footprintDataService = jasmine.createSpyObj("FootprintDataService", [
            "getFootprint",
            "getDatacenters",
            "getPhysicalEquipments",
        ]);
        footprintDataService.getFootprint.and.returnValue(of({} as Criterias));
        footprintDataService.getDatacenters.and.returnValue(of([]));
        footprintDataService.getPhysicalEquipments.and.returnValue(
            of([[], [], []] as any),
        );
        pageTitle = jasmine.createSpyObj<PageTitleService>("PageTitleService", [
            "setInventoryTitle",
        ]);

        const emptyList = () => jasmine.createSpyObj("Service", ["getByInventory"]);
        const outVirtual = emptyList();
        outVirtual.getByInventory.and.returnValue(of([]));
        const outAi = emptyList();
        outAi.getByInventory.and.returnValue(of([]));
        const inVirtual = emptyList();
        inVirtual.getByInventory.and.returnValue(of([]));
        const inAi = emptyList();
        inAi.getByInventory.and.returnValue(of([]));

        await TestBed.configureTestingModule({
            imports: [InventoriesFootprintComponent],
            providers: [
                {
                    provide: OutNonItActivitiesService,
                    useValue: outNonItActivitiesService,
                },
                { provide: OutVirtualEquipmentsService, useValue: outVirtual },
                { provide: OutAiServicesService, useValue: outAi },
                { provide: InVirtualEquipmentsService, useValue: inVirtual },
                { provide: InAiServicesService, useValue: inAi },
                { provide: FootprintDataService, useValue: footprintDataService },
                { provide: InventoryUtilService, useValue: inventoryUtilService },
                {
                    provide: GlobalStoreService,
                    useValue: {
                        criteriaList: () => ({ "climate-change": {} }),
                        setLoading: jasmine.createSpy("setLoading"),
                    },
                },
                {
                    provide: DigitalServiceStoreService,
                    useValue: { countryMap: () => ({}) },
                },
                { provide: UserService, useValue: {} },
                { provide: InventoryService, useValue: {} },
                { provide: Router, useValue: {} },
                {
                    provide: ActivatedRoute,
                    useValue: {
                        snapshot: { paramMap: convertToParamMap({ inventoryId: "5" }) },
                        paramMap: of(convertToParamMap({ criteria: "climate-change" })),
                    },
                },
                { provide: FilterService, useValue: {} },
                { provide: EvaluationDataService, useValue: {} },
                { provide: FootprintService, useValue: {} },
                { provide: DigitalServiceBusinessService, useValue: {} },
                { provide: PageTitleService, useValue: pageTitle },
                {
                    provide: TranslateService,
                    useValue: {
                        currentLang: "en",
                        translations: { en: { criteria: {} } },
                        instant: (key: string) => key,
                        onLangChange: of({}),
                    },
                },
            ],
        })
            .overrideComponent(InventoriesFootprintComponent, {
                set: { imports: [], template: "" },
            })
            .compileComponents();

        fixture = TestBed.createComponent(InventoriesFootprintComponent);
        component = fixture.componentInstance;
    });

    it("sets a version or simulation equipment page title", () => {
        component.inventory.set({
            name: "06-2023",
            type: Constants.INVENTORY_TYPE.INFORMATION_SYSTEM,
        } as any);
        component["updatePageTitle"]();
        expect(pageTitle.setInventoryTitle).toHaveBeenCalledWith(
            "06-2023",
            Constants.INVENTORY_TYPE.INFORMATION_SYSTEM,
            "equipment",
            "June 2023",
        );

        pageTitle.setInventoryTitle.calls.reset();
        component.inventory.set({
            name: "Scenario Alpha",
            type: Constants.INVENTORY_TYPE.SIMULATION,
        } as any);
        component["updatePageTitle"]();
        expect(pageTitle.setInventoryTitle).toHaveBeenCalledWith(
            "Scenario Alpha",
            Constants.INVENTORY_TYPE.SIMULATION,
            "equipment",
            "Scenario Alpha",
        );
    });

    it("suppresses the equipment page title without inventory name", () => {
        component.inventory.set({
            name: "",
            type: Constants.INVENTORY_TYPE.SIMULATION,
        } as any);

        component["updatePageTitle"]();

        expect(pageTitle.setInventoryTitle).not.toHaveBeenCalled();
    });

    describe("transformOutNonItActivities", () => {
        it("should map the API fields and expose the reference", () => {
            const [impact] = component.transformOutNonItActivities([activity()]);

            expect(impact).toEqual(
                jasmine.objectContaining({
                    criteria: "climate-change",
                    acvStep: "",
                    country: "",
                    entity: "Entity A",
                    equipment: "Business trip",
                    reference: "plane-ref",
                    status: "inventories-footprint.not-specified-status",
                    impact: 12.5,
                    sip: 0.3,
                    statusIndicator: "OK",
                    countValue: 2,
                    quantity: 2,
                    unit: "kgCO2eq",
                }),
            );
        });

        it("should map the backend lifecycle step to the translated acvStep", () => {
            const [impact] = component.transformOutNonItActivities([
                activity({ lifecycleStep: "MANUFACTURING" }),
            ]);

            expect(impact.acvStep).toBe("FABRICATION");
        });

        it("should not use the descriptive category column as item category", () => {
            const [impact] = component.transformOutNonItActivities([
                activity({ category: "Architecture", itemCategory: undefined }),
            ]);

            expect(impact.itemCategory).toBe("");
        });

        it("should fall back to a null entity when there are no common filters", () => {
            const [withoutFilters, withEmptyFilters] =
                component.transformOutNonItActivities([
                    activity({ commonFilters: undefined }),
                    activity({ commonFilters: [] }),
                ]);

            expect(withoutFilters.entity).toBeNull();
            expect(withEmptyFilters.entity).toBeNull();
        });

        it("should return an empty list when there is no activity", () => {
            expect(component.transformOutNonItActivities([])).toEqual([]);
        });
    });

    describe("processFootprintData", () => {
        it("should add the non-IT activities to an existing criterion", () => {
            const footprint = {
                "climate-change": { label: "climate_change", unit: "kg", impacts: [] },
            } as unknown as Criterias;

            component.processFootprintData(footprint, [], [], [], [activity()]);

            expect(footprint["climate-change"].impacts).toHaveSize(1);
            expect(footprint["climate-change"].impacts[0].reference).toBe("plane-ref");
        });

        it("should create the criterion when it is only present in non-IT activities", () => {
            const footprint = {} as Criterias;

            component.processFootprintData(
                footprint,
                [],
                [],
                [],
                [activity({ criterion: "OZONE_DEPLETION", unit: "kgCFC" })],
            );

            expect(footprint["ozone-depletion"]).toEqual({
                label: "ozone_depletion",
                unit: "kgCFC",
                impacts: [jasmine.objectContaining({ equipment: "Business trip" })],
            });
        });

        it("should leave the footprint untouched when there is no non-IT activity", () => {
            const footprint = {} as Criterias;

            component.processFootprintData(footprint, [], [], [], []);

            expect(footprint).toEqual({});
        });
    });

    describe("getDataApis", () => {
        it("should load the non-IT activities and merge them into the footprint", () => {
            component.inventoryId = 5;
            spyOn(component, "initializeFootprintData");
            spyOn(component, "initializeCriteriaMenu");
            const processSpy = spyOn(component, "processFootprintData").and.callThrough();

            component.getDataApis("workspace", "climate-change");

            expect(outNonItActivitiesService.getByInventory).toHaveBeenCalledWith(5);
            expect(processSpy.calls.mostRecent().args[4]).toEqual([activity()]);
            const footprint = (
                component.initializeFootprintData as jasmine.Spy
            ).calls.mostRecent().args[0] as Criterias;
            expect(footprint["climate-change"].impacts).toHaveSize(1);
            expect(component.selectedCriteria).toBe("climate-change");
            expect(TestBed.inject(FootprintStoreService).criteria()).toBe(
                "climate-change",
            );
        });
    });
});
