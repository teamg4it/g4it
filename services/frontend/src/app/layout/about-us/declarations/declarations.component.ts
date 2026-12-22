import { Component, DestroyRef, inject, OnDestroy, OnInit } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Title } from "@angular/platform-browser";
import { TranslateService } from "@ngx-translate/core";
import { MessageService } from "primeng/api";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
import { UserService } from "src/app/core/service/business/user.service";
import { SharedModule } from "src/app/core/shared/shared.module";
import {
    DeclarationDocumentId,
    DocumentDataService,
} from "src/app/core/service/data/document-data.service";
import { DigitalServiceStoreService } from "src/app/core/store/digital-service.store";

@Component({
    selector: "app-declarations",
    standalone: true,
    imports: [SharedModule],
    templateUrl: "./declarations.component.html",
    styleUrls: ["./declarations.component.scss"],
})
export class DeclarationsComponent implements OnInit, OnDestroy {
    private readonly translate = inject(TranslateService);
    private readonly titleService = inject(Title);
    private readonly userService = inject(UserService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly documentDataService = inject(DocumentDataService);
    private readonly messageService = inject(MessageService);
    currentLang: string = this.translate.currentLang;
    currentOrganization: Organization = {} as Organization;
    selectedWorkspace: Workspace = {} as Workspace;
    ecoDesignPercent = this.userService.ecoDesignPercent;
    pdfSize = 0;
    private readonly digitalServiceStore = inject(DigitalServiceStoreService);
    isShared = false;
    /** Blob object URLs created for declaration tabs, revoked on teardown/completion. */
    private readonly objectUrlsToRevoke = new Set<string>();
    ngOnInit() {
        this.translate.get("declarations.title").subscribe((translatedTitle: string) => {
            this.titleService.setTitle(translatedTitle);
        });
        this.currentLang = this.translate.currentLang;
        this.pdfSize = this.currentLang === "en" ? 139 : 428;

        this.isShared = this.digitalServiceStore.isSharedDS();

        this.userService.currentOrganization$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((organization) => (this.currentOrganization = organization));

        this.userService.currentWorkspace$
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((workspace: Workspace) => {
                this.selectedWorkspace = workspace;
            });
    }

    scrollTo(id: string) {
        const element = document.getElementById(id);
        if (element) {
            element.scrollIntoView({ behavior: "smooth" });
        }
    }

    composeEmail() {
        globalThis.location.href = this.userService.composeEmail(
            this.currentOrganization,
            this.selectedWorkspace,
        );
    }

    /**
     * Opens the declaration document in a new tab.
     *
     * The tab is reserved synchronously within this user-activated handler (before any
     * asynchronous call) so that the browser does not treat the later navigation as an
     * unsolicited pop-up. The reserved tab intentionally keeps a window reference (no
     * `noopener`) because it only ever navigates to a same-origin Blob URL created from
     * our own authenticated response; there is no third-party/untrusted destination for
     * the "reverse tabnabbing" risk that `noopener` normally mitigates.
     */
    openDeclaration(documentId: DeclarationDocumentId) {
        if (this.isShared) {
            // Public/shared pages never get a token; backend remains the enforcement point.
            this.messageService.add({
                severity: "info",
                summary: this.translate.instant("declarations.declaration-sign-in-required"),
            });
            return;
        }

        const reservedTab = globalThis.open("", "_blank");
        if (!reservedTab) {
            this.messageService.add({
                severity: "warn",
                summary: this.translate.instant("declarations.declaration-popup-blocked"),
            });
            return;
        }

        this.documentDataService.getDeclarationDocument(documentId).subscribe({
            next: (blob) => {
                const objectUrl = URL.createObjectURL(blob);
                this.objectUrlsToRevoke.add(objectUrl);
                reservedTab.location.href = objectUrl;
            },
            error: () => {
                reservedTab.close();
                this.messageService.add({
                    severity: "error",
                    summary: this.translate.instant("declarations.declaration-unavailable-error"),
                });
            },
        });
    }

    ngOnDestroy() {
        this.objectUrlsToRevoke.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
        this.objectUrlsToRevoke.clear();
    }
}
