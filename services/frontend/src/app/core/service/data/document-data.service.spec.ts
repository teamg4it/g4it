import {
    HttpClientTestingModule,
    HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Constants } from "src/constants";
import { DocumentDataService } from "./document-data.service";

describe("DocumentDataService", () => {
    let service: DocumentDataService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [DocumentDataService],
        });

        service = TestBed.inject(DocumentDataService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it("requests the English declaration document as a blob", () => {
        const expectedBlob = new Blob(["pdf-content"], { type: "application/pdf" });

        service.getDeclarationDocument("rgesn-en").subscribe((blob) => {
            expect(blob).toEqual(expectedBlob);
        });

        const req = httpMock.expectOne(
            `${Constants.ENDPOINTS.documents}/declarations/rgesn-en`,
        );
        expect(req.request.method).toBe("GET");
        expect(req.request.responseType).toBe("blob");
        expect(req.request.headers.get("Accept")).toBe("application/pdf");
        req.flush(expectedBlob);
    });

    it("requests the French declaration document as a blob", () => {
        const expectedBlob = new Blob(["pdf-content"], { type: "application/pdf" });

        service.getDeclarationDocument("rgesn-fr").subscribe((blob) => {
            expect(blob).toEqual(expectedBlob);
        });

        const req = httpMock.expectOne(
            `${Constants.ENDPOINTS.documents}/declarations/rgesn-fr`,
        );
        req.flush(expectedBlob);
    });

    it("propagates an error when the backend rejects the request", () => {
        let receivedError: unknown;

        service.getDeclarationDocument("rgesn-en").subscribe({
            error: (err) => (receivedError = err),
        });

        const req = httpMock.expectOne(
            `${Constants.ENDPOINTS.documents}/declarations/rgesn-en`,
        );
        req.flush(null, { status: 401, statusText: "Unauthorized" });

        expect(receivedError).toBeTruthy();
    });
});
