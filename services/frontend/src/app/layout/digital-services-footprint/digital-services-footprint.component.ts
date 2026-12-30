/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
import {
    AfterViewInit,
    ChangeDetectorRef,
    Component,
    DestroyRef,
    ElementRef,
    inject,
    OnDestroy,
    OnInit,
    signal,
    ViewChild,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { MenuItem } from "primeng/api";
import { MenubarModule } from "primeng/menubar";
import { ScrollPanel, ScrollPanelModule } from "primeng/scrollpanel";
import { SelectModule } from "primeng/select";
import { filter, firstValueFrom, lastValueFrom } from "rxjs";
import { sortByProperty } from "sort-by-property";
import { DigitalService } from "src/app/core/interfaces/digital-service.interfaces";
import { InPhysicalEquipmentRest } from "src/app/core/interfaces/input.interface";
import { DigitalServiceBusinessService } from "src/app/core/service/business/digital-services.service";
import { DigitalServicesDataService } from "src/app/core/service/data/digital-services-data.service";
import { InDatacentersService } from "src/app/core/service/data/in-out/in-datacenters.service";
import { DigitalServiceStoreService } from "src/app/core/store/digital-service.store";
import { GlobalStoreService } from "src/app/core/store/global.store";
import { PageTitleService } from "../common/page-title.service";
import { DigitalServicesFootprintFooterComponent } from "./digital-services-footprint-footer/digital-services-footprint-footer.component";
import { DigitalServicesFootprintHeaderComponent } from "./digital-services-footprint-header/digital-services-footprint-header.component";
@Component({
    selector: "app-digital-services-footprint",
    templateUrl: "./digital-services-footprint.component.html",
    standalone: true,
    imports: [
        DigitalServicesFootprintHeaderComponent,
        MenubarModule,
        SelectModule,
        FormsModule,
        ScrollPanelModule,
        RouterOutlet,
        DigitalServicesFootprintFooterComponent,
        TranslatePipe,
    ],
})
export class DigitalServicesFootprintComponent
    implements OnInit, AfterViewInit, OnDestroy {
    private readonly global = inject(GlobalStoreService);
    private readonly digitalServiceStore = inject(DigitalServiceStoreService);
    private readonly inDatacentersService = inject(InDatacentersService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    selectedTab: any;

    digitalService: DigitalService = {} as DigitalService;
    inPhysicalEquipments: InPhysicalEquipmentRest[] = [];
    isEcoMindAi: boolean = false;
    tabItems: MenuItem[] | undefined;
    dsvUid = "";

    @ViewChild("footprintHeader", { read: ElementRef }) headerRef!: ElementRef;
    @ViewChild("footprintFooter", { read: ElementRef }) footerRef!: ElementRef;
    headerHeight = 0;
    footerHeight = 0;
    @ViewChild("scrollPanel") scrollPanel!: ScrollPanel;
    isMobile = signal(false);
    constructor(
        private readonly digitalServicesData: DigitalServicesDataService,
        private readonly digitalBusinessService: DigitalServiceBusinessService,
        private readonly route: ActivatedRoute,
        private readonly translate: TranslateService,
        private readonly cdr: ChangeDetectorRef,
        private readonly pageTitle: PageTitleService,
    ) { }

    ngOnInit(): void {
        this.route.paramMap.subscribe((params) => {
            this.dsvUid = params.get("digitalServiceVersionId") ?? "";
            void this.asyncInit(this.dsvUid);
        });
        this.router.events
            .pipe(
                filter((event) => event instanceof NavigationEnd),
                takeUntilDestroyed(this.destroyRef),
            )
            .subscribe(() => this.updatePageTitle());
        this.translate.onLangChange
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.updatePageTitle());
    }
    private async asyncInit(uid: string) {
        this.setMobileView();
        this.global.setLoading(true);

        const digitalService = await lastValueFrom(this.digitalServicesData.get(uid));
        // If the digital service is not found, 404 is catched by the interceptor.
        // Therefore we can continue without those verifications.
        this.digitalService = digitalService;
        // Retrieving the isAi parameter from the URL

        this.isEcoMindAi = this.digitalService.isAi ?? false;
        this.updateTabItems();
        if (this.isMobile()) {
            this.setSelectedTabFromRoute();
        }

        this.digitalServiceStore.setDigitalService(this.digitalService);
        this.updatePageTitle();
        if (!this.isEcoMindAi) {
            await this.digitalServiceStore.initInPhysicalEquipments(uid);
            await this.digitalServiceStore.initInVirtualEquipments(uid);

            let inDatacenters = await firstValueFrom(this.inDatacentersService.get(uid));
            if (inDatacenters.length === 0) {
                await firstValueFrom(
                    this.inDatacentersService.create({
                        location: "France",
                        name: "Default DC",
                        pue: 1.5,
                        digitalServiceUid: uid,
                    }),
                );
                inDatacenters = await firstValueFrom(this.inDatacentersService.get(uid));
            }

            this.digitalServiceStore.setInDatacenters(inDatacenters);
            const referentials = await firstValueFrom(
                this.digitalServicesData.getNetworkReferential(),
            );
            this.digitalServiceStore.setNetworkTypes(referentials);

            const terminalReferentials = await firstValueFrom(
                this.digitalServicesData.getDeviceReferential(),
            );
            this.digitalServiceStore.setTerminalDeviceTypes(terminalReferentials);

            const serverHostRefCompute = await firstValueFrom(
                this.digitalServicesData.getHostServerReferential("Compute"),
            );
            const serverHostRefStorage = await firstValueFrom(
                this.digitalServicesData.getHostServerReferential("Storage"),
            );
            const serverHostRefAi = await firstValueFrom(
                this.digitalServicesData.getHostServerReferential("AI"),
            );
            const shortCuts = [
                ...serverHostRefCompute.filter((item) =>
                    item.value.startsWith("Server "),
                ),
                ...serverHostRefStorage.filter((item) =>
                    item.value.startsWith("Server "),
                ),
            ].toSorted(sortByProperty("value", "desc"));

            const sortedServerHostRefAi = serverHostRefAi.toSorted(
                sortByProperty("value", "asc"),
            );

            this.digitalServiceStore.setServerTypes([
                ...shortCuts,
                ...serverHostRefCompute
                    .filter((item) => !item.value.startsWith("Server "))
                    .toSorted(sortByProperty("value", "asc")),
                ...serverHostRefStorage
                    .filter((item) => !item.value.startsWith("Server "))
                    .toSorted(sortByProperty("value", "asc")),
                ...sortedServerHostRefAi,
            ]);
        }
        this.global.setLoading(false);

        await this.digitalBusinessService.initCountryMap();
    }

    ngAfterViewInit() {
        this.updateHeights();
        window.addEventListener("resize", () => this.updateHeights());
    }

    ngOnDestroy() {
        window.removeEventListener("resize", () => this.updateHeights());
        this.digitalServiceStore.setEnableCalcul(false);
        this.digitalServiceStore.setEcoMindEnableCalcul(false);
    }

    onTabChange(tab: any) {
        if (tab?.routerLink) {
            void this.router.navigate([tab.routerLink], { relativeTo: this.route });
        }
    }

    updateHeights = () => {
        this.headerHeight = this.headerRef?.nativeElement.offsetHeight;
        this.footerHeight = this.footerRef?.nativeElement.offsetHeight;
        this.cdr.detectChanges();
        this.scrollPanel?.refresh();
    };

    private setMobileView(): void {
        this.isMobile.set(window.innerWidth < 560);
        window.addEventListener("resize", () => {
            this.isMobile.set(window.innerWidth < 560);
        });
    }

    onMenuTabChange(event: any) {
        this.selectedTab = event;
    }

    private setSelectedTabFromRoute() {
        if (!this.tabItems) return;
        // Find the tab whose routerLink matches the last segment of the current route
        const currentSegment = this.route.snapshot.firstChild?.routeConfig?.path;
        this.selectedTab =
            this.tabItems.find((tab) => tab.routerLink === currentSegment) ||
            this.tabItems[0];
    }

    updateTabItems() {
        if (this.isEcoMindAi) {
            this.tabItems = [
                {
                    label: this.translate.instant(
                        "digital-services.visualize-parameters",
                    ),
                    routerLink: "ecomind-parameters",
                    id: "ecomind-parameters",
                },
                {
                    label: this.translate.instant("digital-services.visualize-results"),
                    routerLink: "dashboard",
                    visible: this.digitalService.lastCalculationDate !== undefined,
                    id: "visualize",
                },
            ];
        } else {
            this.tabItems = [
                {
                    label: this.translate.instant("digital-services.view-resources"),
                    routerLink: "resources",
                    id: "resources",
                },
                {
                    label: this.translate.instant("digital-services.visualize-results"),
                    routerLink: "dashboard",
                    visible: this.digitalService.lastCalculationDate !== undefined,
                    id: "visualize",
                },
            ];
        }
    }

    updateEnableCalculation() {
        setTimeout(() => {
            this.updateHeights();
        }, 0);
    }

    async updateDigitalService() {
        // digital service is already updated thanks to data binding
        this.digitalService = await lastValueFrom(
            this.digitalServicesData.update(this.digitalService),
        );

        void this.digitalServiceStore.initInPhysicalEquipments(this.dsvUid);
        void this.digitalServiceStore.initInVirtualEquipments(this.dsvUid);
        this.updateTabItems();
        this.updatePageTitle();
    }

    private updatePageTitle(): void {
        if (!this.digitalService?.name) return;

        let viewTitleKey = "digital-services.version.global-overview";
        const childPath = this.route.firstChild?.snapshot.routeConfig?.path;
        if (childPath === "resources") {
            viewTitleKey = "digital-services.view-resources";
        } else if (childPath === "ecomind-parameters") {
            viewTitleKey = "digital-services.visualize-parameters";
        }

        this.pageTitle.setTranslatedTitle(viewTitleKey, [
            this.digitalService.name,
            this.digitalService.description,
        ]);
    }
}
