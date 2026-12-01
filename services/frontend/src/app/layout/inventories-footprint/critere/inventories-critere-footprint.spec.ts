// This file has been created (totally or partially) with the assistance of artificial intelligence tools.
// All content has been generated under the direct supervision of a named individual,
// and under the AI.Backbone Orchestrator Compliance framework

import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, Router } from "@angular/router";
import { TranslateService } from "@ngx-translate/core";
import {
    type DefaultLabelFormatterCallbackParams,
    EChartsOption,
    SunburstSeriesOption,
} from "echarts";
import { Constants } from "src/constants";
import { DecimalsPipe } from "src/app/core/pipes/decimal.pipe";
import { IntegerPipe } from "src/app/core/pipes/integer.pipe";
import {
    CriteriaCalculated,
    Impact,
} from "src/app/core/interfaces/footprint.interface";
import { FootprintService } from "src/app/core/service/business/footprint.service";
import { getLabelFormatter } from "src/app/core/service/mapper/graphs-mapper";
import { FootprintStoreService } from "src/app/core/store/footprint.store";
import { GlobalStoreService } from "src/app/core/store/global.store";
import { Inventory } from "src/app/core/interfaces/inventory.interfaces";
import { InventoriesFootprintComponent } from "../inventories-footprint.component";
import { InventoriesCritereFootprintComponent } from "./inventories-critere-footprint.component";

describe("InventoriesCritereFootprintComponent", () => {
    let component: InventoriesCritereFootprintComponent;
    let footprintStore: any;
    let footprintService: any;
    let router: jasmine.SpyObj<Router>;
    let route: ActivatedRoute;
    let translateMock: any;

    const emptyCriteriaCalculated = (): CriteriaCalculated => ({
        footprints: [
            {
                data: "",
                impacts: [],
                total: { impact: 0, sip: 0 },
                status: { ok: 0, error: 0, total: 0 },
            },
        ],
        hasError: false,
        total: { impact: 0, sip: 0 },
    });

    const testInventory = (enableDataInconsistency = false): Inventory => ({
        id: 1,
        name: "test",
        creationDate: new Date(0),
        lastUpdateDate: new Date(0),
        workspace: "test",
        dataCenterCount: 0,
        physicalEquipmentCount: 0,
        virtualEquipmentCount: 0,
        applicationCount: 0,
        enableDataInconsistency,
        tasks: [],
    });

    const makeImpact = (
        itemCategory: string | undefined,
        itemType: string,
        extra: Partial<Impact> = {},
    ): Impact => ({
        criteria: "Climate change",
        sumSip: 1,
        sumImpact: 1,
        acvStep: "MANUFACTURING",
        country: "",
        entity: null,
        equipment: itemType,
        itemType,
        itemCategory: itemCategory ?? "",
        status: null,
        impact: 1,
        sip: 1,
        statusIndicator: Constants.DATA_QUALITY_STATUS.ok,
        countValue: 1,
        ...extra,
    });

    const setCriteriaImpacts = (impacts: Impact[]) => {
        component.criteriaFootprint = { label: "", unit: "kg", impacts };
    };

    const sunburstSeries = (
        chart: EChartsOption,
    ): SunburstSeriesOption | undefined => {
        const seriesOptions = Array.isArray(chart.series)
            ? chart.series
            : chart.series
              ? [chart.series]
              : [];
        return seriesOptions.find(
            (series): series is SunburstSeriesOption => series.type === "sunburst",
        );
    };

    const sunburstData = (
        chart: EChartsOption,
    ): NonNullable<SunburstSeriesOption["data"]> => {
        return sunburstSeries(chart)?.data ?? [];
    };

    beforeEach(async () => {
        footprintStore = {
            criteria: () => "Climate change",
            filters: () => ({}),
            dimension: () => "acvStep",
            unit: () => "kg",
            setUnit: jasmine.createSpy("setUnit"),
        };
        footprintService = {
            calculate: jasmine.createSpy("calculate").and.returnValue({
                footprintCalculated: [],
            }),
            valueImpact: jasmine
                .createSpy("valueImpact")
                .and.callFake((impact: any, field: string) => impact[field]),
        };
        router = jasmine.createSpyObj<Router>("Router", ["navigate"]);
        route = {} as ActivatedRoute;
        translateMock = {
            instant: jasmine
                .createSpy("instant")
                .and.callFake((key: string) =>
                    key === "acvStep"
                        ? { MANUFACTURING: "Manufacturing translated" }
                        : key,
                ),
            currentLang: "en",
        };

        await TestBed.configureTestingModule({
            imports: [InventoriesCritereFootprintComponent],
            providers: [
                DecimalsPipe,
                IntegerPipe,
                { provide: TranslateService, useValue: translateMock },
                { provide: GlobalStoreService, useValue: { criteriaList: () => ({}) } },
                { provide: FootprintStoreService, useValue: footprintStore },
                { provide: FootprintService, useValue: footprintService },
                {
                    provide: InventoriesFootprintComponent,
                    useValue: { allUnmodifiedFootprint: () => ({ A: {} }) },
                },
                { provide: Router, useValue: router },
                { provide: ActivatedRoute, useValue: route },
            ],
        }).compileComponents();

        component = TestBed.createComponent(
            InventoriesCritereFootprintComponent,
        ).componentInstance;
    });

    it("creates and derives calculated criteria totals", () => {
        footprintService.calculate.and.returnValue({
            footprintCalculated: [
                {
                    data: "",
                    impacts: [],
                    status: { ok: 0, error: 1, total: 1 },
                    total: { impact: 4, sip: 2 },
                },
                {
                    data: "",
                    impacts: [],
                    status: { ok: 1, error: 0, total: 1 },
                    total: { impact: 6, sip: 3 },
                },
            ],
        });

        expect(component).toBeTruthy();
        expect(component.criteriaCalculated()).toEqual({
            footprints: [
                {
                    data: "",
                    impacts: [],
                    status: { ok: 0, error: 1, total: 1 },
                    total: { impact: 4, sip: 2 },
                },
                {
                    data: "",
                    impacts: [],
                    status: { ok: 1, error: 0, total: 1 },
                    total: { impact: 6, sip: 3 },
                },
            ],
            hasError: true,
            total: { impact: 10, sip: 5 },
        });
        expect(component.allFootprintsCriteriaKeys()).toEqual(["A"]);
    });

    it("updates the selected unit and reports the appropriate total", () => {
        component.changeUnitInStore("Peopleeq");

        expect(footprintStore.setUnit).toHaveBeenCalledWith("Peopleeq");
        expect(component.unitOfCriteria()).toBe("criteria.Climate change.unite");
        expect(component.infocard()).toEqual({
            title: "criteria.Climate change.inventory-title",
            text: "criteria.Climate change.inventory-text",
        });
        const calculated = {
            footprints: [],
            hasError: false,
            total: { impact: 12, sip: 7 },
        };
        expect(component.getTotal(Constants.PEOPLEEQ, calculated)).toBe(7);
        expect(component.getTotal("kg", calculated)).toBe(12);
    });

    it("clears chart state when changes arrive and records data status", () => {
        component.showInconsitencyGraph = true;
        component.ngOnChanges({ footprint: {} as any });
        expect(component.showInconsitencyGraph).toBeFalse();

        component.checkDataStatus({
            name: "stage",
            status: { ok: 1, error: 2, total: 3 },
        } as any);
        component.checkDataStatus({ name: "without-status" } as any);
        expect(component.criteriaMap).toEqual({
            stage: { status: { ok: 1, error: 2, total: 3 } },
        });
    });

    it("returns no chart data when there are no calculated footprints", () => {
        component.xAxisInput = ["stale"];
        component.criteriaMap = { stale: { status: {} as any } };

        expect(
            component.renderChart(
                { footprints: [], hasError: false, total: { impact: 0, sip: 0 } },
                "acvStep",
                "kg",
                {} as any,
            ),
        ).toEqual({});
        expect(component.xAxisInput).toEqual([]);
        expect(component.criteriaMap).toEqual({});
    });

    it("groups equipment impacts into sunburst categories and sums their values", () => {
        footprintStore.filters = () => ({ country: [Constants.ALL] });
        component.filterFields = ["country"];
        component.criteriaFootprint = {
            impacts: [
                {
                    itemCategory: "DEVICES",
                    equipment: "Laptop",
                    itemType: "Laptop",
                    itemModel: "ThinkPad",
                    country: "France",
                    impact: 2,
                    sip: 3,
                },
                {
                    itemCategory: "EXTERNAL",
                    equipment: "Cloud",
                    sunburstServiceType: "cloud",
                    sunburstProvider: " AWS ",
                    country: "France",
                    impact: 4,
                    sip: 6,
                },
                {
                    itemCategory: "EXTERNAL",
                    equipment: "Cloud",
                    sunburstServiceType: "cloud",
                    sunburstProvider: "aws",
                    country: "France",
                    impact: 1,
                    sip: 2,
                },
            ],
        } as any;

        const chart: any = component.renderChart(
            { footprints: [{} as any], hasError: false, total: { impact: 7, sip: 11 } },
            "equipment",
            "kg",
            {} as any,
        );
        const series = chart.series[0];

        expect(series.type).toBe("sunburst");
        expect(series.data[0].name).toBe(
            "inventories-footprint.sunburst-category.devices",
        );
        expect(series.data[0].children).toEqual([
            jasmine.objectContaining({
                name: "Laptop",
                children: [jasmine.objectContaining({ name: "ThinkPad", value: 2 })],
            }),
        ]);
        expect(series.data[1].children[0].children).toEqual([
            jasmine.objectContaining({ name: "AWS", value: 5 }),
        ]);
    });

    it("formats sunburst labels and tooltips for guarded and array callback data", () => {
        footprintStore.filters = () => ({ country: [Constants.ALL] });
        component.filterFields = ["country"];
        setCriteriaImpacts([makeImpact("DEVICES", "Laptop")]);
        const chart = component.renderChart(
            emptyCriteriaCalculated(),
            "equipment",
            "kg",
            testInventory(true),
        );
        const series = sunburstSeries(chart);
        if (!series) throw new Error("Expected a sunburst series");
        const labelOption = series.label;
        const labelFormatter =
            labelOption && typeof labelOption === "object"
                ? labelOption.formatter
                : undefined;
        if (typeof labelFormatter !== "function") {
            throw new Error("Expected a sunburst label formatter");
        }
        type LabelParams = Parameters<typeof labelFormatter>[0];
        const labelParams = (
            name: string,
            data: LabelParams["data"],
        ): LabelParams => ({
            componentType: "series",
            componentSubType: "sunburst",
            componentIndex: 0,
            name,
            dataIndex: 0,
            data,
            value: 1,
            $vars: [],
            treePathInfo: [],
        });

        expect(
            labelFormatter(
                labelParams("Error item", {
                    hasError: true,
                } as LabelParams["data"]),
            ),
        ).toBe(
            getLabelFormatter(true, true, "Error item"),
        );
        expect(
            labelFormatter(
                labelParams("No error", {
                    hasError: false,
                } as LabelParams["data"]),
            ),
        ).toBe(
            "No error",
        );
        expect(labelFormatter(labelParams("No marker", {}))).toBe("No marker");
        expect(
            labelFormatter(
                labelParams(
                    "Null data",
                    null as LabelParams["data"],
                ),
            ),
        ).toBe("Null data");
        expect(labelFormatter(labelParams("Primitive data", "value"))).toBe(
            "Primitive data",
        );

        const disabledChart = component.renderChart(
            emptyCriteriaCalculated(),
            "equipment",
            "kg",
            testInventory(false),
        );
        const disabledSeries = sunburstSeries(disabledChart);
        if (!disabledSeries) throw new Error("Expected a sunburst series");
        const disabledLabelOption = disabledSeries.label;
        const disabledLabelFormatter =
            disabledLabelOption && typeof disabledLabelOption === "object"
                ? disabledLabelOption.formatter
                : undefined;
        if (typeof disabledLabelFormatter !== "function") {
            throw new Error("Expected a sunburst label formatter");
        }
        expect(
            disabledLabelFormatter(
                labelParams(
                    "Disabled",
                    { hasError: true } as LabelParams["data"],
                ),
            ),
        ).toBe("Disabled");

        const tooltipOption = Array.isArray(chart.tooltip)
            ? chart.tooltip[0]
            : chart.tooltip;
        const tooltipFormatter = tooltipOption?.formatter;
        if (typeof tooltipFormatter !== "function") {
            throw new Error("Expected a sunburst tooltip formatter");
        }
        const tooltipParams = (
            value: string | number,
        ): DefaultLabelFormatterCallbackParams => ({
            componentType: "series",
            componentSubType: "sunburst",
            componentIndex: 0,
            seriesType: "sunburst",
            seriesIndex: 0,
            seriesName: "Sunburst",
            name: "Laptop",
            dataIndex: 0,
            data: { name: "Laptop", value },
            value,
            color: "#123456",
            $vars: [],
        });

        const arrayTooltip = String(
            tooltipFormatter([tooltipParams("12.5")], ""),
        );
        expect(arrayTooltip).toContain("Laptop:");
        expect(arrayTooltip).toContain("#123456");
        expect(arrayTooltip).not.toContain("NaN");
        expect(
            String(tooltipFormatter(tooltipParams(12), "")),
        ).toContain("Laptop:");
        expect(String(tooltipFormatter([], ""))).toBe("");

        const invalidTooltip = component.getSunburstTooltipHtml(
            { name: "Laptop", value: "invalid" },
            "kg",
        );
        expect(invalidTooltip).not.toContain("NaN");
        expect(invalidTooltip).not.toContain("[object Object]");
    });

    it("formats sunburst tooltips with the number format and unit of the selected view", () => {
        const kgTooltip = component.getSunburstTooltipHtml(
            { name: "Laptop", value: 1234.5678, color: "#123456" },
            "kg",
        );
        expect(kgTooltip).toContain("Laptop:");
        expect(kgTooltip).toContain("#123456");
        expect(kgTooltip).toContain("criteria.Climate change.unite");
        expect(kgTooltip).not.toContain("1234.5678");

        const peopleeqTooltip = component.getSunburstTooltipHtml(
            { name: "Laptop", value: 1234.5678, color: "#123456" },
            Constants.PEOPLEEQ,
        );
        expect(peopleeqTooltip).toContain("common.peopleeq");
        expect(peopleeqTooltip).not.toContain("1234.5678");
    });

    it("builds data consistency status per item in the Item view, worst first", () => {
        footprintStore.filters = () => ({ country: [Constants.ALL] });
        component.filterFields = ["country"];
        setCriteriaImpacts([
            makeImpact("DEVICES", "Laptop"),
            makeImpact("DEVICES", "Laptop", { statusIndicator: "ERROR" }),
            makeImpact("DEVICES", "Phone", { statusIndicator: "ERREUR" }),
            makeImpact("DEVICES", "Screen"),
            makeImpact("EXTERNAL", "Cloud", {
                sunburstServiceType: "cloud",
                sunburstProvider: "aws",
                statusIndicator: "ERROR",
            }),
        ]);

        component.renderChart(
            emptyCriteriaCalculated(),
            "equipment",
            "kg",
            testInventory(),
        );

        expect(component.xAxisInput).toEqual([
            "Phone",
            "inventories-footprint.sunburst-category.cloud",
            "Laptop",
        ]);
        expect(component.criteriaMap["Laptop"].status).toEqual({
            ok: 1,
            error: 1,
            total: 2,
        });
        expect(component.criteriaMap["Screen"]).toBeUndefined();
        expect(component.allErrorData).toBeFalse();
    });

    it("normalizes backend item categories and merges them with cloud/AI external services", () => {
        footprintStore.filters = () => ({ country: [Constants.ALL] });
        component.filterFields = ["country"];
        setCriteriaImpacts([
            makeImpact("Devices", "Laptop"),
            makeImpact("Infrastructure", "Server"),
            makeImpact("INFRASTRUCTURE", "Storage"),
            makeImpact("External Services", "SaaS"),
            makeImpact("Non_IT", "Vehicle"),
            makeImpact(undefined, "Mystery"),
            makeImpact("EXTERNAL", "Cloud", {
                    sunburstServiceType: "cloud",
                    sunburstProvider: "aws",
                }),
            makeImpact("EXTERNAL", "Cloud", {
                    sunburstServiceType: "cloud",
                    sunburstProvider: " AWS ",
                }),
        ]);

        const chart = component.renderChart(
            emptyCriteriaCalculated(),
            "equipment",
            "kg",
            testInventory(),
        );
        const roots = sunburstData(chart);
        const byName = (name: string) =>
            roots.find((node) => node.name === name);

        expect(roots.map((node) => node.name)).toEqual([
            "inventories-footprint.sunburst-category.devices",
            "inventories-footprint.sunburst-category.infrastructure",
            "inventories-footprint.sunburst-category.externalServices",
            "inventories-footprint.sunburst-category.nonIT",
            "inventories-footprint.sunburst-category.unclassified",
        ]);
        expect(
            byName("inventories-footprint.sunburst-category.infrastructure")
                ?.children?.map((node) => node.name),
        ).toEqual(["Server", "Storage"]);

        const external = byName("inventories-footprint.sunburst-category.externalServices");
        expect(external?.children?.map((node) => node.name)).toEqual([
            "SaaS",
            "inventories-footprint.sunburst-category.cloud",
        ]);
        const providers = external?.children?.[1].children;
        expect(providers).toEqual([jasmine.objectContaining({ name: "AWS", value: 2 })]);
    });

    it("combines sub-one-percent impacts and exposes inconsistent categories", () => {
        const status = (ok: number, error: number) => ({
            ok,
            error,
            total: ok + error,
        });
        const chart: any = component.renderChart(
            {
                footprints: [
                    {
                        data: "dominant",
                        total: { impact: 99, sip: 99 },
                        status: status(1, 0),
                    },
                    {
                        data: "small-a",
                        total: { impact: 0.5, sip: 0.5 },
                        status: status(0, 1),
                    },
                    {
                        data: "small-b",
                        total: { impact: 0.5, sip: 0.5 },
                        status: status(0, 2),
                    },
                ],
                hasError: true,
                total: { impact: 100, sip: 100 },
            } as any,
            "country",
            "kg",
            { enableDataInconsistency: true } as any,
        );
        const series: any = chart.series[0];
        const other = series.data.find((item: any) => item.name === "common.other");

        expect(other.value).toBe(1);
        expect(other.status).toEqual({ ok: 0, error: 3, total: 3 });
        expect(component.criteriaMap["common.other"].status.error).toBe(3);
        expect(component.xAxisInput).toEqual(["common.other"]);
        expect(component.allErrorData).toBeFalse();
        expect(
            series.label.formatter({
                name: "small-a",
                data: { status: status(0, 1) },
                percent: 0.5,
            }),
        ).toContain("{red|");
        expect(
            series.label.formatter({
                name: "dominant",
                data: { status: status(1, 0) },
                percent: 99,
            }),
        ).toContain("{grey|");
        expect(chart.tooltip.formatter({ dataIndex: 0, color: "red" })).toContain(
            "common.other:",
        );
        expect(chart.legend.formatter("dominant")).toBe("dominant");
    });

    it("filters equipment impacts and totals Peopleeq values for unknown categories", () => {
        footprintStore.filters = () => ({ country: ["France"] });
        component.filterFields = ["country"];
        component.criteriaFootprint = {
            impacts: [
                {
                    itemCategory: "CUSTOM_CATEGORY",
                    equipment: "Server",
                    country: "France",
                    impact: 20,
                    sip: 8,
                },
                {
                    itemCategory: "CUSTOM_CATEGORY",
                    equipment: "Server",
                    country: "France",
                    impact: 10,
                    sip: 4,
                },
                {
                    itemCategory: "DEVICES",
                    equipment: "Excluded",
                    country: "Canada",
                    impact: 100,
                    sip: 100,
                },
            ],
        } as any;

        const chart: any = component.renderChart(
            { footprints: [{} as any], hasError: false, total: { impact: 30, sip: 12 } },
            "equipment",
            Constants.PEOPLEEQ,
            {} as any,
        );

        expect(footprintService.valueImpact).toHaveBeenCalled();
        expect(chart.series[0].data).toEqual([
            jasmine.objectContaining({
                name: "CUSTOM_CATEGORY",
                children: [jasmine.objectContaining({ name: "Server", value: 12 })],
            }),
        ]);
    });

    it("sorts lifecycle pie data, translates error labels, and marks all-error data", () => {
        const chart: any = component.renderChart(
            {
                footprints: [
                    {
                        data: "FIN_DE_VIE",
                        total: { impact: 1, sip: 1 },
                        status: { ok: 0, error: 1, total: 1 },
                    },
                    {
                        data: "FABRICATION",
                        total: { impact: 1, sip: 1 },
                        status: { ok: 0, error: 2, total: 2 },
                    },
                    {
                        data: Constants.EMPTY,
                        total: { impact: 1, sip: 1 },
                        status: { ok: 0, error: 1, total: 1 },
                    },
                ],
                hasError: true,
                total: { impact: 3, sip: 3 },
            } as any,
            Constants.ACV_STEP,
            "kg",
            { enableDataInconsistency: false } as any,
        );

        expect(chart.series[0].data.map((item: any) => item.name)).toEqual([
            Constants.EMPTY,
            "MANUFACTURING",
            "END_OF_LIFE",
        ]);
        expect(component.xAxisInput).toEqual([
            "common.empty",
            "Manufacturing translated",
            "END_OF_LIFE",
        ]);
        expect(component.allErrorData).toBeTrue();
        expect(
            chart.series[0].label.formatter({
                name: "MANUFACTURING",
                data: { status: { error: 1 } },
                percent: 33.333,
            }),
        ).toContain("{grey|");
    });

    function equipmentTree(impacts: any[], unit = Constants.PEOPLEEQ) {
        component.criteriaFootprint = { impacts } as any;
        const chart: any = component.renderChart(
            { footprints: [{} as any], hasError: false, total: { impact: 1, sip: 1 } },
            "equipment",
            unit,
            {} as any,
        );
        return chart.series[0].data;
    }

    it("groups mixed models under their type and retains blank/missing models as unclassified", () => {
        const data = equipmentTree([
            { itemCategory: "INFRASTRUCTURE", itemType: "Server", itemModel: " Model A ", sip: 2, impact: 20 },
            { itemCategory: "INFRASTRUCTURE", itemType: "Server", itemModel: "", sip: 3, impact: 30 },
            { itemCategory: "INFRASTRUCTURE", itemType: "Server", sip: 4, impact: 40 },
        ]);

        expect(data).toEqual([jasmine.objectContaining({
            name: "inventories-footprint.sunburst-category.infrastructure",
            children: [jasmine.objectContaining({
                name: "Server",
                children: [
                    jasmine.objectContaining({ name: "Model A", value: 2 }),
                    jasmine.objectContaining({ name: "inventories-footprint.sunburst-category.unclassified", value: 7 }),
                ],
            })],
        })]);
    });

    it("uses service categories ahead of item category and groups absent providers without losing totals", () => {
        const impacts = [
            { itemCategory: "DEVICES", sunburstServiceType: "ai", equipment: "AI fallback", sip: 2, impact: 20 },
            { itemCategory: "CUSTOM", sunburstServiceType: "ai", sunburstProvider: "", equipment: "AI fallback", sip: 3, impact: 30 },
            { sunburstServiceType: "ai", sunburstProvider: " Azure ", sip: 4, impact: 40 },
            { sunburstServiceType: "ai", sunburstProvider: "azure", sip: 5, impact: 50 },
        ];
        for (const [unit, multiplier] of [[Constants.PEOPLEEQ, 1], ["kg", 10]] as const) {
            expect(equipmentTree(impacts, unit)).toEqual([jasmine.objectContaining({
                name: "inventories-footprint.sunburst-category.externalServices",
                children: [jasmine.objectContaining({
                    name: "inventories-footprint.sunburst-category.ai",
                    children: [
                        jasmine.objectContaining({ name: "AI fallback", value: 5 * multiplier }),
                        jasmine.objectContaining({ name: "Azure", value: 9 * multiplier }),
                    ],
                })],
            })]);
        }
    });

    it("matches empty values explicitly and excludes missing filter selections", () => {
        component.filterFields = ["country"];
        footprintStore.filters = () => ({ country: [Constants.EMPTY] });
        const impacts = [
            { itemCategory: "CUSTOM", equipment: "Unnamed type", country: "", sip: 2, impact: 20 },
            { itemCategory: "CUSTOM", equipment: "Unnamed type", sip: 3, impact: 30 },
            { itemCategory: "DEVICES", equipment: "Excluded", country: "France", sip: 100, impact: 100 },
        ];
        expect(equipmentTree(impacts)[0].children).toEqual([
            jasmine.objectContaining({ name: "Unnamed type", value: 5 }),
        ]);
        expect(equipmentTree(impacts, "kg")[0].children).toEqual([
            jasmine.objectContaining({ name: "Unnamed type", value: 50 }),
        ]);
        footprintStore.filters = () => ({});
        expect(equipmentTree(impacts)).toEqual([]);
    });

    it("builds text and graph descriptions for lifecycle and top-three impacts", () => {
        component.criteriaFootprint = { unit: "kg" } as any;
        const calculated = {
            footprints: [
                {
                    data: "MANUFACTURING",
                    impacts: [],
                    total: { impact: 50, sip: 5 },
                    status: { ok: 1, error: 0, total: 1 },
                },
                {
                    data: Constants.EMPTY,
                    impacts: [],
                    total: { impact: 30, sip: 3 },
                    status: { ok: 1, error: 0, total: 1 },
                },
                {
                    data: "USING",
                    impacts: [],
                    total: { impact: 20, sip: 2 },
                    status: { ok: 1, error: 0, total: 1 },
                },
                {
                    data: "Ignored",
                    impacts: [],
                    total: { impact: 1, sip: 1 },
                    status: { ok: 1, error: 0, total: 1 },
                },
            ],
            hasError: false,
            total: { impact: 101, sip: 11 },
        };

        expect(
            component.getTextDescription("description.", calculated as any, "kg"),
        ).toBe("description.text-description");
        expect(component.textDescriptionImpacts).toHaveSize(3);
        expect(
            component.textDescriptionImpacts.map((impact) => impact.impactNameVisible),
        ).toEqual(["acvStep.MANUFACTURING", "Empty", "acvStep.USING"]);
        expect(
            component.getTextDescription(
                "description.",
                {
                    ...calculated,
                    footprints: [],
                } as any,
                Constants.PEOPLEEQ,
            ),
        ).toBe("");
        expect(component.textDescriptionImpacts).toEqual([]);

        const content = component.getContentText();
        expect(content.scale).toBe("criteria.climate-change.scale");
        expect(content.analysis).toBe("ds-graph-description.global-vision.analysis");
    });

    it("creates tooltip markup and navigates to multi-criteria", () => {
        expect(component.getCircleColorHtml()).toBe("");
        expect(component.getCircleColorHtml("#123456")).toContain("#123456");
        expect(component.getTooltipItemHtml("Stage", "2 kg")).toContain("Stage:");
        expect(
            component.getToolTipHtml(
                { name: "Stage", value: 2 },
                "kg",
                "#123456",
                "country",
            ),
        ).toContain("2 kg");
        expect(
            component.computeToolTipHtml(
                [{ name: "Stage", value: 2 } as any],
                { dataIndex: 0, color: "#123456" },
                Constants.PEOPLEEQ,
                "country",
            ),
        ).toContain("2");
        expect(
            component.computeToolTipHtml(
                [{ name: "Stage", value: 2 } as any],
                { dataIndex: 0, color: "#123456" },
                "kg",
                "country",
            ),
        ).toContain("2 criteria.Climate change.unite");
        const otherTooltip = component.getToolTipHtml(
            {
                name: "other",
                otherData: [
                    { name: "Small A", value: 1, percent: 0.5 },
                    { name: "Small B", value: 2, percent: 0.7 },
                ],
            },
            Constants.PEOPLEEQ,
            "#123456",
            "country",
        );
        expect(otherTooltip).toContain("common.otherLegend");
        expect(otherTooltip).toContain("Small A:");

        component.criteriaFootprint = { unit: "kg" } as any;
        const description = component.getTextDescription(
            "description.",
            {
                footprints: [
                    {
                        data: "Custom stage",
                        impacts: [],
                        total: { impact: 4, sip: 2 },
                        status: { ok: 1, error: 0, total: 1 },
                    },
                ],
                hasError: false,
                total: { impact: 4, sip: 2 },
            },
            "kg",
        );
        expect(description).toBe("description.text-description");
        expect(component.textDescriptionImpacts).toHaveSize(1);
        expect(component.textDescriptionImpacts[0].impactNameVisible).toBe(
            "Custom stage",
        );

        component.moveToMultiCriteria();
        expect(router.navigate).toHaveBeenCalledWith(["../", "multi-criteria"], {
            relativeTo: route,
        });
    });
});
