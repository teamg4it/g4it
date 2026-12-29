/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
import { inject, Injectable } from "@angular/core";
import { TranslateService } from "@ngx-translate/core";
import { Constants } from "src/constants";
import { Filter } from "../../interfaces/filter.interface";
import {
    Criterias,
    Datacenter,
    Impact,
    PhysicalEquipment,
    PhysicalEquipmentAvgAge,
    PhysicalEquipmentLowImpact,
    PhysicalEquipmentUsage,
    PhysicalEquipmentsData,
    PhysicalEquipmentsElecConsumption,
    Stat,
} from "../../interfaces/footprint.interface";
import { InVirtualEquipmentRest } from "../../interfaces/input.interface";
import {
    DEFAULT_KEY_INDICATORS_BY_CATEGORY,
    FALLBACK_KEY_INDICATORS,
    KeyIndicatorId,
} from "../../interfaces/indicator.interface";
import { InventoryFilterSet } from "../../interfaces/inventory.interfaces";
import { DecimalsPipe } from "../../pipes/decimal.pipe";
import { IntegerPipe } from "../../pipes/integer.pipe";
import { getItemCategoryKey } from "../../utils/item-category";
import { transformEquipmentType } from "../mapper/array";

@Injectable({
    providedIn: "root",
})
export class InventoryUtilService {
    private readonly translate = inject(TranslateService);
    private readonly integerPipe = inject(IntegerPipe);
    private readonly decimalsPipe = inject(DecimalsPipe);

    maxCriteriaAndStep(footprint: Criterias): string[] {
        let maxCriteriaLength = -1;
        let maxCriteria = "climate-change";

        for (let criteria in footprint) {
            if (!footprint[criteria]?.impacts) continue;
            const criteriaLength = footprint[criteria].impacts.length;
            if (criteriaLength > maxCriteriaLength) {
                maxCriteriaLength = criteriaLength;
                maxCriteria = criteria;
            }
        }

        let maxStepLength = -1;
        let maxStep = "UTILISATION";

        const sizeBySteps = footprint[maxCriteria]?.impacts.reduce((p: any, c) => {
            const name = c.acvStep;
            if (!Object.hasOwn(p, name)) {
                p[name] = 0;
            }
            p[name]++;
            return p;
        }, {});

        for (const step in sizeBySteps) {
            if (sizeBySteps[step] > maxStepLength) {
                maxStepLength = sizeBySteps[step];
                maxStep = step;
            }
        }

        return [maxCriteria, maxStep];
    }

    async computeEquipmentStats(
        equipments: PhysicalEquipmentsData,
        filters: Filter<string>,
        filterFields: string[],
        footprint: Criterias,
    ): Promise<Stat[]> {
        const [
            equipmentsAvgAge,
            equipmentsLowImpact,
            equipmentsElecConsumption,
            equipmentsUsage,
        ] = equipments;

        const filtersSet = this.createFiltersSet(filters, filterFields);
        const hasAllFilters = this.checkAllFilters(filtersSet);

        const [maxCriteria, maxStep] = this.maxCriteriaAndStep(footprint);
        /*
        Only physical equipment (category "2 – Equipment" (Constants.EQUIPEMENT_2)) are
        considered in Total equipment count calculation and  Average lifespan calculation
        */
        const impacts = footprint[maxCriteria]?.impacts.filter(
            (impact) =>
                impact.acvStep === maxStep &&
                impact.status !== Constants.CLOUD_SERVICES &&
                impact.level === Constants.EQUIPEMENT_2 &&
                impact.impactUnit === Constants.ITEM,
        );

        const physicalEquipmentCount =
            impacts
                ?.filter(
                    (impact) => hasAllFilters || this.isItemPresent(impact, filtersSet),
                )
                ?.reduce((n, impact) => n + impact.countValue, 0) || 0;

        /*
        Only physical equipment (category "2 – Equipment" (Constants.EQUIPEMENT_2)) are
        considered in Total equipment count calculation and  Average lifespan calculation
        */
        const filteredEquipmentsAvgAge = equipmentsAvgAge.filter(
            (equipment) =>
                (hasAllFilters ||
                    this.isEquipmentPresent(equipment, filtersSet, false)) &&
                equipment.level === Constants.EQUIPEMENT_2 &&
                equipment.impactUnit === Constants.ITEM,
        );

        const { physicalEquipmentSum, poidsSum } = filteredEquipmentsAvgAge.reduce(
            (acc, { poids = 0, ageMoyen = 0 }) => {
                acc.physicalEquipmentSum += poids * ageMoyen;
                acc.poidsSum += poids;
                return acc;
            },
            { physicalEquipmentSum: 0, poidsSum: 0 },
        );

        const filteredEquipmentsLowImpact = equipmentsLowImpact.filter(
            (equipment) =>
                hasAllFilters || this.isEquipmentPresent(equipment, filtersSet, true),
        );

        const { physicalEquipmentTotalCount, lowImpactPhysicalEquipmentCount } =
            filteredEquipmentsLowImpact.reduce(
                (acc, { quantite = 0, lowImpact }) => {
                    acc.physicalEquipmentTotalCount += quantite;
                    if (lowImpact) acc.lowImpactPhysicalEquipmentCount += quantite;
                    return acc;
                },
                { physicalEquipmentTotalCount: 0, lowImpactPhysicalEquipmentCount: 0 },
            );

        const filteredEquipmentsElecConsumption = equipmentsElecConsumption.filter(
            (equipment) =>
                hasAllFilters || this.isEquipmentPresent(equipment, filtersSet, false),
        );

        const elecConsumptionSum = filteredEquipmentsElecConsumption.reduce(
            (sum, { elecConsumption = 0 }) => sum + elecConsumption,
            0,
        );

        const { totalDevices, byodDevices, copeDevices } = equipmentsUsage
            .filter(
                (equipment) =>
                    hasAllFilters ||
                    this.isEquipmentPresent(equipment, filtersSet, false),
            )
            .reduce(
                (acc, { quantite = 0, usageContext }) => {
                    acc.totalDevices += quantite;
                    if (usageContext === "BYOD") acc.byodDevices += quantite;
                    if (usageContext === "COPE") acc.copeDevices += quantite;
                    return acc;
                },
                { totalDevices: 0, byodDevices: 0, copeDevices: 0 },
            );

        return this.getEquipmentStats(
            physicalEquipmentCount,
            physicalEquipmentCount === 0 ? undefined : physicalEquipmentSum / poidsSum,
            (lowImpactPhysicalEquipmentCount / physicalEquipmentTotalCount) * 100,
            elecConsumptionSum,
            (byodDevices / totalDevices) * 100,
            (copeDevices / totalDevices) * 100,
        );
    }

    async computeCloudStats(
        inVirtualEquipments: InVirtualEquipmentRest[],
        filters: Filter<string>,
        filterFields: string[],
    ): Promise<Stat[]> {
        const filtersSet: InventoryFilterSet = this.createFiltersSet(
            filters,
            filterFields,
        );
        const hasAllFilters = this.checkAllFilters(filtersSet);

        const cloudLength = hasAllFilters
            ? inVirtualEquipments.reduce((n, impact) => n + (impact?.quantity ?? 0), 0)
            : inVirtualEquipments
                  .filter((impact) =>
                      this.isItemPresent(impact as any as Impact, filtersSet),
                  )
                  .reduce((n, impact) => n + (impact?.quantity ?? 0), 0);

        return this.getCloudStats(cloudLength);
    }

    private createFiltersSet(
        filters: Filter<string>,
        filterFields: string[],
    ): InventoryFilterSet {
        const filtersSet: InventoryFilterSet = {};
        for (const field of filterFields) {
            filtersSet[field] = new Set(filters[field]);
        }
        return filtersSet;
    }

    private checkAllFilters(filtersSet: InventoryFilterSet): boolean {
        return Object.keys(filtersSet).every((item) =>
            filtersSet[item].has(Constants.ALL),
        );
    }

    computeAiStats(
        inAiServices: Impact[],
        filters: Filter<string>,
        filterFields: string[],
    ): Stat[] {
        const filtersSet = this.createFiltersSet(filters, filterFields);
        const hasAllFilters = this.checkAllFilters(filtersSet);

        // The output tokens of an AI service are carried by the quantity field
        const totalTokens = inAiServices
            .filter((item) => hasAllFilters || this.isItemPresent(item, filtersSet))
            .reduce((sum, item) => sum + (item.quantity ?? 0), 0);

        return this.getAiStats(totalTokens);
    }

    getAiStats(outputTokens: number = Number.NaN) {
        return [
            {
                label: `${this.integerPipe.transform(outputTokens)}`,
                value: Number.isNaN(Number(outputTokens)) ? undefined : outputTokens,
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.ai-usage",
                ),
                title: this.translate.instant("inventories-footprint.global.ai-usage"),
                lang: "en",
            },
        ];
    }

    /**
     * Item category (devices, infrastructure, externalServices...) contributing
     * the most to the climate change impact of the inventory.
     */
    getDominantItemCategory(footprint: Criterias): string | undefined {
        const impacts =
            footprint[Constants.CLIMATE_CHANGE_CRITERIA]?.impacts ??
            Object.values(footprint)[0]?.impacts ??
            [];

        const impactByCategory = new Map<string, number>();
        for (const impact of impacts) {
            const category = getItemCategoryKey(impact);
            impactByCategory.set(
                category,
                (impactByCategory.get(category) ?? 0) + (impact.impact ?? 0),
            );
        }

        let dominantCategory: string | undefined;
        let maxImpact = Number.NEGATIVE_INFINITY;
        for (const [category, value] of impactByCategory) {
            if (value > maxImpact) {
                maxImpact = value;
                dominantCategory = category;
            }
        }
        return dominantCategory;
    }

    getDefaultKeyIndicators(footprint: Criterias): KeyIndicatorId[] {
        const category = this.getDominantItemCategory(footprint);
        return (
            DEFAULT_KEY_INDICATORS_BY_CATEGORY[category ?? ""] ?? FALLBACK_KEY_INDICATORS
        );
    }

    getCloudStats(count: number = Number.NaN) {
        return [
            {
                label: this.decimalsPipe.transform(count),
                value: Number.isNaN(Number(count)) ? undefined : count,
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.nb-cloud",
                ),
                title: this.translate.instant(
                    "inventories-footprint.global.cloud-instances",
                ),
                lang: "en",
            },
        ];
    }

    getEquipmentStats(
        count: number = Number.NaN,
        avgAge: number = Number.NaN,
        lowImpact: number = Number.NaN,
        elecConsumption: number = Number.NaN,
        byod: number = Number.NaN,
        cope: number = Number.NaN,
    ) {
        return [
            {
                label: this.decimalsPipe.transform(count),
                value: Number.isNaN(Number(count)) ? undefined : count,
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.nb-eq",
                ),
                title: this.translate.instant("inventories-footprint.global.equipments"),
            },
            {
                label: this.decimalsPipe.transform(avgAge),
                value: Number.isNaN(Number(avgAge)) ? undefined : avgAge,
                unit: this.translate.instant("inventories-footprint.global.years"),
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.ave-age",
                ),
                title: this.translate.instant("inventories-footprint.global.ave-age"),
            },
            {
                label: `${this.integerPipe.transform(lowImpact)}`,
                value: Number.isNaN(Number(lowImpact)) ? undefined : lowImpact,
                unit: "%",
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.low-impact",
                ),
                title: this.translate.instant("inventories-footprint.global.low-impact"),
            },
            {
                label: `${this.decimalsPipe.transform(elecConsumption)}`,
                unit: this.translate.instant("inventories-footprint.global.kwh"),
                value: Number.isNaN(Number(elecConsumption))
                    ? undefined
                    : Math.round(elecConsumption),
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.elec-consumption",
                ),
                title: this.translate.instant(
                    "inventories-footprint.global.elec-consumption",
                ),
            },
            this.getUsageStat(byod, "byod-devices"),
            this.getUsageStat(cope, "cope-devices"),
        ];
    }

    private getUsageStat(percentage: number, key: "byod-devices" | "cope-devices") {
        return {
            label: this.decimalsPipe.transform(percentage),
            value: Number.isNaN(Number(percentage)) ? undefined : percentage,
            unit: "%",
            description: this.translate.instant(
                `inventories-footprint.global.tooltip.${key}`,
            ),
            title: this.translate.instant(`inventories-footprint.global.${key}`),
        };
    }

    async computeDataCenterStats(
        filters: Filter<string>,
        filterFields: string[],
        datacenters: Datacenter[] = [],
    ): Promise<Stat[]> {
        const filtersSet: InventoryFilterSet = this.createFiltersSet(
            filters,
            filterFields,
        );
        const hasAllFilters = this.checkAllFilters(filtersSet);

        const filteredDatacenters = hasAllFilters
            ? datacenters
            : datacenters.filter((datacenter) => {
                  return this.isItemPresent(datacenter, filtersSet);
              });

        let datacenterPhysicalEquipmentCount = 0;
        let datacenterSum = 0;
        const datacenterNames = new Set<string>();
        for (const datacenter of filteredDatacenters) {
            let { dataCenterName, physicalEquipmentCount, pue } = datacenter;

            pue = pue || 0;
            dataCenterName = dataCenterName || "";
            physicalEquipmentCount = physicalEquipmentCount || 0;

            datacenterPhysicalEquipmentCount += physicalEquipmentCount;
            datacenterSum += physicalEquipmentCount * pue;
            datacenterNames.add(dataCenterName);
        }

        return this.getDatacenterStats(
            datacenterNames.size,
            datacenterSum / datacenterPhysicalEquipmentCount,
        );
    }

    isItemPresent(item: Impact | Datacenter, filtersSet: InventoryFilterSet): boolean {
        return this.isPresent(item, filtersSet, false, this.valueImpact);
    }

    isEquipmentPresent(
        equipment:
            | PhysicalEquipment
            | PhysicalEquipmentLowImpact
            | PhysicalEquipmentsElecConsumption
            | PhysicalEquipmentUsage,
        filtersSet: InventoryFilterSet,
        islowImpact: boolean,
    ): boolean {
        return this.isPresent(equipment, filtersSet, islowImpact, this.valueEquipment);
    }

    isPresent<
        T extends
            | Impact
            | Datacenter
            | PhysicalEquipment
            | PhysicalEquipmentLowImpact
            | PhysicalEquipmentsElecConsumption
            | PhysicalEquipmentUsage,
    >(
        item: T,
        filtersSet: InventoryFilterSet,
        islowImpact: boolean,
        valueFn: (v: T, field: string, islowImpact: boolean) => string | null,
    ): boolean {
        let isPresent = true;
        for (const field in filtersSet) {
            let value = valueFn(item, field, islowImpact)!;
            if (!value) value = Constants.EMPTY;
            if (!filtersSet[field].has(value)) {
                isPresent = false;
                break;
            }
        }
        return isPresent;
    }

    valueEquipment(
        v:
            | PhysicalEquipment
            | PhysicalEquipmentLowImpact
            | PhysicalEquipmentsElecConsumption
            | PhysicalEquipmentUsage,
        field: string,
    ) {
        switch (field) {
            case "country":
                return v.country;
            case "entity":
                return v.nomEntite;
            case "equipment":
                return v.type;
            case "status":
                return v.statut;
            default:
                return null;
        }
    }

    valueImpact(v: Impact | Datacenter, field: string) {
        switch (field) {
            case "country":
                return v.country;
            case "entity":
                return v.entity;
            case "equipment":
                return v.equipment;
            case "status":
                return v.status;
            default:
                return null;
        }
    }

    getDatacenterStats(count: number = Number.NaN, avgPue: number = Number.NaN) {
        return [
            {
                label: this.decimalsPipe.transform(count),
                value: Number.isNaN(Number(count)) ? undefined : count,
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.nb-dc",
                ),
                title: this.translate.instant("inventories-footprint.global.datacenters"),
            },
            {
                label: this.decimalsPipe.transform(avgPue),
                value: Number.isNaN(Number(avgPue)) ? undefined : avgPue,
                description: this.translate.instant(
                    "inventories-footprint.global.tooltip.ave-pue",
                ),
                title: this.translate.instant("inventories-footprint.global.ave-pue"),
            },
        ];
    }

    removeWorkspaceNameFromType(
        equipment: PhysicalEquipmentsData,
        currentWorkspaceName: string,
    ): PhysicalEquipmentsData {
        return equipment.map((eq) =>
            eq.map((i) => ({
                ...i,
                type: transformEquipmentType(i.type, currentWorkspaceName),
            })),
        ) as PhysicalEquipmentsData;
    }

    removeWorkspaceNameFromCriteriaType(
        footprint: Criterias,
        currentWorkspaceName: string,
    ): Criterias {
        return Object.fromEntries(
            Object.entries(footprint).map(([key, value]) => [
                key,
                {
                    ...value,
                    impacts: value.impacts?.map((i) => ({
                        ...i,
                        equipment: transformEquipmentType(
                            i?.equipment!,
                            currentWorkspaceName,
                        ),
                    })),
                },
            ]),
        );
    }
}
