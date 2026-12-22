import {
    HttpClientTestingModule,
    HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Constants } from "src/constants";
import { InAiServicesService } from "./in-ai-services.service";

describe("InAiServicesService", () => {
    let service: InAiServicesService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
        service = TestBed.inject(InAiServicesService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => httpMock.verify());

    it("should get the input AI services of an inventory", () => {
        const aiServices = [
            { serviceName: "chat", provider: "openai", outputTokens: 10 },
        ];

        service.getByInventory(7).subscribe((res) => expect(res).toEqual(aiServices));

        const req = httpMock.expectOne(
            `${Constants.ENDPOINTS.inventories}/7/inputs/ai-services`,
        );
        expect(req.request.method).toBe("GET");
        req.flush(aiServices);
    });
});
