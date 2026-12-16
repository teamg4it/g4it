import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import {
    InAiServiceRest,
    InAiServiceViewRest,
} from "src/app/core/interfaces/input.interface";
import { Constants } from "src/constants";

const endpoint = Constants.ENDPOINTS.digitalServicesVersions;

@Injectable({
    providedIn: "root",
})
export class InAiServicesService {
    private readonly http = inject(HttpClient);
    private readonly API = "ai-services";
    private readonly HEADERS = new HttpHeaders({
        "content-type": "application/json",
    });

    getByInventory(inventoryId: number): Observable<InAiServiceViewRest[]> {
        return this.http.get<InAiServiceViewRest[]>(
            `${Constants.ENDPOINTS.inventories}/${inventoryId}/inputs/${this.API}`,
        );
    }

    getByDigitalServiceVersion(
        digitalServiceVersionUid: string,
    ): Observable<InAiServiceRest[]> {
        return this.http.get<InAiServiceRest[]>(
            `${endpoint}/${digitalServiceVersionUid}/inputs/${this.API}`,
        );
    }

    create(aiService: InAiServiceRest): Observable<InAiServiceRest> {
        return this.http.post<InAiServiceRest>(
            `${endpoint}/${aiService.digitalServiceVersionUid!}/inputs/${this.API}`,
            aiService,
            { headers: this.HEADERS },
        );
    }

    update(aiService: InAiServiceRest): Observable<InAiServiceRest> {
        return this.http.put<InAiServiceRest>(
            `${endpoint}/${aiService.digitalServiceVersionUid}/inputs/${this.API}/${aiService.id}`,
            aiService,
            { headers: this.HEADERS },
        );
    }

    delete(id: number, digitalServiceVersionUid: string): Observable<void> {
        return this.http.delete<void>(
            `${endpoint}/${digitalServiceVersionUid}/inputs/${this.API}/${id}`,
        );
    }
}
