/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiinventory.business;


import com.soprasteria.g4it.backend.TestUtils;
import com.soprasteria.g4it.backend.apiinout.repository.OutPhysicalEquipmentRepository;
import com.soprasteria.g4it.backend.apiinout.repository.OutVirtualEquipmentRepository;
import com.soprasteria.g4it.backend.apiinventory.mapper.InventoryMapper;
import com.soprasteria.g4it.backend.apiinventory.model.InventoryBO;
import org.mapstruct.factory.Mappers;
import com.soprasteria.g4it.backend.apiinventory.modeldb.Inventory;
import com.soprasteria.g4it.backend.apiinventory.repository.InventoryRepository;
import com.soprasteria.g4it.backend.apiuser.business.RoleService;
import com.soprasteria.g4it.backend.apiuser.business.WorkspaceService;
import com.soprasteria.g4it.backend.apiuser.model.UserBO;
import com.soprasteria.g4it.backend.apiuser.modeldb.*;
import com.soprasteria.g4it.backend.apiuser.repository.OrganizationRepository;
import com.soprasteria.g4it.backend.apiuser.repository.UserWorkspaceRepository;
import com.soprasteria.g4it.backend.common.dbmodel.Note;
import com.soprasteria.g4it.backend.common.error.ErrorConstants;
import com.soprasteria.g4it.backend.common.task.modeldb.Task;
import com.soprasteria.g4it.backend.common.task.repository.TaskRepository;
import com.soprasteria.g4it.backend.exception.G4itRestException;
import com.soprasteria.g4it.backend.server.gen.api.dto.InventoryCreateRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InventoryType;
import com.soprasteria.g4it.backend.server.gen.api.dto.InventoryUpdateRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.NoteUpsertRest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.time.Month;
import java.util.Arrays;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceTest {

    private static final String ORGANIZATION = "ORGANIZATION";
    private static final Long WORKSPACE_ID = 1L;
    private static final Long INVENTORY_ID = 2L;
    private static final LocalDateTime referenceTime =
            LocalDateTime.of(2025, Month.JANUARY, 1, 12, 0);
    @InjectMocks
    private InventoryService inventoryService;

    @Mock
    private WorkspaceService workspaceService;

    @Mock
    private InventoryMapper inventoryMapper;

    @Mock
    private InventoryRepository inventoryRepo;
    @Mock
    private TaskRepository taskRepo;

    @Mock
    private RoleService roleService;

    @Mock
    private UserWorkspaceRepository userWorkspaceRepository;

    @Mock
    private OrganizationRepository organizationRepository;

    @Mock
    OutPhysicalEquipmentRepository outPhysicalEquipmentRepository;

    @Mock
    OutVirtualEquipmentRepository outVirtualEquipmentRepository;


    @BeforeEach
    void init() {
        ReflectionTestUtils.setField(
                inventoryService,
                "inventoryMapper",
                Mappers.getMapper(InventoryMapper.class)
        );
    }

    @Test
    void testGetCriteriaNumberReturnsSize() {
        Long taskId = 1L;

        Task task = Task.builder().id(taskId).criteria(List.of("Criteria1", "Criteria2")).build();

        when(taskRepo.findById(taskId)).thenReturn(Optional.of(task));
        Long result = inventoryService.getCriteriaNumber(taskId);

        assertThat(result).isEqualTo(2L);
        verify(taskRepo).findById(taskId);
    }

    @Test
    void testGetCriteriaNumberTaskNotFoundThenThrow() {
        Long taskId = 2L;

        when(taskRepo.findById(taskId)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> inventoryService.getCriteriaNumber(taskId));
    }

    @Test
    void testInventoryExists() {

        final Workspace linkedWorkspace = TestUtils.createWorkspace();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID))
                .thenReturn(Optional.of(new Inventory()));

        boolean result = inventoryService.inventoryExists(ORGANIZATION, WORKSPACE_ID, INVENTORY_ID);

        assertThat(result).isTrue();
        verify(workspaceService).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo).findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID);
    }

    @Test
    void testInventoryDoesNotExist() {
        final Workspace linkedWorkspace = TestUtils.createWorkspace();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID))
                .thenReturn(Optional.empty());
        boolean result = inventoryService.inventoryExists(ORGANIZATION, WORKSPACE_ID, INVENTORY_ID);
        assertThat(result).isFalse();
        verify(workspaceService).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo).findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID);
    }

    @Test
    void canRetrieveAllInventories() {
        final Workspace linkedWorkspace = TestUtils.createWorkspace();

        final InventoryBO inventory1 = InventoryBO.builder().build();
        final InventoryBO inventory2 = InventoryBO.builder().build();
        final List<InventoryBO> expectedInventoryList = List.of(inventory1, inventory2);

        final Inventory inventoryEntity1 = Inventory.builder().id(1L).name("03-2023").build();
        final Inventory inventoryEntity2 = Inventory.builder().id(2L).name("04-2023").build();
        final List<Inventory> inventorysEntitiesList = List.of(inventoryEntity1, inventoryEntity2);

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspace(linkedWorkspace)).thenReturn(inventorysEntitiesList);

        final List<InventoryBO> result = inventoryService.getInventories(WORKSPACE_ID, null);

        assertThat(result).hasSameSizeAs(expectedInventoryList);

        verify(workspaceService, times(1)).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo, times(1)).findByWorkspace(linkedWorkspace);

    }

    @Test
    void canRetrieveInventoriesFilteredByInventoryId() {

        final Workspace linkedWorkspace = TestUtils.createWorkspace();

        final InventoryBO inventory1 = InventoryBO.builder().build();
        final List<InventoryBO> expectedInventoryList = List.of(inventory1);

        final Inventory inventoryEntity1 = Inventory.builder().id(1L).name("03-2023").lastUpdateDate(referenceTime).build();
        var inventoryOptional = Optional.of(inventoryEntity1);


        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(this.inventoryRepo.findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID)).thenReturn(inventoryOptional);

        final List<InventoryBO> result = this.inventoryService.getInventories(WORKSPACE_ID, INVENTORY_ID);

        assertThat(result).hasSameSizeAs(expectedInventoryList);


        verify(workspaceService, times(1)).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo, times(1)).findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID);

    }

    @Test
    void canRetrieveOneInventory() {

        final Inventory inventory = Inventory.builder()
                .id(1L)
                .build();
        final InventoryBO expected = InventoryBO.builder()
                .id(1L)
                .dataCenterCount(0L)
                .physicalEquipmentCount(0L)
                .virtualEquipmentCount(0L)
                .cloudServiceCount(0L)
                .applicationCount(0L)
                .outApplicationCount(0L)
                .outVirtualCount(0L)
                .outPhysicalCount(0L)
                .outAiCount(0L)
                .nonItActivityCount(0L)
                .outNonItCount(0L)
                .tasks(List.of())
                .aiServiceCount(0L)
                .enableDataInconsistency(false)
                .build();

        when(inventoryRepo.findByWorkspaceAndId(any(), eq(INVENTORY_ID))).thenReturn(Optional.of(inventory));

        final InventoryBO result = inventoryService.getInventory(ORGANIZATION, WORKSPACE_ID, INVENTORY_ID);

        assertThat(result).isEqualTo(expected);

        verify(inventoryRepo, times(1)).findByWorkspaceAndId(any(), eq(INVENTORY_ID));
    }

    @Test
    void testGetInventoryThrowsExceptionWhenInventoryNotFound() {

        final Workspace linkedWorkspace = TestUtils.createWorkspace();
        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID)).thenReturn(Optional.empty());

        G4itRestException exception = assertThrows(G4itRestException.class, () ->
                inventoryService.getInventory(ORGANIZATION, WORKSPACE_ID, INVENTORY_ID)
        );
        assertThat(exception.getCode()).isEqualTo("404");
        assertThat(exception.getMessage()).isEqualTo(String.format("inventory %d not found in %s/%s",
                INVENTORY_ID, ORGANIZATION, WORKSPACE_ID));
        verify(workspaceService).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo).findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID);

    }


    @Test
    void shouldCreateAnInventory() {
        final Workspace linkedWorkspace = TestUtils.createWorkspace();
        final String inventoryName = "03-2023";
        final InventoryCreateRest inventoryCreateRest = InventoryCreateRest.builder()
                .name(inventoryName)
                .type(InventoryType.SIMULATION)
                .build();

        final Inventory inventory = Inventory
                .builder()
                .name("03-2023")
                .workspace(linkedWorkspace).build();

        final UserBO userBo = TestUtils.createUserBONoRole();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndName(linkedWorkspace, inventoryName))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(inventory));
        when(inventoryRepo.save(any())).thenReturn(inventory);

        InventoryBO actual = inventoryService.createInventory(ORGANIZATION, WORKSPACE_ID, inventoryCreateRest, userBo);

        verify(workspaceService, times(1)).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo, times(1)).findByWorkspaceAndName(linkedWorkspace, inventoryCreateRest.getName());
        verify(inventoryRepo, times(1)).save(any());

        assertThat(actual.getName()).isEqualTo("03-2023");
    }

    @Test
    void shouldThrowWhenInventoryAlreadyExists() {

        final Workspace linkedWorkspace = TestUtils.createWorkspace();

        final String inventoryName = "existingInventory";
        final InventoryCreateRest inventoryCreateRest = InventoryCreateRest.builder()
                .name(inventoryName)
                .type(InventoryType.SIMULATION)
                .build();

        final UserBO userBo = TestUtils.createUserBONoRole();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndName(linkedWorkspace, inventoryName))
                .thenReturn(Optional.of(new Inventory()));

        G4itRestException exception = assertThrows(G4itRestException.class, () ->
                inventoryService.createInventory(ORGANIZATION, WORKSPACE_ID, inventoryCreateRest, userBo)
        );
        assertThat(exception.getCode()).isEqualTo("409");
        assertThat(
                String.format("inventory %s already exists in %s/%s", inventoryName, ORGANIZATION, WORKSPACE_ID))
                .isEqualTo(exception.getMessage());

        verify(workspaceService, times(1)).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo, times(1)).findByWorkspaceAndName(linkedWorkspace, inventoryName);
        verify(inventoryRepo, never()).save(any());
    }

    @Test
    void shouldUpdateInventoryUpdateCriteria() {
        Long workspaceId = 1L;
        Workspace linkedWorkspace = TestUtils.createWorkspace();
        UserBO userBo = TestUtils.createUserBONoRole();
        String organizationName = "ORGANIZATION";

        InventoryUpdateRest inventoryUpdateRest = InventoryUpdateRest.builder()
                .id(1L)
                .name("03-2023")
                .criteria(List.of("criteria"))
                .build();

        Inventory inventory = Inventory.builder()
                .id(1L)
                .workspace(linkedWorkspace)
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndId(linkedWorkspace, 1L))
                .thenReturn(Optional.of(inventory));

        when(organizationRepository.findByName(organizationName))
                .thenReturn(Optional.of(TestUtils.createOrganization()));
        when(roleService.hasAdminRightOnOrganizationOrWorkspace(any(), any(), any()))
                .thenReturn(true);

        InventoryBO result = inventoryService.updateInventory(
                organizationName, workspaceId, inventoryUpdateRest, userBo
        );

        verify(inventoryRepo, times(1)).save(any());
        assertThat(result.getCriteria()).isEqualTo(List.of("criteria"));
    }

    @Test
    void shouldUpdateInventoryCreateNote() {
        Long workspaceId = 1L;
        Workspace linkedWorkspace = TestUtils.createWorkspace();
        UserBO userBo = TestUtils.createUserBONoRole();
        String organizationName = "ORGANIZATION";

        InventoryUpdateRest inventoryUpdateRest = InventoryUpdateRest.builder()
                .id(1L)
                .name("03-2023")
                .note(NoteUpsertRest.builder().content("newNote").build())
                .build();

        Inventory inventory = Inventory.builder()
                .id(1L)
                .workspace(linkedWorkspace)
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndId(linkedWorkspace, 1L))
                .thenReturn(Optional.of(inventory));

        // 🔥 ADD THESE
        when(organizationRepository.findByName(organizationName))
                .thenReturn(Optional.of(TestUtils.createOrganization()));
        when(roleService.hasAdminRightOnOrganizationOrWorkspace(any(), any(), any()))
                .thenReturn(true);

        InventoryBO result = inventoryService.updateInventory(
                organizationName, workspaceId, inventoryUpdateRest, userBo
        );

        verify(inventoryRepo).save(any());
        assertThat(result.getNote().getContent()).isEqualTo("newNote");
    }

    @Test
    void shouldUpdateInventoryUpdateNote() {
        Long workspaceId = 1L;
        Workspace linkedWorkspace = TestUtils.createWorkspace();
        UserBO userBo = TestUtils.createUserBONoRole();

        InventoryUpdateRest inventoryUpdateRest = InventoryUpdateRest.builder()
                .id(1L)
                .name("03-2023")
                .note(NoteUpsertRest.builder().content("newNote").build())
                .build();

        Inventory inventory = Inventory.builder()
                .id(1L)
                .note(Note.builder().content("note").build())
                .workspace(linkedWorkspace)
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndId(linkedWorkspace, 1L))
                .thenReturn(Optional.of(inventory));

        // 👇 ADD THESE TWO LINES
        when(roleService.hasAdminRightOnOrganizationOrWorkspace(any(), any(), any()))
                .thenReturn(true);
        when(organizationRepository.findByName(ORGANIZATION))
                .thenReturn(Optional.of(TestUtils.createOrganization()));

        InventoryBO result = inventoryService.updateInventory(
                ORGANIZATION, workspaceId, inventoryUpdateRest, userBo
        );

        verify(inventoryRepo).save(any());
        assertThat(result.getNote().getContent()).isEqualTo("newNote");
    }


    @Test
    void UpdateInventoryNotFoundThrow() {
        UserBO userBo = TestUtils.createUserBONoRole();
        final InventoryUpdateRest inventoryUpdateRest = InventoryUpdateRest.builder()
                .id(INVENTORY_ID)
                .name("03-2023")
                .build();
        final Workspace linkedWorkspace = TestUtils.createWorkspace();
        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(linkedWorkspace);
        when(inventoryRepo.findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID)).thenReturn(Optional.empty());

        G4itRestException exception = assertThrows(G4itRestException.class, () ->
                inventoryService.updateInventory(ORGANIZATION, WORKSPACE_ID, inventoryUpdateRest, userBo)
        );
        assertThat(exception.getCode()).isEqualTo("404");
        assertThat(exception.getMessage()).isEqualTo(String.format("inventory %d not found in %s/%s",
                INVENTORY_ID, ORGANIZATION, WORKSPACE_ID));
        verify(workspaceService).getWorkspaceById(WORKSPACE_ID);
        verify(inventoryRepo).findByWorkspaceAndId(linkedWorkspace, INVENTORY_ID);

    }

    @Test
    void shouldUpdateEnableDataInconsistencyWhenChanged() {

        Workspace workspace = TestUtils.createWorkspace();
        workspace.getOrganization().setName(ORGANIZATION);

        UserBO user = TestUtils.createUserBONoRole();

        Inventory inventory = Inventory.builder()
                .id(1L)
                .enableDataInconsistency(false)
                .workspace(workspace)
                .build();

        InventoryUpdateRest updateRest = InventoryUpdateRest.builder()
                .id(1L)
                .name("name")
                .enableDataInconsistency(true)
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID))
                .thenReturn(workspace);

        when(inventoryRepo.findByWorkspaceAndId(workspace, 1L))
                .thenReturn(Optional.of(inventory));

        when(roleService.hasAdminRightOnOrganizationOrWorkspace(any(), any(), any()))
                .thenReturn(true);

        when(organizationRepository.findByName(ORGANIZATION))
                .thenReturn(Optional.of(workspace.getOrganization()));

        InventoryBO result = inventoryService.updateInventory(
                ORGANIZATION,
                WORKSPACE_ID,
                updateRest,
                user
        );

        ArgumentCaptor<Inventory> captor = ArgumentCaptor.forClass(Inventory.class);

        verify(inventoryRepo).save(captor.capture());

        Inventory savedInventory = captor.getValue();

        assertThat(savedInventory).isNotNull();
        assertThat(savedInventory.isEnableDataInconsistency()).isTrue();

        assertThat(savedInventory.getName()).isEqualTo("name");

        assertThat(result).isNotNull();
    }


    @Test
    void shouldAllowNonAdminWithWriteRole() {
        // GIVEN
        Workspace workspace = TestUtils.createWorkspace();
        Organization organization = workspace.getOrganization();
        UserBO user = TestUtils.createUserBONoRole();

        Inventory inventory = Inventory.builder()
                .id(INVENTORY_ID)
                .enableDataInconsistency(false)
                .workspace(workspace)
                .build();

        InventoryUpdateRest updateRest = InventoryUpdateRest.builder()
                .id(INVENTORY_ID)
                .name("updated-name")
                .enableDataInconsistency(false)
                .build();

        Role writeRole = Role.builder()
                .name("ROLE_INVENTORY_WRITE")
                .build();

        UserWorkspace userWorkspace = UserWorkspace.builder()
                .workspace(workspace)
                .user(User.builder().id(user.getId()).build())
                .roles(List.of(writeRole))
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(workspace);
        when(inventoryRepo.findByWorkspaceAndId(workspace, INVENTORY_ID))
                .thenReturn(Optional.of(inventory));
        when(roleService.hasAdminRightOnOrganizationOrWorkspace(any(), any(), any()))
                .thenReturn(false);
        when(organizationRepository.findByName(ORGANIZATION))
                .thenReturn(Optional.of(organization));
        when(userWorkspaceRepository.findByWorkspaceIdAndUserId(WORKSPACE_ID, user.getId()))
                .thenReturn(Optional.of(userWorkspace));

        // WHEN
        inventoryService.updateInventory(ORGANIZATION, WORKSPACE_ID, updateRest, user);

        // THEN
        verify(inventoryRepo).save(any(Inventory.class));
    }


    @Test
    void shouldAllowChangeWithoutWriteRole_whenChangingEnableDataInconsistency() {

        Workspace workspace = TestUtils.createWorkspace();
        workspace.getOrganization().setName(ORGANIZATION);

        UserBO user = TestUtils.createUserBONoRole();
        user.setId(10L);

        Inventory inventory = Inventory.builder()
                .id(1L)
                .enableDataInconsistency(false) // initial value
                .workspace(workspace)
                .build();

        InventoryUpdateRest updateRest = InventoryUpdateRest.builder()
                .id(1L)
                .name("name")
                .enableDataInconsistency(true) // changed value
                .build();

        // No write role
        UserWorkspace userWorkspace = UserWorkspace.builder()
                .roles(List.of())
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID))
                .thenReturn(workspace);

        when(inventoryRepo.findByWorkspaceAndId(workspace, 1L))
                .thenReturn(Optional.of(inventory));

        when(roleService.hasAdminRightOnOrganizationOrWorkspace(any(), any(), any()))
                .thenReturn(false);

        when(organizationRepository.findByName(ORGANIZATION))
                .thenReturn(Optional.of(workspace.getOrganization()));

        when(userWorkspaceRepository.findByWorkspaceIdAndUserId(WORKSPACE_ID, user.getId()))
                .thenReturn(Optional.of(userWorkspace));

        inventoryService.updateInventory(ORGANIZATION, WORKSPACE_ID, updateRest, user);

        verify(inventoryRepo).save(inventory);
    }

    @Test
    void shouldThrowWhenOrganizationNotFound() {

        Workspace workspace = TestUtils.createWorkspace();
        UserBO user = TestUtils.createUserBONoRole();

        Inventory inventory = Inventory.builder()
                .id(1L)
                .workspace(workspace)
                .build();

        InventoryUpdateRest updateRest = InventoryUpdateRest.builder()
                .id(1L)
                .name("name")
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID))
                .thenReturn(workspace);

        when(inventoryRepo.findByWorkspaceAndId(workspace, 1L))
                .thenReturn(Optional.of(inventory));

        when(organizationRepository.findByName(ORGANIZATION))
                .thenReturn(Optional.empty());

        G4itRestException exception = assertThrows(
                G4itRestException.class,
                () -> inventoryService.updateInventory(
                        ORGANIZATION,
                        WORKSPACE_ID,
                        updateRest,
                        user
                )
        );

        assertThat(exception.getCode())
                .isEqualTo(ErrorConstants.NOT_FOUND);

        assertThat(exception.getMessage())
                .isEqualTo(String.format(
                        ErrorConstants.ORGANIZATION_NOT_FOUND,
                        ORGANIZATION
                ));

        verify(inventoryRepo, never()).save(any());
    }

    @Test
    void shouldThrowForbiddenWhenNoWriteAccessAndNoFlagChange() {

        Workspace workspace = TestUtils.createWorkspace();
        workspace.getOrganization().setName(ORGANIZATION);

        UserBO user = TestUtils.createUserBONoRole();

        Inventory inventory = Inventory.builder()
                .id(1L)
                .enableDataInconsistency(false)
                .workspace(workspace)
                .build();

        InventoryUpdateRest updateRest = InventoryUpdateRest.builder()
                .id(1L)
                .name("name")
                .enableDataInconsistency(false)
                .build();

        UserWorkspace userWorkspace = UserWorkspace.builder()
                .workspace(workspace)
                .roles(List.of())
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID))
                .thenReturn(workspace);

        when(inventoryRepo.findByWorkspaceAndId(workspace, 1L))
                .thenReturn(Optional.of(inventory));

        when(organizationRepository.findByName(ORGANIZATION))
                .thenReturn(Optional.of(workspace.getOrganization()));

        when(roleService.hasAdminRightOnOrganizationOrWorkspace(any(), any(), any()))
                .thenReturn(false);

        when(userWorkspaceRepository.findByWorkspaceIdAndUserId(WORKSPACE_ID, user.getId()))
                .thenReturn(Optional.of(userWorkspace));

        G4itRestException exception = assertThrows(
                G4itRestException.class,
                () -> inventoryService.updateInventory(
                        ORGANIZATION,
                        WORKSPACE_ID,
                        updateRest,
                        user
                )
        );

        assertThat(exception.getCode()).isEqualTo("403");
        assertThat(exception.getMessage())
                .isEqualTo(ErrorConstants.NOT_AUTHORIZED_MESSAGE);

        verify(inventoryRepo, never()).save(any());
    }

    @Test
    void getInventoriesSources_shouldMergeAndDeduplicateSources() {
        Workspace workspace = TestUtils.createWorkspace();
        Inventory inventory = Inventory.builder().id(1L).workspace(workspace).build();

        Task task = Task.builder().id(10L).build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(workspace);
        when(inventoryRepo.findByWorkspaceAndId(workspace, INVENTORY_ID))
                .thenReturn(Optional.of(inventory));
        when(taskRepo.findByInventoryAndLastCreationDate(inventory))
                .thenReturn(Optional.ofNullable(task));


        when(outPhysicalEquipmentRepository.findDistinctSourcesByTaskId(10L))
                .thenReturn(Arrays.asList("A", "B", null) );

        when(outVirtualEquipmentRepository.findDistinctSourcesByTaskId(10L))
                .thenReturn(List.of("B", "C"));

        List<String> result = inventoryService.getInventoriesSources(WORKSPACE_ID, INVENTORY_ID);

        assertThat(result).containsExactlyInAnyOrder("A", "B", "C");
    }

    @Test
    void getInventoriesSources_shouldReturnEmpty_whenNoTask() {
        Workspace workspace = TestUtils.createWorkspace();
        Inventory inventory = Inventory.builder().id(1L).workspace(workspace).build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(workspace);
        when(inventoryRepo.findByWorkspaceAndId(workspace, INVENTORY_ID))
                .thenReturn(Optional.of(inventory));
        when(taskRepo.findByInventoryAndLastCreationDate(inventory))
                .thenReturn(Optional.empty());

        List<String> result = inventoryService.getInventoriesSources(WORKSPACE_ID, INVENTORY_ID);

        assertThat(result).isEmpty();
    }

    @Test
    void getInventories_shouldUseDefaultRetention_whenAllNull() {
        Workspace workspace = TestUtils.createWorkspace();
        workspace.setDataRetentionDay(null);
        workspace.getOrganization().setDataRetentionDay(null);

        ReflectionTestUtils.setField(inventoryService, "dataRetentiondDay", 15);

        Inventory inventory = Inventory.builder()
                .id(1L)
                .lastUpdateDate(referenceTime)
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(workspace);
        when(inventoryRepo.findByWorkspace(workspace)).thenReturn(List.of(inventory));

        List<InventoryBO> result = inventoryService.getInventories(WORKSPACE_ID, null);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getExpiryDate()).isNotNull();
    }

    @Test
    void getInventories_shouldUseOrganizationRetention_whenWorkspaceNull() {
        Workspace workspace = TestUtils.createWorkspace();
        workspace.setDataRetentionDay(null);
        workspace.getOrganization().setDataRetentionDay(30);

        Inventory inventory = Inventory.builder()
                .id(1L)
                .lastUpdateDate(referenceTime)
                .build();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(workspace);
        when(inventoryRepo.findByWorkspace(workspace)).thenReturn(List.of(inventory));

        List<InventoryBO> result = inventoryService.getInventories(WORKSPACE_ID, null);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getExpiryDate()).isNotNull();
    }

    @Test
    void createInventory_shouldSetInventoryDate_forInformationSystem() {
        Workspace workspace = TestUtils.createWorkspace();

        InventoryCreateRest rest = InventoryCreateRest.builder()
                .name("inv")
                .type(InventoryType.INFORMATION_SYSTEM)
                .build();

        UserBO user = TestUtils.createUserBONoRole();

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(workspace);
        when(inventoryRepo.findByWorkspaceAndName(workspace, "inv"))
                .thenReturn(Optional.empty());
        when(inventoryRepo.save(any())).thenAnswer(i -> i.getArgument(0));

        InventoryBO result = inventoryService.createInventory(
                ORGANIZATION, WORKSPACE_ID, rest, user
        );

        ArgumentCaptor<Inventory> captor = ArgumentCaptor.forClass(Inventory.class);
        verify(inventoryRepo).save(captor.capture());

        assertThat(captor.getValue().getInventoryDate()).isEqualTo("inv");
        assertThat(result).isNotNull();
    }

    @Test
    void inventoryExists_shouldReturnFalse_whenOrganizationMismatch() {
        Workspace workspace = TestUtils.createWorkspace();
        workspace.getOrganization().setName("OTHER");

        when(workspaceService.getWorkspaceById(WORKSPACE_ID)).thenReturn(workspace);

        boolean result = inventoryService.inventoryExists(
                ORGANIZATION, WORKSPACE_ID, INVENTORY_ID
        );

        assertThat(result).isFalse();
        verify(inventoryRepo, never()).findByWorkspaceAndId(any(), any());
    }
}
