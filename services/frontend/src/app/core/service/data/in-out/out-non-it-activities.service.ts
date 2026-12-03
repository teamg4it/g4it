import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { OutNonItActivityRest } from "src/app/core/interfaces/output.interface";
import { Constants } from "src/constants";

@Injectable({
    providedIn: "root",
})
export class OutNonItActivitiesService {
    private readonly API = "non-it-activities";

    constructor(private readonly http: HttpClient) {}

    getByInventory(inventoryId: number): Observable<OutNonItActivityRest[]> {
        return this.http.get<OutNonItActivityRest[]>(
            `${Constants.ENDPOINTS.inventories}/${inventoryId}/outputs/${this.API}`,
        );
    }
}
