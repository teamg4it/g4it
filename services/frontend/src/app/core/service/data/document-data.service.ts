import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { Constants } from "src/constants";

const endpoint = Constants.ENDPOINTS.documents;

export type DeclarationDocumentId = "rgesn-en" | "rgesn-fr";

/**
 * Fetches protected static documents (e.g. declaration PDFs) from the authenticated
 * backend endpoint. The documents are no longer served as public Angular assets.
 */
@Injectable({
    providedIn: "root",
})
export class DocumentDataService {
    constructor(private readonly http: HttpClient) {}

    getDeclarationDocument(documentId: DeclarationDocumentId): Observable<Blob> {
        return this.http.get(`${endpoint}/declarations/${documentId}`, {
            responseType: "blob",
            headers: { Accept: "application/pdf" },
        });
    }
}
