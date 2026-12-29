import { Stat } from "./footprint.interface";

export interface StatGroup {
    subtitle: string;
    items: Stat[];
}

export const KEY_INDICATOR_IDS = [
    "equipments",
    "avgLifespan",
    "totalPowerConsumption",
    "lowImpact",
    "avgPue",
    "cloudInstances",
    "aiUsage",
    "byodDevices",
    "copeDevices",
] as const;

export type KeyIndicatorId = (typeof KEY_INDICATOR_IDS)[number];

export interface KeyIndicatorOption {
    id: KeyIndicatorId;
    title: string;
}

/** Indicators displayed by default, according to the dominant impact contributor. */
export const DEFAULT_KEY_INDICATORS_BY_CATEGORY: Record<string, KeyIndicatorId[]> = {
    infrastructure: ["avgLifespan", "totalPowerConsumption", "lowImpact", "avgPue"],
    devices: ["equipments", "avgLifespan", "totalPowerConsumption", "lowImpact"],
    externalServices: ["cloudInstances", "aiUsage"],
};

export const FALLBACK_KEY_INDICATORS: KeyIndicatorId[] =
    DEFAULT_KEY_INDICATORS_BY_CATEGORY["devices"];
