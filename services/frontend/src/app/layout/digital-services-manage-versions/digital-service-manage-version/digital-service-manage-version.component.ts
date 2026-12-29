import { Component, DestroyRef, inject, OnInit } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { TranslateService } from "@ngx-translate/core";
import { lastValueFrom } from "rxjs";
import { DigitalService } from "src/app/core/interfaces/digital-service.interfaces";
import { DigitalServicesDataService } from "src/app/core/service/data/digital-services-data.service";
import { PageTitleService } from "../../common/page-title.service";
import { DigitalServicesFootprintHeaderComponent } from "../../digital-services-footprint/digital-services-footprint-header/digital-services-footprint-header.component";
import { DigitalServiceManageVersionTableComponent } from "./digital-service-manage-version-table/digital-service-manage-version-table.component";

@Component({
    selector: "app-digital-service-manage-version",
    templateUrl: "./digital-service-manage-version.component.html",
    standalone: true,
    imports: [
        DigitalServicesFootprintHeaderComponent,
        DigitalServiceManageVersionTableComponent,
    ],
})
export class DigitalServiceManageVersionComponent implements OnInit {
    digitalService: DigitalService = {} as DigitalService;
    private readonly digitalServicesDataService = inject(DigitalServicesDataService);
    private readonly route = inject(ActivatedRoute);
    private readonly pageTitle = inject(PageTitleService);
    private readonly translate = inject(TranslateService);
    private readonly destroyRef = inject(DestroyRef);

    ngOnInit(): void {
        void this.getDigitalService();
        this.translate.onLangChange
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.updatePageTitle());
    }

    async getDigitalService(): Promise<void> {
        const uid = this.route.snapshot.paramMap.get("digitalServiceVersionId") ?? "";
        this.digitalService = await lastValueFrom(
            this.digitalServicesDataService.get(uid),
        );
        this.updatePageTitle();
    }

    private updatePageTitle(): void {
        if (!this.digitalService?.name) return;
        this.pageTitle.setTranslatedTitle(
            "digital-services.version.versions-management-title",
            [this.digitalService.name],
        );
    }
}
