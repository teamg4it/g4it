import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import {
    HttpTestingController,
    provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Constants } from "src/constants";
import { environment } from "src/environments/environment";
import { keycloak } from "../service/business/custom-auth.service";
import { UserService } from "../service/business/user.service";
import { apiInterceptor } from "./api-request.interceptor";

describe("apiInterceptor - documents endpoint", () => {
    let httpClient: HttpClient;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([apiInterceptor])),
                provideHttpClientTesting(),
                { provide: UserService, useValue: {} },
            ],
        });

        httpClient = TestBed.inject(HttpClient);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        keycloak.token = undefined;
    });

    it("prefixes the request with the API base URL without adding organization/workspace segments", () => {
        httpClient
            .get(`${Constants.ENDPOINTS.documents}/declarations/rgesn-en`)
            .subscribe();

        const req = httpMock.expectOne(
            `${environment.apiBaseUrl}/${Constants.ENDPOINTS.documents}/declarations/rgesn-en`,
        );

        expect(req.request.url).not.toContain("organizations");
        expect(req.request.url).not.toContain("workspaces");
        req.flush({});
    });

    it("attaches the bearer token when Keycloak is enabled and a token is present", () => {
        keycloak.token = "fake-token";

        httpClient
            .get(`${Constants.ENDPOINTS.documents}/declarations/rgesn-en`)
            .subscribe();

        const req = httpMock.expectOne(
            `${environment.apiBaseUrl}/${Constants.ENDPOINTS.documents}/declarations/rgesn-en`,
        );

        if (environment.keycloak.enabled === "true") {
            expect(req.request.headers.get("Authorization")).toBe("Bearer fake-token");
        }
        req.flush({});
    });
});
