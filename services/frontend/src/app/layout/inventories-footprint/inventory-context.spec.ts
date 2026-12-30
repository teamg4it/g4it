import { DestroyRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
    OrganizationCriteriaRest,
    WorkspaceCriteriaRest,
} from "src/app/core/interfaces/administration.interfaces";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
import { UserService } from "src/app/core/service/business/user.service";
import { of } from "rxjs";
import { observeInventoryContext } from "./inventory-context";

describe("observeInventoryContext", () => {
    it("copies the current organization and workspace criteria", () => {
        TestBed.configureTestingModule({});
        const destroyRef = TestBed.inject(DestroyRef);
        const userService = {
            currentOrganization$: of({
                criteria: ["climate-change"],
            } as Organization),
            currentWorkspace$: of({
                organizationId: 7,
                name: "Workspace",
                status: "active",
                dataRetentionDays: 30,
                criteriaIs: ["inventory-criteria"],
                criteriaDs: ["digital-service-criteria"],
            } as Workspace),
        } as Pick<UserService, "currentOrganization$" | "currentWorkspace$">;
        const organizationCriteria: OrganizationCriteriaRest = { criteria: [] };
        const workspaceCriteria: WorkspaceCriteriaRest = {
            organizationId: 0,
            name: "",
            status: "",
            dataRetentionDays: 0,
            criteriaIs: [],
            criteriaDs: [],
        };

        observeInventoryContext(
            userService,
            destroyRef,
            organizationCriteria,
            workspaceCriteria,
        );

        expect(organizationCriteria.criteria).toEqual(["climate-change"]);
        expect(workspaceCriteria).toEqual({
            organizationId: 7,
            name: "Workspace",
            status: "active",
            dataRetentionDays: 30,
            criteriaIs: ["inventory-criteria"],
            criteriaDs: ["digital-service-criteria"],
        });
    });
});
