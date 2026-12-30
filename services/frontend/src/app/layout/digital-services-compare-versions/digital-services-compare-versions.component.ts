import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslateService } from "@ngx-translate/core";
import { ScrollPanelModule } from "primeng/scrollpanel";
import { lastValueFrom } from "rxjs";
import { CompareVersion } from "src/app/core/interfaces/digital-service-version.interface";
import {
    DigitalService,
    DigitalServiceFootprint,
    GraphDescriptionContent,
} from "src/app/core/interfaces/digital-service.interfaces";
import { DecimalsPipe } from "src/app/core/pipes/decimal.pipe";
import { IntegerPipe } from "src/app/core/pipes/integer.pipe";
import { DigitalServiceVersionDataService } from "src/app/core/service/data/digital-service-version-data-service";
import { DigitalServicesDataService } from "src/app/core/service/data/digital-services-data.service";
import { convertToGlobalVision } from "src/app/core/service/mapper/digital-service";
import { PageTitleService } from "../common/page-title.service";
import { GraphDescriptionComponent } from "../digital-services-footprint/digital-services-footprint-dashboard/graph-description/graph-description.component";
import { PieChartComponent } from "../digital-services-footprint/digital-services-footprint-dashboard/pie-chart/pie-chart.component";
import { RadialChartComponent } from "../digital-services-footprint/digital-services-footprint-dashboard/radial-chart/radial-chart.component";
import { DigitalServicesFootprintHeaderComponent } from "../digital-services-footprint/digital-services-footprint-header/digital-services-footprint-header.component";

@Component({
    selector: "app-digital-services-compare-versions",
    templateUrl: "./digital-services-compare-versions.component.html",
    styleUrl: "./digital-services-compare-versions.component.scss",
    standalone: true,
    imports: [
        DigitalServicesFootprintHeaderComponent,
        ScrollPanelModule,
        RouterLink,
        RadialChartComponent,
        PieChartComponent,
        GraphDescriptionComponent,
    ],
})
export class DigitalServicesCompareVersionsComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly integerPipe = inject(IntegerPipe);
    protected readonly decimalsPipe = inject(DecimalsPipe);
    version1Id: string = "";
    version2Id: string = "";
    globalVisionChartData: DigitalServiceFootprint[] | undefined;
    versionIdNames: { versionName: string; versionId: string }[] = [];

    compareApi: CompareVersion[] = [];
    uniqueCriteria: string[] = [];
    transformedVersionDataObj: any = {};
    maxSipUnitValue = 0;
    tableBody: any = signal([]);

    private readonly translate = inject(TranslateService);
    private readonly pageTitle = inject(PageTitleService);
    digitalService: DigitalService = {} as DigitalService;
    private readonly digitalServiceVersionDataService = inject(
        DigitalServiceVersionDataService,
    );
    private readonly digitalServicesDataService = inject(DigitalServicesDataService);
    ngOnInit(): void {
        this.translate.onLangChange
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.updatePageTitle());
        this.route.queryParams.subscribe((params) => {
            this.version1Id = params["version1"];
            this.version2Id = params["version2"];
            // Load and compare the versions using these IDs
            this.digitalServiceVersionDataService
                .compareVersions(this.version1Id, this.version2Id)
                .subscribe((versions) => {
                    this.compareApi = versions;
                    this.transformVersionData();
                    this.updatePageTitle();
                });
        });

        void this.getDigitalService();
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

        const versionNames = this.compareApi
            .map((version) => version.versionName)
            .filter((versionName): versionName is string => !!versionName);
        this.pageTitle.setTranslatedTitle(
            "digital-services.version.comparison-of-two-versions-title",
            [this.digitalService.name],
            versionNames,
        );
    }

    transformVersionData(): void {
        this.enhanceVersionsWithChartData();
        const twoCriteriaCalculated = this.hasTwoCriteriaCalculated();
        const maxUnitValue = this.processAllVersions(twoCriteriaCalculated);

        if (maxUnitValue) {
            this.maxSipUnitValue = this.roundSmallNumber(maxUnitValue);
        }
        this.getTableDescription();
    }

    private enhanceVersionsWithChartData(): void {
        this.compareApi = this.compareApi.map((version) => ({
            ...version,
            convertToChartData: convertToGlobalVision(
                version.physicalEquipment,
                version.virtualEquipment,
                version.aiService,
            ),
        }));
    }

    private hasTwoCriteriaCalculated(): boolean {
        return (
            (this.compareApi[0]?.convertToChartData?.[0]?.impacts?.length ?? 0) > 1 &&
            (this.compareApi[1]?.convertToChartData?.[0]?.impacts?.length ?? 0) > 1
        );
    }

    private processAllVersions(twoCriteriaCalculated: boolean): number {
        let maxUnitValue = 0;

        for (const version of this.compareApi) {
            this.ensureVersionBucket(version.versionName);
            maxUnitValue = this.processVersionChartData(
                version,
                twoCriteriaCalculated,
                maxUnitValue,
            );
        }

        return maxUnitValue;
    }

    private ensureVersionBucket(versionName: string): void {
        if (!this.transformedVersionDataObj[versionName]) {
            this.transformedVersionDataObj[versionName] = {};
        }
    }

    private processVersionChartData(
        version: CompareVersion,
        twoCriteriaCalculated: boolean,
        maxUnitValue: number,
    ): number {
        for (const chartData of version.convertToChartData ?? []) {
            for (const impact of chartData.impacts ?? []) {
                maxUnitValue = this.processImpact(
                    version.versionName,
                    impact,
                    twoCriteriaCalculated,
                    maxUnitValue,
                );
            }
        }
        return maxUnitValue;
    }

    private processImpact(
        versionName: string,
        impact: any,
        twoCriteriaCalculated: boolean,
        maxUnitValue: number,
    ): number {
        const existing = this.transformedVersionDataObj[versionName][impact.criteria];

        if (existing) {
            return this.updateExistingCriteria(
                existing,
                impact,
                twoCriteriaCalculated,
                maxUnitValue,
            );
        } else {
            return this.createNewCriteria(
                versionName,
                impact,
                twoCriteriaCalculated,
                maxUnitValue,
            );
        }
    }

    private updateExistingCriteria(
        existing: any,
        impact: any,
        twoCriteriaCalculated: boolean,
        maxUnitValue: number,
    ): number {
        existing.unitValue += impact.unitValue;
        existing.sipValue += impact.sipValue;
        existing.unit = this.translate.instant(
            `criteria.${impact.criteria.toLowerCase()}.unite`,
        );

        if (existing?.sipValue > maxUnitValue && twoCriteriaCalculated) {
            return existing.sipValue;
        }
        return maxUnitValue;
    }

    private createNewCriteria(
        versionName: string,
        impact: any,
        twoCriteriaCalculated: boolean,
        maxUnitValue: number,
    ): number {
        this.transformedVersionDataObj[versionName][impact.criteria] = {
            unitValue: impact.unitValue,
            sipValue: impact.sipValue,
            unit: this.translate.instant(
                `criteria.${impact.criteria.toLowerCase()}.unite`,
            ),
        };

        if (impact?.sipValue > maxUnitValue && twoCriteriaCalculated) {
            return impact.sipValue;
        }
        return maxUnitValue;
    }

    roundSmallNumber(value: number): number {
        if (value >= 1) return Math.ceil(value); // no change
        return Number(value.toPrecision(2));
    }

    getContentText(): GraphDescriptionContent {
        const versionName = Object.keys(this.transformedVersionDataObj);
        if (versionName.length < 2) {
            return { description: "", scale: "", textDescription: "" };
        }
        return {
            description: this.translate.instant(
                `digital-services.comparison.description`,
                {
                    version1Name: versionName[0],
                    version2Name: versionName[1],
                    impactsV1: Object.keys(this.transformedVersionDataObj[versionName[0]])
                        .map((key) =>
                            this.translate.instant(`criteria.${key.toLowerCase()}.title`),
                        )
                        .join(", "),
                    impactsV2: Object.keys(this.transformedVersionDataObj[versionName[1]])
                        .map((key) =>
                            this.translate.instant(`criteria.${key.toLowerCase()}.title`),
                        )
                        .join(", "),
                },
            ),
            scale: this.translate.instant(`digital-services.comparison.scale`),
            textDescription: this.translate.instant(
                `digital-services.comparison.text-description`,
            ),
        };
    }

    getTableDescription(): void {
        const versionData = this.transformedVersionDataObj;

        // 1️⃣ Get all version names
        const versionNames = Object.keys(versionData);
        this.versionIdNames = versionNames.map((v) => ({
            versionName: v,
            versionId: this.compareApi.find(
                (c) => c.versionName.trim().toLowerCase() === v.trim().toLowerCase(),
            )!.versionId,
        }));

        // 2️⃣ Get all unique criteria across all versions
        const allCriteria = new Set<string>();

        for (const v of versionNames) {
            const criteria = Object.keys(versionData[v]);
            criteria.sort((a, b) => a.localeCompare(b));
            for (const c of criteria) {
                allCriteria.add(c);
            }
        }

        const criteriaList = [...allCriteria];

        let trs: any[] = [];

        // 4️⃣ Build rows for each criteria
        for (const criteriaKey of criteriaList) {
            let tds = [];
            const translationKey = criteriaKey.toLowerCase();

            const criteriaTitle = this.translate.instant(
                `criteria.${translationKey}.title`,
            );
            tds.push(criteriaTitle);

            // 5️⃣ Add column for each version
            for (const version of versionNames) {
                const entry = versionData[version]?.[criteriaKey];

                const unitValue = entry?.unitValue ?? "";
                const sipValue = entry?.sipValue ?? "";
                const unit = entry?.unit ?? "";

                if (unitValue === "" && sipValue === "") {
                    tds.push(
                        this.translate.instant("digital-services.version.not-calculated"),
                    );
                } else {
                    tds.push(`${this.decimalsPipe.transform(unitValue)}
                        <span >${unit}</span>
                        (${this.integerPipe.transform(sipValue)}
                        ${this.translate.instant("common.peopleeq-full")})`);
                }
            }

            trs.push(tds);
        }

        this.tableBody.set(trs);
    }
}
