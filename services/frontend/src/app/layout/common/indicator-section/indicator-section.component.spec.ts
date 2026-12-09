import { ComponentFixture, TestBed } from "@angular/core/testing";
import { TranslateModule } from "@ngx-translate/core";

import { IndicatorSectionComponent } from "./indicator-section.component";

describe("IndicatorSectionComponent", () => {
    let component: IndicatorSectionComponent;
    let fixture: ComponentFixture<IndicatorSectionComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [IndicatorSectionComponent, TranslateModule.forRoot()],
        }).compileComponents();

        fixture = TestBed.createComponent(IndicatorSectionComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it("should create", () => {
        expect(component).toBeTruthy();
    });

    it("should display the stats in a single area with the info text", () => {
        fixture.componentRef.setInput("stats", [
            { label: "10", title: "Equipments", description: "desc" },
            { label: "5", unit: "years", title: "Avg. lifespan", description: "desc" },
        ]);
        fixture.componentRef.setInput("infoText", "Default indicators info");
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;
        expect(element.querySelectorAll(".stat-card").length).toHaveSize(2);
        expect(element.querySelectorAll("h4.subtitle").length).toHaveSize(0);
        expect(element.querySelector(".info-text")?.textContent).toContain(
            "Default indicators info",
        );
    });

    it("should keep displaying grouped stats with their subtitle", () => {
        fixture.componentRef.setInput("statGroups", [
            {
                subtitle: "Infrastructure",
                items: [{ label: "1", title: "Equipments", description: "d" }],
            },
        ]);
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;
        expect(element.querySelector("h4.subtitle")?.textContent).toContain(
            "Infrastructure",
        );
        expect(element.querySelector(".info-text")).toBeNull();
    });
});
