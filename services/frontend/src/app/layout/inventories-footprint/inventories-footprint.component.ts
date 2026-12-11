/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
import { NgClass } from "@angular/common";
import {
    Component,
    DestroyRef,
    OnDestroy,
    OnInit,
    Signal,
    WritableSignal,
    computed,
    effect,
    inject,
    signal,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { MenuItem } from "primeng/api";
import { Button } from "primeng/button";
import { DrawerModule } from "primeng/drawer";
import { ScrollPanelModule } from "primeng/scrollpanel";
import { finalize, firstValueFrom, forkJoin, map } from "rxjs";
import {
    OrganizationCriteriaRest,
    WorkspaceCriteriaRest,
} from "src/app/core/interfaces/administration.interfaces";
import { Filter } from "src/app/core/interfaces/filter.interface";
import {
    ChartData,
    ComputedSelection,
    Criteria,
    Criterias,
    Datacenter,
    Impact,
    PhysicalEquipmentAvgAge,
    PhysicalEquipmentLowImpact,
    PhysicalEquipmentsElecConsumption,
    Stat,
} from "src/app/core/interfaces/footprint.interface";
import {
    KEY_INDICATOR_IDS,
    KeyIndicatorId,
    KeyIndicatorOption,
} from "src/app/core/interfaces/indicator.interface";
import {
    InAiServiceViewRest,
    InVirtualEquipmentRest,
} from "src/app/core/interfaces/input.interface";
import {
    Inventory,
    InventoryCriteriaRest,
} from "src/app/core/interfaces/inventory.interfaces";
import {
    OutAiServiceRest,
    OutNonItActivityRest,
    OutVirtualEquipmentRest,
} from "src/app/core/interfaces/output.interface";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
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
import { transformCriterion } from "src/app/core/service/mapper/array";
import { resetColorMap } from "src/app/core/service/mapper/graphs-mapper";
import { DigitalServiceStoreService } from "src/app/core/store/digital-service.store";
import { FootprintStoreService } from "src/app/core/store/footprint.store";
import { GlobalStoreService } from "src/app/core/store/global.store";
import * as LifeCycleUtils from "src/app/core/utils/lifecycle";
import { Constants } from "src/constants";
import {
    ConfigureViewFiltersComponent,
    ConfigureViewFiltersResult,
} from "../common/configure-view-filters/configure-view-filters.component";
import { CriteriaPopupComponent } from "../common/criteria-popup/criteria-popup.component";
import { ImpactSidebarComponent } from "../common/impact-sidebar/impact-sidebar.component";
import { IndicatorSectionComponent } from "../common/indicator-section/indicator-section.component";
import { InventoriesCritereFootprintComponent } from "./critere/inventories-critere-footprint.component";
import { DatavizFilterComponent } from "./dataviz-filter/dataviz-filter.component";
import { InventoriesHeaderFootprintComponent } from "./header/inventories-header-footprint.component";
import { InventoriesMultiCriteriaFootprintComponent } from "./multicriteria/inventories-multicriteria-footprint.component";

const KEY_INDICATOR_TITLE_KEYS: Record<KeyIndicatorId, string> = {
    equipments: "inventories-footprint.global.equipments",
    avgLifespan: "inventories-footprint.global.ave-age",
    totalPowerConsumption: "inventories-footprint.global.elec-consumption",
    lowImpact: "inventories-footprint.global.low-impact",
    avgPue: "inventories-footprint.global.ave-pue",
    cloudInstances: "inventories-footprint.global.cloud-instances",
    aiUsage: "inventories-footprint.global.ai-usage",
};

@Component({
    selector: "app-inventories-footprint",
    templateUrl: "./inventories-footprint.component.html",
    standalone: true,
    imports: [
        InventoriesHeaderFootprintComponent,
        ScrollPanelModule,
        IndicatorSectionComponent,
        Button,
        DatavizFilterComponent,
        NgClass,
        ImpactSidebarComponent,
        InventoriesMultiCriteriaFootprintComponent,
        InventoriesCritereFootprintComponent,
        CriteriaPopupComponent,
        DrawerModule,
        ConfigureViewFiltersComponent,
        TranslatePipe,
    ],
})
export class InventoriesFootprintComponent implements OnInit, OnDestroy {
    protected footprintStore = inject(FootprintStoreService);
    private readonly globalStore = inject(GlobalStoreService);
    private readonly outVirtualEquipmentService = inject(OutVirtualEquipmentsService);
    private readonly outAiServiceService = inject(OutAiServicesService);
    private readonly outNonItActivitiesService = inject(OutNonItActivitiesService);
    private readonly inVirtualEquipmentsService = inject(InVirtualEquipmentsService);
    private readonly inAiServicesService = inject(InAiServicesService);
    private readonly digitalServiceStore = inject(DigitalServiceStoreService);
    protected readonly userService = inject(UserService);
    private readonly inventoryUtilService = inject(InventoryUtilService);
    private readonly inventoryService = inject(InventoryService);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly filterService = inject(FilterService);
    private readonly evaluationService = inject(EvaluationDataService);
    private readonly destroyRef = inject(DestroyRef);
    filterSidebarVisible = false;
    sourceList = signal<string[]>([]);
    selectedUnit: string = "Raw";

    selectedView: string = "";

    echartsData: any = [];

    chartData: ChartData<ComputedSelection> = {};

    selectedLang: string = this.translate.currentLang;

    criterias = [
        Constants.MUTLI_CRITERIA,
        ...Object.keys(this.globalStore.criteriaList()),
    ];

    criteres: MenuItem[] = [
        {
            label: this.translate.instant("criteria-title.multi-criteria.title"),
            routerLink: `../${Constants.MUTLI_CRITERIA}`,
            id: "multi-criteria",
        },
    ];

    equipmentStats = signal<Stat[]>([]);
    cloudStats = signal<Stat[]>([]);
    aiStats = signal<Stat[]>([]);
    datacenterStats = signal<Stat[]>([]);

    // Indicators chosen in "Configure the view", kept in memory only: null (the dynamic
    // defaults) applies again whenever the inventory is reopened.
    private readonly customKeyIndicators = signal<KeyIndicatorId[] | null>(null);

    displayedKeyIndicatorIds: Signal<KeyIndicatorId[]> = computed(() => {
        const selected =
            this.customKeyIndicators() ??
            this.inventoryUtilService.getDefaultKeyIndicators(
                this.allUnmodifiedFootprint(),
            );
        return KEY_INDICATOR_IDS.filter((id) => selected.includes(id));
    });

    keyIndicatorOptions: Signal<KeyIndicatorOption[]> = computed(() =>
        KEY_INDICATOR_IDS.map((id) => {
            const title = this.translate.instant(KEY_INDICATOR_TITLE_KEYS[id]);
            return { id, title: title.charAt(0).toUpperCase() + title.slice(1) };
        }),
    );

    keyIndicatorStats: Signal<Stat[]> = computed(() => {
        const [equipments, avgLifespan, lowImpact, totalPowerConsumption] =
            this.equipmentStats();
        const statById: Record<KeyIndicatorId, Stat | undefined> = {
            equipments,
            avgLifespan,
            lowImpact,
            totalPowerConsumption,
            avgPue: this.datacenterStats()[1],
            cloudInstances: this.cloudStats()[0],
            aiUsage: this.aiStats()[0],
        };
        return this.displayedKeyIndicatorIds()
            .map((id) => statById[id])
            .filter((stat): stat is Stat => !!stat);
    });

    allUnmodifiedFootprint: WritableSignal<Criterias> = signal({});
    allUnmodifiedFilters: Filter<string> = {};
    allUnmodifiedDatacenters: WritableSignal<Datacenter[]> = signal([] as Datacenter[]);
    allUnmodifiedEquipments: WritableSignal<
        [
            PhysicalEquipmentAvgAge[],
            PhysicalEquipmentLowImpact[],
            PhysicalEquipmentsElecConsumption[],
        ]
    > = signal([[], [], []]);
    allUnmodifiedCriteriaFootprint: Criteria = {} as Criteria;

    order = LifeCycleUtils.getLifeCycleList();
    lifeCycleMap = LifeCycleUtils.getLifeCycleMap();

    filterFields = Constants.EQUIPMENT_FILTERS;
    multiCriteria = Constants.MUTLI_CRITERIA;
    inventoryId = +this.activatedRoute.snapshot.paramMap.get("inventoryId")! || 0;
    dimensions = Constants.EQUIPMENT_DIMENSIONS;
    transformedInVirtualEquipments: WritableSignal<InVirtualEquipmentRest[]> = signal([]);
    transformedInAiServices: WritableSignal<Impact[]> = signal([]);
    inventory: WritableSignal<Inventory> = signal({} as Inventory);
    selectedCriteria: string = "";
    currentLang: string = this.translate.currentLang;
    criteriakeys = Object.keys(this.translate.translations[this.currentLang]["criteria"]);
    displayPopup = false;
    selectedCriterias: string[] = [];
    isCollapsed = false;
    organization: OrganizationCriteriaRest = { criteria: [] };
    workspace: WorkspaceCriteriaRest = {
        organizationId: 0,
        name: "",
        status: "",
        dataRetentionDays: 0,
        criteriaIs: [],
        criteriaDs: [],
    };

    impacts: Signal<any> = computed(() => {
        const allImpacts = Object.entries(this.allUnmodifiedFootprint()).flatMap(
            ([criteriaName, criteriaData]) => ({
                criteria: criteriaName,
                unit: criteriaData.unit,
                criteriaTitle: this.translate.instant(`criteria.${criteriaName}.title`),
                impacts: criteriaData.impacts.filter((impact) => {
                    return this.filterService.equipmentAllFilterMatch(
                        this.footprintStore.filters(),
                        impact as any,
                    );
                }),
            }),
        );
        return this.footprintService
            .filterCriteriaImpact(allImpacts as any)
            .sort(
                (a, b) =>
                    this.criteriakeys.indexOf(a.name) - this.criteriakeys.indexOf(b.name),
            );
    });
    constructor(
        private readonly activatedRoute: ActivatedRoute,
        private readonly footprintDataService: FootprintDataService,
        private readonly footprintService: FootprintService,
        private readonly translate: TranslateService,
        private readonly digitalBusinessService: DigitalServiceBusinessService,
    ) {
        effect(() => {
            void (async () => {
                const res = await this.inventoryUtilService.computeEquipmentStats(
                    this.allUnmodifiedEquipments(),
                    this.footprintStore.filters(),
                    this.filterFields,
                    this.allUnmodifiedFootprint(),
                );
                this.equipmentStats.set(res);
            })();

            void (async () => {
                const res = await this.inventoryUtilService.computeCloudStats(
                    this.transformedInVirtualEquipments(),
                    this.footprintStore.filters(),
                    this.filterFields,
                );
                this.cloudStats.set(res);
            })();

            this.aiStats.set(
                this.inventoryUtilService.computeAiStats(
                    this.transformedInAiServices(),
                    this.footprintStore.filters(),
                    this.filterFields,
                ),
            );

            void (async () => {
                const res = await this.inventoryUtilService.computeDataCenterStats(
                    this.footprintStore.filters(),
                    this.filterFields,
                    this.allUnmodifiedDatacenters(),
                );
                this.datacenterStats.set(res);
            })();
        });
    }

    inventoryInterval: any;
    waitingLoop = 10000;
    toReloadInventory = false;

    ngOnInit() {
        void this.checkStatusAndLoopApis();
        resetColorMap();
    }

    async checkStatusAndLoopApis() {
        await this.getInventoryStatus();
        this.loopLoadInventory();
    }

    ngOnDestroy() {
        if (this.inventoryInterval) {
            clearInterval(this.inventoryInterval);
        }
    }

    async getInventoryStatus() {
        this.globalStore.setLoading(true);
        await this.initInventory();
        let doAddTaskLoading = false;
        let doAddTaskEvaluating = false;

        if (this.inventory().lastTaskLoading) {
            doAddTaskLoading =
                !Constants.EVALUATION_BATCH_COMPLETED_FAILED_STATUSES.includes(
                    this.inventory()?.lastTaskLoading?.status!,
                );
        }

        if (this.inventory().lastTaskEvaluating) {
            doAddTaskEvaluating =
                !Constants.EVALUATION_BATCH_COMPLETED_FAILED_STATUSES.includes(
                    this.inventory()?.lastTaskEvaluating?.status!,
                );
        }
        this.toReloadInventory = doAddTaskLoading || doAddTaskEvaluating;
        if (this.toReloadInventory) {
            await this.initInventory();
        } else if (!doAddTaskLoading && !doAddTaskEvaluating) {
            void this.initializeOnInit();
        }
    }

    loopLoadInventory() {
        this.globalStore.setLoading(true);

        this.inventoryInterval = setInterval(async () => {
            if (this.toReloadInventory) {
                await this.getInventoryStatus();
            } else {
                clearInterval(this.inventoryInterval);
            }
        }, this.waitingLoop);
    }

    async initializeOnInit() {
        await this.initInventory();
        const criteria = this.activatedRoute.snapshot.paramMap.get("criteria");
        this.selectedCriteria = criteria!;
        this.getOrganizationAndWorkspace();
        const currentWorkspaceName = (
            await firstValueFrom(this.userService.currentWorkspace$)
        ).name;
        this.globalStore.setLoading(true);
        void this.digitalBusinessService.initCountryMap();
        this.getDataApis(currentWorkspaceName, criteria);
        this.getSources();
    }

    async initInventory() {
        this.inventoryId =
            +this.activatedRoute.snapshot.paramMap.get("inventoryId")! || 0;
        let result = await this.inventoryService.getInventories(this.inventoryId);
        if (result.length > 0) this.inventory.set(result[0]);
    }
    getOrganizationAndWorkspace() {
        this.userService.currentOrganization$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((organization: Organization) => {
                this.organization.criteria = organization.criteria!;
            });
        this.userService.currentWorkspace$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((workspace: Workspace) => {
                this.workspace.organizationId = workspace.organizationId!;
                this.workspace.name = workspace.name;
                this.workspace.status = workspace.status;
                this.workspace.dataRetentionDays = workspace.dataRetentionDays!;
                this.workspace.criteriaIs = workspace.criteriaIs!;
                this.workspace.criteriaDs = workspace.criteriaDs!;
            });
    }

    getDataApis(currentWorkspaceName: string, criteria: string | null) {
        forkJoin([
            this.footprintDataService
                .getFootprint(this.inventoryId)
                .pipe(
                    map((data) =>
                        this.inventoryUtilService.removeWorkspaceNameFromCriteriaType(
                            data,
                            currentWorkspaceName,
                        ),
                    ),
                ),
            this.footprintDataService.getDatacenters(this.inventoryId),
            this.footprintDataService
                .getPhysicalEquipments(this.inventoryId)
                .pipe(
                    map((data) =>
                        this.inventoryUtilService.removeWorkspaceNameFromType(
                            data,
                            currentWorkspaceName,
                        ),
                    ),
                ),
            this.outVirtualEquipmentService.getByInventory(this.inventoryId),
            this.outAiServiceService.getByInventory(this.inventoryId),
            this.inVirtualEquipmentsService.getByInventory(this.inventoryId),
            this.inAiServicesService.getByInventory(this.inventoryId),
            this.outNonItActivitiesService.getByInventory(this.inventoryId),
        ]).subscribe((results) => {
            const [
                footprint,
                datacenters,
                physicalEquipments,
                outVirtualEquipments,
                outAiServices,
                inVirtualEquipments,
                inAiServices,
                outNonItActivities,
            ] = results;

            this.transformedInAiServices.set(this.transformInAiServices(inAiServices));
            this.processFootprintData(
                footprint,
                inVirtualEquipments,
                outVirtualEquipments,
                outAiServices,
                outNonItActivities,
            );

            this.initializeCriteriaMenu(footprint, criteria!);

            this.initializeFootprintData(footprint, datacenters, physicalEquipments);

            // React on criteria url param change
            this.activatedRoute.paramMap.subscribe((params) => {
                const criteria = params.get("criteria")!;
                this.footprintStore.setCriteria(criteria);
                this.selectedCriteria = criteria;
                if (criteria !== Constants.MUTLI_CRITERIA) {
                    this.allUnmodifiedCriteriaFootprint =
                        this.allUnmodifiedFootprint()[criteria];
                }
            });
        });
    }
    processFootprintData(
        footprint: Criterias,
        inVirtualEquipments: InVirtualEquipmentRest[],
        outVirtualEquipments: OutVirtualEquipmentRest[],
        outAiServices: OutAiServiceRest[],
        outNonItActivities: OutNonItActivityRest[],
    ) {
        this.transformedInVirtualEquipments.set(
            this.transformInVirtualEquipment(inVirtualEquipments),
        );
        const transformedOutVirtualEquipments =
            this.transformOutVirtualEquipment(outVirtualEquipments);
        const transformedOutAiServices = this.transformOutAiServices(outAiServices);
        const transformedOutNonItActivities =
            this.transformOutNonItActivities(outNonItActivities);
        this.tranformAcvStepFootprint(footprint);

        for (const equipment of [
            ...transformedOutVirtualEquipments,
            ...transformedOutAiServices,
            ...transformedOutNonItActivities,
        ]) {
            const matchedFootprint = footprint[equipment.criteria];

            if (matchedFootprint) {
                matchedFootprint.impacts.push(equipment);
            } else {
                footprint[equipment.criteria] = {
                    label: equipment?.criteria?.toLocaleLowerCase().replaceAll("-", "_"),
                    unit: equipment.unit!,
                    impacts: [equipment],
                };
            }
        }
    }
    initializeFootprintData(
        footprint: Criterias,
        datacenters: Datacenter[],
        physicalEquipments: [
            PhysicalEquipmentAvgAge[],
            PhysicalEquipmentLowImpact[],
            PhysicalEquipmentsElecConsumption[],
        ],
    ) {
        this.allUnmodifiedFootprint.set(structuredClone(footprint));
        this.allUnmodifiedDatacenters.set(datacenters);
        this.allUnmodifiedEquipments.set(physicalEquipments);
        this.allUnmodifiedFilters = {};

        const uniqueFilterSet = this.footprintService.getUniqueValues(
            this.allUnmodifiedFootprint(),
            Constants.EQUIPMENT_FILTERS,
            true,
        );
        for (const field of Constants.EQUIPMENT_FILTERS) {
            this.allUnmodifiedFilters[field] = [
                Constants.ALL,
                ...uniqueFilterSet[field]
                    .map((item: any) => {
                        const value = typeof item === "string" ? item?.trim() : item;
                        return value?.length ? value : Constants.EMPTY;
                    })
                    .sort((a, b) => String(a).localeCompare(String(b))),
            ];
        }
        // Compute stats after data is loaded
        void this.computeStats();
        this.globalStore.setLoading(false);
    }

    async computeStats() {
        const eqStats = await this.inventoryUtilService.computeEquipmentStats(
            this.allUnmodifiedEquipments(),
            this.footprintStore.filters(),
            this.filterFields,
            this.allUnmodifiedFootprint(),
        );
        this.equipmentStats.set(eqStats);

        const clStats = await this.inventoryUtilService.computeCloudStats(
            this.transformedInVirtualEquipments(),
            this.footprintStore.filters(),
            this.filterFields,
        );
        this.cloudStats.set(clStats);

        const aiStats = this.inventoryUtilService.computeAiStats(
            this.transformedInAiServices(),
            this.footprintStore.filters(),
            this.filterFields,
        );
        this.aiStats.set(aiStats);
    }

    initializeCriteriaMenu(footprint: Criterias, criteria: string) {
        const footprintCriteriaKeys = Object.keys(footprint);
        const sortedCriteriaKeys = Object.keys(this.globalStore.criteriaList()).filter(
            (key) => footprintCriteriaKeys.includes(key),
        );
        this.criteres = sortedCriteriaKeys.map((key: string) => {
            return {
                label: this.translate.instant(`criteria.${key}.title`),
                routerLink: `../${key}`,
                id: `${key}`,
            };
        });
        if (this.criteres.length > 1) {
            this.criteres.unshift({
                label: this.translate.instant("criteria-title.multi-criteria.title"),
                routerLink: `../${Constants.MUTLI_CRITERIA}`,
            });
        }
        this.footprintStore.setCriteria(criteria || Constants.MUTLI_CRITERIA);
    }

    // staus updated from Constants.CLOUD_SERVICES to "inventories-footprint.not-specified-status"
    transformOutVirtualEquipment(
        outVirtualEquipments: OutVirtualEquipmentRest[],
    ): Impact[] {
        return outVirtualEquipments
            .filter((item) => item.infrastructureType === "CLOUD_SERVICES")
            .map(
                (item) =>
                    ({
                        criteria: transformCriterion(item.criterion),
                        acvStep: LifeCycleUtils.getLifeCycleMapReverse().get(
                            item.lifecycleStep,
                        ),
                        country: this.digitalServiceStore.countryMap()[item.location],
                        equipment: `Cloud ${item.provider.toUpperCase()}`,
                        itemCategory: "EXTERNAL",
                        sunburstServiceType: "cloud",
                        sunburstProvider: item.provider,
                        status: this.translate.instant(
                            "inventories-footprint.not-specified-status",
                        ),
                        entity: item.commonFilters?.[0] ?? null,
                        impact: item.unitImpact,
                        sip: item.peopleEqImpact,
                        statusIndicator: item.statusIndicator,
                        countValue: item.countValue,
                        quantity: item.quantity,
                        unit: item.unit,
                    }) as Impact,
            );
    }
    transformOutAiServices(outAiServices: OutAiServiceRest[]): Impact[] {
        return outAiServices.map(
            (item) =>
                ({
                    criteria: transformCriterion(item.criterion),
                    acvStep: LifeCycleUtils.getLifeCycleMapReverse().get(
                        item.lifecycleStep,
                    ),
                    country: this.digitalServiceStore.countryMap()[item.location],
                    entity: item.commonFilters?.[0] ?? null,
                    equipment: this.translate.instant(
                        "inventories-footprint.ai-services-category",
                        {
                            provider: (item.provider ?? "").toUpperCase(),
                        },
                    ),
                    sunburstServiceType: "ai",
                    sunburstProvider: item.provider,
                    status: this.translate.instant(
                        "inventories-footprint.not-specified-status",
                    ),
                    impact: item.unitImpact,
                    sip: item.peopleEqImpact,
                    statusIndicator: item.statusIndicator,
                    countValue: item.countValue,
                    quantity: item.quantity,
                    unit: item.unit,
                }) as Impact,
        );
    }
    transformInAiServices(inAiServices: InAiServiceViewRest[]): Impact[] {
        return inAiServices.map(
            (item) =>
                ({
                    country: this.digitalServiceStore.countryMap()[item.location ?? ""],
                    entity: item.commonFilters?.[0] ?? null,
                    equipment: this.translate.instant(
                        "inventories-footprint.ai-services-category",
                        {
                            provider: (item.provider ?? "").toUpperCase(),
                        },
                    ),
                    status: this.translate.instant(
                        "inventories-footprint.not-specified-status",
                    ),
                    // The output tokens are carried by the quantity field
                    quantity: item.outputTokens ?? 0,
                }) as Impact,
        );
    }

    // Non-IT activities have no lifecycle step/location (impacts are summed across all
    // lifecycle steps backend-side), so acvStep/country are left empty. itemCategory is
    // resolved backend-side from the item_type reference (e.g. "Non_IT")
    // to bucket them in the sunburst chart; the impact "category" column is a descriptive
    // label (e.g. "Architecture") and must not be used for that. The second sunburst ring
    // shows the activity "reference", exposed as its own field.
    transformOutNonItActivities(outNonItActivities: OutNonItActivityRest[]): Impact[] {
        return outNonItActivities.map(
            (item) =>
                ({
                    criteria: transformCriterion(item.criterion),
                    acvStep: "",
                    country: "",
                    entity: item.commonFilters?.[0] ?? null,
                    equipment: item.name,
                    itemType: item.itemType,
                    reference: item.reference,
                    itemCategory: item.itemCategory ?? "",
                    status: this.translate.instant(
                        "inventories-footprint.not-specified-status",
                    ),
                    impact: item.unitImpact,
                    sip: item.peopleEqImpact,
                    statusIndicator: item.statusIndicator,
                    countValue: item.quantity,
                    quantity: item.quantity,
                    unit: item.unit,
                }) as Impact,
        );
    }
    transformInVirtualEquipment(
        inVirtualEquipments: InVirtualEquipmentRest[],
    ): InVirtualEquipmentRest[] {
        return inVirtualEquipments
            .filter((item) => item.infrastructureType === "CLOUD_SERVICES")
            .map((item) => ({
                ...item,
                country: this.digitalServiceStore.countryMap()[item.location],
                equipment: `Cloud ${item?.provider?.toUpperCase()}`,
                status: Constants.CLOUD_SERVICES,
                entity: item.commonFilters?.[0] ?? null,
                quantity: item.quantity,
            }));
    }

    tranformAcvStepFootprint(footprint: Criterias): void {
        for (const key in footprint) {
            if (
                footprint[key].impacts?.length &&
                LifeCycleUtils.getLifeCycleList().includes(
                    footprint[key]?.impacts[0]?.acvStep,
                )
            ) {
                footprint[key].impacts = footprint[key].impacts.map((i) => {
                    return {
                        ...i,
                        acvStep:
                            LifeCycleUtils.getLifeCycleMapReverse().get(i.acvStep) ??
                            i.acvStep,
                    };
                });
            }
        }
    }

    displayPopupFct() {
        const defaultCriteria = Object.keys(this.globalStore.criteriaList()).slice(0, 5);
        const criteriasCalculated = Object.keys(this.allUnmodifiedFootprint());
        const inventoryCriteria = this.inventory()?.criteria;

        if (inventoryCriteria?.length) {
            this.selectedCriterias = inventoryCriteria;
        } else {
            this.selectedCriterias =
                criteriasCalculated ??
                this.workspace?.criteriaIs ??
                this.organization?.criteria ??
                defaultCriteria;
        }
        this.displayPopup = true;
    }

    saveInventory(inventoryCriteria: InventoryCriteriaRest) {
        this.displayPopup = false;
        this.globalStore.setLoading(true);

        this.inventoryService
            .updateInventoryCriteria(inventoryCriteria)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((res: Inventory) => {
                this.inventory().criteria = res.criteria;

                this.evaluationService
                    .launchEvaluating(this.inventory().id)
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe(async () => {
                        await this.checkStatusAndLoopApis();
                        if (this.inventory().criteria?.length === 1) {
                            void this.router.navigate(
                                ["../", this.inventory().criteria![0]],
                                {
                                    relativeTo: this.route,
                                },
                            );
                        }
                    });
            });
    }

    handleFilters(event: ConfigureViewFiltersResult) {
        this.selectedUnit = event.unitType;
        if (event.keyIndicators) {
            this.customKeyIndicators.set(event.keyIndicators);
        }
        if (event.enableConsistency !== this.inventory().enableDataInconsistency) {
            // update
            this.globalStore.setLoading(true);
            const inv: InventoryCriteriaRest = {
                id: this.inventory().id,
                enableDataInconsistency: event.enableConsistency,
                name: this.inventory().name,
                criteria: this.inventory().criteria!,
                note: this.inventory().note!,
            };
            this.inventoryService
                .updateInventoryCriteria(inv)
                .pipe(
                    takeUntilDestroyed(this.destroyRef),
                    finalize(() => this.globalStore.setLoading(false)),
                )
                .subscribe((res: Inventory) => {
                    this.inventory.set(res);
                });
        }
    }

    handleChartChange(criteria: any) {
        if (this.activatedRoute.snapshot.paramMap.get("criteria") === criteria) {
            void this.router.navigate(["../", "multi-criteria"], {
                relativeTo: this.route,
            });
            return;
        }
        void this.router.navigate(["../", criteria], {
            relativeTo: this.route,
        });
    }

    getSources() {
        this.footprintDataService
            .getSourceList(this.inventoryId)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((sources) => {
                this.sourceList.set(sources);
            });
    }
}
