import { Impact } from "../interfaces/footprint.interface";

// Item categories come from the reference data ("Devices", "External Services", "Non_IT"...)
// or from the backend fallback ("INFRASTRUCTURE"), so they are matched ignoring case and separators.
export const ITEM_CATEGORY_BY_NORMALIZED_NAME: Record<string, string> = {
    devices: "devices",
    infrastructure: "infrastructure",
    externalservices: "externalServices",
    nonit: "nonIT",
};

export const ITEM_CATEGORY_KEYS = [
    ...new Set(Object.values(ITEM_CATEGORY_BY_NORMALIZED_NAME)),
    "unclassified",
];

/**
 * Category key of an impact. Cloud and AI services always belong to external services;
 * known categories are normalized to a translation key, unknown custom categories keep
 * their raw name.
 */
export function getItemCategoryKey(impact: Impact): string {
    if (impact.sunburstServiceType) return "externalServices";
    const raw = impact.itemCategory?.trim();
    if (!raw) return "unclassified";
    return (
        ITEM_CATEGORY_BY_NORMALIZED_NAME[raw.toLowerCase().replaceAll(/[^a-z]/g, "")] ??
        raw
    );
}
