import { Component, EventEmitter, computed, input, OnInit, Output } from "@angular/core";
import { FormControl, FormGroup } from "@angular/forms";
import { DividerModule } from "primeng/divider";
import { AutofocusDirective } from "src/app/core/directives/auto-focus.directive";
import {
    KeyIndicatorId,
    KeyIndicatorOption,
} from "src/app/core/interfaces/indicator.interface";
import { SharedModule } from "src/app/core/shared/shared.module";

export interface ConfigureViewFiltersResult {
    enableConsistency: boolean;
    unitType: string;
    keyIndicators?: KeyIndicatorId[];
}

@Component({
    selector: "app-configure-view-filters",
    standalone: true,
    imports: [SharedModule, DividerModule, AutofocusDirective],
    templateUrl: "./configure-view-filters.component.html",
    styleUrl: "./configure-view-filters.component.scss",
})
export class ConfigureViewFiltersComponent implements OnInit {
    enableConsistency = false;
    unitType = "Raw";
    formGroup!: FormGroup;
    enableDataInconsistency = input(false);
    selectedUnit = input(this.unitType);
    /** Selectable key indicators; the key indicators panel is hidden when empty. */
    keyIndicatorOptions = input<KeyIndicatorOption[]>([]);
    selectedKeyIndicators = input<KeyIndicatorId[]>([]);
    protected readonly openedPanels = computed(() =>
        this.keyIndicatorOptions().length ? ["0", "1", "2"] : ["0", "1"],
    );
    @Output() sidebarVisibleChange: EventEmitter<boolean> = new EventEmitter<boolean>();
    @Output() filtersApplied: EventEmitter<ConfigureViewFiltersResult> =
        new EventEmitter<ConfigureViewFiltersResult>();
    ngOnInit() {
        this.formGroup = new FormGroup({
            dataConsistencyCheckbox: new FormControl<boolean>(
                this.enableDataInconsistency() || false,
            ),
            unitType: new FormControl<string>(this.selectedUnit() || this.unitType),
            keyIndicators: new FormControl<KeyIndicatorId[]>([
                ...this.selectedKeyIndicators(),
            ]),
        });
    }
    apply() {
        this.enableConsistency = this.formGroup.get("dataConsistencyCheckbox")?.value;
        this.unitType = this.formGroup.get("unitType")?.value;

        const result: ConfigureViewFiltersResult = {
            enableConsistency: this.enableConsistency,
            unitType: this.unitType,
        };
        if (this.keyIndicatorOptions().length) {
            result.keyIndicators = this.formGroup.get("keyIndicators")?.value;
        }
        this.filtersApplied.emit(result);

        this.sidebarVisibleChange.emit(false);
    }

    closeSidebar() {
        this.sidebarVisibleChange.emit(false);
    }
}
