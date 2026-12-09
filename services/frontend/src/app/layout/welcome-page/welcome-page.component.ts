/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
import { CommonModule } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal, ViewChild } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router, RouterModule } from "@angular/router";
import { TranslateModule } from "@ngx-translate/core";
import { Button, ButtonModule } from "primeng/button";
import { CardModule } from "primeng/card";
import { ScrollPanelModule } from "primeng/scrollpanel";
import { take } from "rxjs";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
import { UserService } from "src/app/core/service/business/user.service";
import { WorkspaceService } from "src/app/core/service/business/workspace.service";
import { environment } from "src/environments/environment";
@Component({
    selector: "app-welcome-page",
    templateUrl: "./welcome-page.component.html",
    styleUrls: ["./welcome-page.component.scss"],
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        TranslateModule,
        CardModule,
        ScrollPanelModule,
        RouterModule,
    ],
})
export class WelcomePageComponent implements OnInit {
    userName: string = "";
    userEmail: string = "";
    selectedPath: string = "";
    currentOrganization: Organization = {} as Organization;
    currentWorkspace: Workspace = {} as Workspace;
    isAllowedInventory = signal(false);
    isAllowedDigitalService: boolean = false;
    isAllowedEcoMindAi = signal(false);
    isEcoMindEnabledForCurrentOrganization = signal(false);
    isEcoMindModuleEnabled = signal(environment.isEcomindEnabled);
    isEcoMindCardVisible = computed(
        () =>
            this.isEcoMindEnabledForCurrentOrganization() && this.isEcoMindModuleEnabled(),
    );
    moduleCardColClass = computed(() =>
        this.isEcoMindCardVisible() ? "lg:col-4" : "lg:col-6",
    );

    private readonly destroyRef = inject(DestroyRef);
    public userService = inject(UserService);
    ecoDesignPercent = this.userService.ecoDesignPercent;
    @ViewChild("createWorkspaceButton")
    createWorkspaceButton?: Button;

    externalLinks = [
        {
            href: "https://github.com/G4ITTeam/g4it",
            label: "common.github-link",
            iconClass: "pi pi-sign-out ml-auto",
        },
        {
            href: "https://saas-g4it.com/documentation/",
            label: "common.doc-link",
            iconClass: "pi pi-sign-out ml-auto",
        },
    ];

    constructor(
        private readonly workspaceService: WorkspaceService,
        public readonly router: Router,
    ) {}

    ngOnInit() {
        this.userService.isAllowedInventoryRead$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isAllowed: boolean) => {
                this.isAllowedInventory.set(isAllowed);
            });
        this.userService.isAllowedDigitalServiceRead$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isAllowed: boolean) => {
                this.isAllowedDigitalService = isAllowed;
            });
        this.userService.isAllowedEcoMindAiRead$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isAllowed: boolean) => {
                this.isAllowedEcoMindAi.set(isAllowed);
            });
        this.userService.user$.pipe(take(1)).subscribe((userDetails) => {
            this.userName = userDetails?.firstName + " " + userDetails?.lastName;
            this.userEmail = userDetails?.email;
        });

        this.userService.currentOrganization$.subscribe((organization) => {
            this.currentOrganization = organization;
            this.isEcoMindEnabledForCurrentOrganization.set(
                !!this.currentOrganization?.ecomindai,
            );
        });

        this.userService.currentWorkspace$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((workspace: any) => {
                this.currentWorkspace = workspace;
                this.selectedPath = `/organizations/${this.currentOrganization.name}/workspaces/${workspace?.id}`;
            });

        this.workspaceService
            .getIsOpen()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isOpen: boolean) => {
                if (!isOpen) {
                    setTimeout(() => {
                        this.createWorkspaceButton?.el?.nativeElement
                            ?.querySelector("button")
                            ?.focus();
                    }, 200);
                }
            });
    }

    openWorkspaceSidebar() {
        this.workspaceService.setOpen(true);
    }

    inventories() {
        if (this.isAllowedInventory()) {
            void this.router.navigateByUrl(`${this.selectedPath}/inventories`);
        } else {
            const mailto = this.userService.composeEcoMindAccessEmail(
                this.currentOrganization.name,
                this.currentWorkspace.name,
                true,
            );
            globalThis.location.href = mailto;
        }
    }

    digitalServices() {
        if (this.isAllowedDigitalService) {
            void this.router.navigateByUrl(`${this.selectedPath}/digital-services`, {
                state: { isIa: false },
            });
        } else {
            void this.router.navigateByUrl("/useful-information");
        }
    }

    ecoMindAi() {
        void this.router.navigateByUrl(`${this.selectedPath}/eco-mind-ai`, {
            state: { isIa: true },
        });
    }

    requestAccessOfEcoMindAi() {
        const mailto = this.userService.composeEcoMindAccessEmail(
            this.currentOrganization.name,
            this.currentWorkspace.name,
            false,
        );
        globalThis.location.href = mailto;
    }
}
