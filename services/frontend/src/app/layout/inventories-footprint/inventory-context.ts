import { DestroyRef } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import {
    OrganizationCriteriaRest,
    WorkspaceCriteriaRest,
} from "src/app/core/interfaces/administration.interfaces";
import { Organization, Workspace } from "src/app/core/interfaces/user.interfaces";
import { UserService } from "src/app/core/service/business/user.service";

type InventoryContextUserService = Pick<
    UserService,
    "currentOrganization$" | "currentWorkspace$"
>;

export function observeInventoryContext(
    userService: InventoryContextUserService,
    destroyRef: DestroyRef,
    organizationCriteria: OrganizationCriteriaRest,
    workspaceCriteria: WorkspaceCriteriaRest,
): void {
    userService.currentOrganization$
        .pipe(takeUntilDestroyed(destroyRef))
        .subscribe((organization: Organization) => {
            organizationCriteria.criteria = organization.criteria!;
        });
    userService.currentWorkspace$
        .pipe(takeUntilDestroyed(destroyRef))
        .subscribe((workspace: Workspace) => {
            workspaceCriteria.organizationId = workspace.organizationId!;
            workspaceCriteria.name = workspace.name;
            workspaceCriteria.status = workspace.status;
            workspaceCriteria.dataRetentionDays = workspace.dataRetentionDays!;
            workspaceCriteria.criteriaIs = workspace.criteriaIs!;
            workspaceCriteria.criteriaDs = workspace.criteriaDs!;
        });
}
