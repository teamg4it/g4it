import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { InAiServiceViewRest } from "src/app/core/interfaces/input.interface";
import { Constants } from "src/constants";

@Injectable({
    providedIn: "root",
})
export class InAiServicesService {
    private readonly http = inject(HttpClient);
    private readonly API = "ai-services";

    getByInventory(inventoryId: number): Observable<InAiServiceViewRest[]> {
        return this.http.get<InAiServiceViewRest[]>(
            `${Constants.ENDPOINTS.inventories}/${inventoryId}/inputs/${this.API}`,
        );
    }
}
