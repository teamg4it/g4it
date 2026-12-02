import { ComponentFixture, TestBed } from "@angular/core/testing";
import { Title } from "@angular/platform-browser";
import { TranslateModule, TranslateService } from "@ngx-translate/core";
import { MessageService } from "primeng/api";
import { BehaviorSubject, of } from "rxjs";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
import { UserService } from "src/app/core/service/business/user.service";
import { DocumentDataService } from "src/app/core/service/data/document-data.service";
import { DigitalServiceStoreService } from "src/app/core/store/digital-service.store";
import { DeclarationsComponent } from "./declarations.component";

/**
 * Renders the real template (unlike declarations.component.spec.ts, which overrides it
 * with an empty string) so that markup/accessibility regressions in the declaration
 * download control are actually caught.
 */
describe("DeclarationsComponent template", () => {
    let fixture: ComponentFixture<DeclarationsComponent>;
    let digitalServiceStore: jasmine.SpyObj<DigitalServiceStoreService>;
    let documentDataService: jasmine.SpyObj<DocumentDataService>;

    const organization = { id: 1, name: "G4IT" } as Organization;
    const workspace = { id: 2, name: "Workspace" } as Workspace;

    beforeEach(async () => {
        const userService = jasmine.createSpyObj("UserService", ["composeEmail"], {
            currentOrganization$: new BehaviorSubject(organization),
            currentWorkspace$: new BehaviorSubject(workspace),
            ecoDesignPercent: 85,
        });
        digitalServiceStore = jasmine.createSpyObj("DigitalServiceStoreService", [
            "isSharedDS",
        ]);
        digitalServiceStore.isSharedDS.and.returnValue(false);
        documentDataService = jasmine.createSpyObj("DocumentDataService", [
            "getDeclarationDocument",
        ]);
        documentDataService.getDeclarationDocument.and.returnValue(of(new Blob()));

        await TestBed.configureTestingModule({
            imports: [DeclarationsComponent, TranslateModule.forRoot()],
            providers: [
                { provide: Title, useValue: jasmine.createSpyObj("Title", ["setTitle"]) },
                { provide: UserService, useValue: userService },
                { provide: DigitalServiceStoreService, useValue: digitalServiceStore },
                { provide: DocumentDataService, useValue: documentDataService },
                { provide: MessageService, useValue: jasmine.createSpyObj("MessageService", ["add"]) },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(DeclarationsComponent);
        TestBed.inject(TranslateService).use("en");
    });

    function getDownloadControl(): HTMLButtonElement | null {
        return fixture.nativeElement.querySelector(".declaration-download-btn");
    }

    it("renders the declaration download control as a single semantic button, not a nested button-in-anchor", () => {
        fixture.detectChanges();

        const button = getDownloadControl();
        expect(button).toBeTruthy();
        expect(button?.tagName).toBe("BUTTON");
        expect(button?.querySelector("button")).toBeNull();
        expect(button?.closest("a")).toBeNull();
    });

    it("enables the control and calls openDeclaration when clicked for a signed-in user", () => {
        fixture.detectChanges();
        const component = fixture.componentInstance;
        spyOn(component, "openDeclaration");

        const button = getDownloadControl();
        expect(button?.disabled).toBeFalse();

        button?.click();

        expect(component.openDeclaration).toHaveBeenCalledWith("rgesn-en");
    });

    it("disables the control on shared/public pages", () => {
        digitalServiceStore.isSharedDS.and.returnValue(true);
        fixture.detectChanges();

        const button = getDownloadControl();
        expect(button?.disabled).toBeTrue();
    });
});
