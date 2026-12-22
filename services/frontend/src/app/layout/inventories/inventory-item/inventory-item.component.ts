/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
import { AsyncPipe, UpperCasePipe } from "@angular/common";
import {
    ChangeDetectorRef,
    Component,
    computed,
    EventEmitter,
    inject,
    input,
    Input,
    OnInit,
    Output,
} from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { AccordionModule } from "primeng/accordion";
import { ConfirmationService, MessageService } from "primeng/api";
import { Button } from "primeng/button";
import { ConfirmPopupModule } from "primeng/confirmpopup";
import { Dialog } from "primeng/dialog";
import { ProgressBarModule } from "primeng/progressbar";
import { lastValueFrom } from "rxjs";
import {
    OrganizationCriteriaRest,
    WorkspaceCriteriaRest,
} from "src/app/core/interfaces/administration.interfaces";
import {
    Inventory,
    InventoryCriteriaRest,
} from "src/app/core/interfaces/inventory.interfaces";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
import { InventoryService } from "src/app/core/service/business/inventory.service";
import { UserService } from "src/app/core/service/business/user.service";
import { EvaluationDataService } from "src/app/core/service/data/evaluation-data.service";
import { FootprintDataService } from "src/app/core/service/data/footprint-data.service";
import { shouldShowExpiryMessage } from "src/app/core/service/mapper/renew-time";
import { GlobalStoreService } from "src/app/core/store/global.store";
import * as TimeUtils from "src/app/core/utils/time";
import { Constants } from "src/constants";
import { environment } from "src/environments/environment";
import { MonthYearPipe } from "../../../core/pipes/monthyear.pipe";
import { CriteriaPopupComponent } from "../../common/criteria-popup/criteria-popup.component";
import { BatchStatusComponent } from "../batch-status/batch-status.component";
import { EquipmentsCardComponent } from "../equipments-card/equipments-card.component";

@Component({
    selector: "app-inventory-item",
    templateUrl: "./inventory-item.component.html",
    styleUrl: "./inventory-item.component.scss",
    providers: [ConfirmationService, MessageService],
    standalone: true,
    imports: [
        AccordionModule,
        Button,
        EquipmentsCardComponent,
        BatchStatusComponent,
        ProgressBarModule,
        ConfirmPopupModule,
        CriteriaPopupComponent,
        MonthYearPipe,
        AsyncPipe,
        UpperCasePipe,
        TranslatePipe,
        Dialog,
    ],
})
export class InventoryItemComponent implements OnInit {
    private readonly global = inject(GlobalStoreService);
    private readonly cdr = inject(ChangeDetectorRef);

    inventory = input<Inventory>({} as Inventory);
    @Input() open: boolean = false;
    @Output() reloadInventoriesAndLoop: EventEmitter<number> = new EventEmitter();
    @Output() reloadInventoryAndLoop: EventEmitter<number> = new EventEmitter();
    @Output() openSidebarForUploadInventory: EventEmitter<number> = new EventEmitter();
    @Output() openSidebarForNote: EventEmitter<number> = new EventEmitter();
    @Output() openTab: EventEmitter<number> = new EventEmitter();
    @Output() closeTab: EventEmitter<number> = new EventEmitter();
    @Output() saveInventory = new EventEmitter<InventoryCriteriaRest>();
    @Output() renewInventoryId = new EventEmitter<number>();
    isInfoVisible = false;

    showExpiryMessage = computed(() =>
        shouldShowExpiryMessage(this.inventory().expiryDate ?? ""),
    );

    equipmentLimitExceed = computed(
        () =>
            (this.inventory().outVirtualCount ?? 0) >
                Number(environment.equipmentMaxLimit) ||
            (this.inventory().outAiCount ?? 0) > Number(environment.equipmentMaxLimit) ||
            (this.inventory().outNonItCount ?? 0) > Number(environment.equipmentMaxLimit),
    );
    applicationLimitExceed = computed(
        () =>
            (this.inventory().outApplicationCount ?? 0) >
            Number(environment.applicationMaxLimit),
    );
    batchStatusMapping: any = Constants.EVALUATION_BATCH_STATUS_MAPPING;
    displayPopup = false;
    selectedCriteria: string[] = [];
    organization: OrganizationCriteriaRest = { criteria: [] };
    workspace: WorkspaceCriteriaRest = {
        organizationId: 0,
        name: "",
        status: "",
        dataRetentionDays: 0,
        criteriaIs: [],
        criteriaDs: [],
    };

    currentOrganization: Organization = {} as Organization;
    selectedWorkspace: Workspace = {} as Workspace;

    taskLoading = computed(
        () => this.inventory()?.tasks?.filter((t) => t?.type === "LOADING") ?? [],
    );
    taskEvaluating = computed(
        () => this.inventory()?.tasks?.filter((t) => t?.type === "EVALUATING") ?? [],
    );

    constructor(
        private readonly inventoryService: InventoryService,
        private readonly evaluationService: EvaluationDataService,
        private readonly footprintService: FootprintDataService,
        public router: Router,
        private readonly confirmationService: ConfirmationService,
        private readonly translate: TranslateService,
        private readonly route: ActivatedRoute,
        public userService: UserService,
    ) {}

    ngOnInit() {
        this.userService.currentOrganization$.subscribe((organization) => {
            this.currentOrganization = organization;
            this.organization.criteria = organization.criteria!;
        });
        this.userService.currentWorkspace$.subscribe((workspace) => {
            this.selectedWorkspace = workspace;
            this.workspace.organizationId = workspace.organizationId!;
            this.workspace.name = workspace.name;
            this.workspace.status = workspace.status;
            this.workspace.dataRetentionDays = workspace.dataRetentionDays!;
            this.workspace.criteriaIs = workspace.criteriaIs!;
            this.workspace.criteriaDs = workspace.criteriaDs!;
        });
    }

    isTaskRunning() {
        if (!this.inventory().lastTaskEvaluating) return false;
        return Constants.EVALUATION_BATCH_RUNNING_STATUSES.includes(
            this.inventory()?.lastTaskEvaluating?.status!,
        );
    }

    showEquipment = () => {
        return (
            this.inventory().lastTaskEvaluating &&
            (this.inventory().physicalEquipmentCount > 0 ||
                this.inventory().virtualEquipmentCount > 0 ||
                (this.inventory().aiServiceCount ?? 0) > 0 ||
                (this.inventory().nonItActivityCount ?? 0) > 0 ||
                (this.inventory().cloudServiceCount ?? 0) > 0)
        );
    };

    showApplication = () => {
        return (
            this.inventory().lastTaskEvaluating && this.inventory().applicationCount > 0
        );
    };

    confirmDelete(event: Event) {
        this.confirmationService.confirm({
            target: event.target as EventTarget,
            acceptLabel: this.translate.instant("common.yes"),
            rejectLabel: this.translate.instant("common.no"),
            message: `${this.translate.instant("inventories.popup.delete-question")} ${
                this.inventory().name
            } ?
            ${this.translate.instant("inventories.popup.delete-text")}`,
            icon: "pi pi-exclamation-triangle",
            accept: async () => {
                this.global.setLoading(true);
                await lastValueFrom(
                    this.footprintService.deleteIndicators(this.inventory().id),
                );
                await lastValueFrom(
                    this.inventoryService.deleteInventory(this.inventory().id),
                );
                this.reloadInventoriesAndLoop.emit();
                this.global.setLoading(false);
            },
        });
    }

    redirectFootprint(redirectTo: string): void {
        if (!this.inventory().lastTaskEvaluating) return;

        const defaultCriteria = Object.keys(this.global?.criteriaList())?.slice(0, 5);
        const criteria = this.inventory().lastTaskEvaluating?.criteria ?? defaultCriteria;
        const isSingleCriteria = criteria.length === 1;
        const criteriaUri = isSingleCriteria ? criteria[0] : Constants.MUTLI_CRITERIA;

        let uri: string | undefined;

        switch (redirectTo) {
            case "equipment":
                if (
                    this.inventory().physicalEquipmentCount > 0 ||
                    this.inventory().virtualEquipmentCount > 0 ||
                    (this.inventory().aiServiceCount ?? 0) > 0 ||
                    (this.inventory().nonItActivityCount ?? 0) > 0 ||
                    (this.inventory().cloudServiceCount ?? 0) > 0
                ) {
                    uri = criteriaUri;
                }
                break;
            case "application":
                if (this.inventory().applicationCount > 0) {
                    uri = `application/${criteriaUri}`;
                }
                break;
        }

        if (uri === undefined) return;

        void this.router.navigate([`${this.inventory().id}/footprint/${uri}`], {
            relativeTo: this.route,
        });
    }

    launchEstimate(event: Event) {
        this.confirmationService.confirm({
            target: event.target as EventTarget,
            acceptLabel: this.translate.instant("common.yes"),
            rejectLabel: this.translate.instant("common.no"),
            message: this.translate.instant("inventories.popup.estimate"),
            icon: "pi pi-exclamation-triangle",
            accept: async () => {
                await lastValueFrom(
                    this.evaluationService.launchEvaluating(this.inventory().id),
                );

                await TimeUtils.delay(500);
                this.reloadInventoryAndLoop.emit(this.inventory().id);
            },
        });
    }

    isEstimationDisabled() {
        // If there is no physical equipement, no virtual equipment, no AI service and no non-IT activity, disable button
        if (
            this.inventory().physicalEquipmentCount <= 0 &&
            this.inventory().virtualEquipmentCount <= 0 &&
            (this.inventory().aiServiceCount ?? 0) <= 0 &&
            (this.inventory().nonItActivityCount ?? 0) <= 0 &&
            (this.inventory().cloudServiceCount ?? 0) <= 0
        )
            return true;

        // If there is already an loading running
        if (this.inventory().lastTaskLoading) {
            if (
                Constants.EVALUATION_BATCH_RUNNING_STATUSES.includes(
                    this.inventory().lastTaskLoading?.status!,
                )
            )
                return true;
        }

        // If there is already an evaluation running
        if (this.inventory().lastTaskEvaluating) {
            if (
                Constants.EVALUATION_BATCH_RUNNING_STATUSES.includes(
                    this.inventory().lastTaskEvaluating?.status!,
                )
            )
                return true;
        }

        // Else enable button
        return false;
    }

    openSidebarUploadFile() {
        this.openSidebarForUploadInventory.emit(this.inventory().id);
    }

    openSidebarNote() {
        this.openSidebarForNote.emit(this.inventory().id);
    }

    onSelectedChange(id: number, event: any) {
        if (event === undefined) return;
        if (event === true) {
            this.openTab.emit(id);
        } else {
            this.closeTab.emit(id);
        }
    }

    trackByFn(index: any) {
        return index;
    }

    displayPopupFct() {
        const defaultCriteria = Object.keys(this.global.criteriaList()).slice(0, 5);
        const inventoryCriteria = this.inventory()?.criteria;

        if (inventoryCriteria?.length) {
            this.selectedCriteria = inventoryCriteria;
        } else {
            this.selectedCriteria =
                this.workspace?.criteriaIs ??
                this.organization?.criteria ??
                defaultCriteria;
        }
        this.displayPopup = true;
    }

    renewService(inventory: any) {
        this.renewInventoryId.emit(inventory.id);
    }

    composeEmail() {
        globalThis.location.href = this.userService.composeEmail(
            this.currentOrganization,
            this.selectedWorkspace,
        );
    }
}
