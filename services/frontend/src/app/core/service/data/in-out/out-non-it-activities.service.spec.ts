import {
    HttpClientTestingModule,
    HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { OutNonItActivityRest } from "src/app/core/interfaces/output.interface";
import { Constants } from "src/constants";
import { OutNonItActivitiesService } from "./out-non-it-activities.service";

describe("OutNonItActivitiesService", () => {
    let service: OutNonItActivitiesService;
    let httpMock: HttpTestingController;

    const activity: OutNonItActivityRest = {
        name: "Business trip",
        criterion: "climate-change",
        reference: "plane-ref",
        itemType: "Plane",
        itemCategory: "Non_IT",
        statusIndicator: "OK",
        quantity: 2,
        unitImpact: 12.5,
        peopleEqImpact: 0.3,
        unit: "kgCO2eq",
    };

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [OutNonItActivitiesService],
        });
        service = TestBed.inject(OutNonItActivitiesService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it("should retrieve the non-IT activities of an inventory", () => {
        service.getByInventory(12).subscribe((activities) => {
            expect(activities).toEqual([activity]);
        });

        const req = httpMock.expectOne(
            `${Constants.ENDPOINTS.inventories}/12/outputs/non-it-activities`,
        );
        expect(req.request.method).toBe("GET");
        req.flush([activity]);
    });

    it("should propagate HTTP errors", () => {
        let status: number | undefined;

        service.getByInventory(404).subscribe({
            error: (error) => (status = error.status),
        });

        httpMock
            .expectOne(`${Constants.ENDPOINTS.inventories}/404/outputs/non-it-activities`)
            .flush("not found", { status: 404, statusText: "Not Found" });

        expect(status).toBe(404);
    });
});
