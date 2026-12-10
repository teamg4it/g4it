import { Impact } from "../interfaces/footprint.interface";
import { ITEM_CATEGORY_KEYS, getItemCategoryKey } from "./item-category";

describe("item-category", () => {
    const key = (partial: Partial<Impact>) => getItemCategoryKey(partial as Impact);

    it("should classify cloud and AI services as external services", () => {
        expect(key({ sunburstServiceType: "ai", itemCategory: "DEVICES" })).toBe(
            "externalServices",
        );
    });

    it("should normalize known categories ignoring case and separators", () => {
        expect(key({ itemCategory: "Devices" })).toBe("devices");
        expect(key({ itemCategory: "INFRASTRUCTURE" })).toBe("infrastructure");
        expect(key({ itemCategory: "External Services" })).toBe("externalServices");
        expect(key({ itemCategory: "Non_IT" })).toBe("nonIT");
    });

    it("should return unclassified when the category is empty", () => {
        expect(key({ itemCategory: "  " })).toBe("unclassified");
        expect(key({})).toBe("unclassified");
    });

    it("should keep unknown categories as is", () => {
        expect(key({ itemCategory: " Custom Cat " })).toBe("Custom Cat");
    });

    it("should expose the known category keys", () => {
        expect(ITEM_CATEGORY_KEYS).toEqual([
            "devices",
            "infrastructure",
            "externalServices",
            "nonIT",
            "unclassified",
        ]);
    });
});
