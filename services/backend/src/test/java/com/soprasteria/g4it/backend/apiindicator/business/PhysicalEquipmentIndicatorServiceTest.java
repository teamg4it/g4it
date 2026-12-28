/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiindicator.business;

import com.soprasteria.g4it.backend.apiindicator.mapper.PhysicalEquipmentIndicatorMapper;
import com.soprasteria.g4it.backend.apiindicator.model.PhysicalEquipmentElecConsumptionBO;
import com.soprasteria.g4it.backend.apiindicator.model.PhysicalEquipmentLowImpactBO;
import com.soprasteria.g4it.backend.apiindicator.model.PhysicalEquipmentsAvgAgeBO;
import com.soprasteria.g4it.backend.apiindicator.modeldb.InPhysicalEquipmentAvgAgeView;
import com.soprasteria.g4it.backend.apiindicator.modeldb.InPhysicalEquipmentElecConsumptionView;
import com.soprasteria.g4it.backend.apiindicator.modeldb.InPhysicalEquipmentLowImpactView;
import com.soprasteria.g4it.backend.apiindicator.repository.InPhysicalEquipmentAvgAgeViewRepository;
import com.soprasteria.g4it.backend.apiindicator.repository.InPhysicalEquipmentElecConsumptionViewRepository;
import com.soprasteria.g4it.backend.apiindicator.repository.InPhysicalEquipmentLowImpactViewRepository;
import com.soprasteria.g4it.backend.apiinventory.modeldb.Inventory;
import com.soprasteria.g4it.backend.apiuser.business.WorkspaceService;
import com.soprasteria.g4it.backend.apiuser.modeldb.Workspace;
import com.soprasteria.g4it.backend.common.task.modeldb.Task;
import com.soprasteria.g4it.backend.common.task.repository.TaskRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import com.soprasteria.g4it.backend.apiinout.repository.OutPhysicalEquipmentRepository;
import com.soprasteria.g4it.backend.apiinout.repository.PhysicalEquipmentUsageProjection;
import com.soprasteria.g4it.backend.apireferential.business.ReferentialGetService;
import com.soprasteria.g4it.backend.server.gen.api.dto.ItemTypeRest;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PhysicalEquipmentIndicatorServiceTest {

    @Mock
    private InPhysicalEquipmentAvgAgeViewRepository avgAgeViewRepository;

    @Mock
    private InPhysicalEquipmentLowImpactViewRepository lowImpactViewRepository;

    @Mock
    private InPhysicalEquipmentElecConsumptionViewRepository elecConsumptionViewRepository;

    @Mock
    private PhysicalEquipmentIndicatorMapper mapper;

    @Mock
    private WorkspaceService workspaceService;

    @Mock
    private LowImpactService lowImpactService;

    @Mock
    private TaskRepository taskRepository;

    @InjectMocks
    private PhysicalEquipmentIndicatorService service;

    @Mock
    private OutPhysicalEquipmentRepository outPhysicalEquipmentRepository;

    @Mock
    private ReferentialGetService referentialGetService;

    private ItemTypeRest createItemType(String type, String category) {
        ItemTypeRest itemType = new ItemTypeRest();
        itemType.setType(type);
        itemType.setItemCategory(category);
        return itemType;
    }

    private PhysicalEquipmentUsageProjection createUsageProjection(
            double total, double byod, double cope) {

        return new PhysicalEquipmentUsageProjection() {

            @Override
            public Double getTotalQuantity() {
                return total;
            }

            @Override
            public Double getByodQuantity() {
                return byod;
            }

            @Override
            public Double getCopeQuantity() {
                return cope;
            }
        };
    }

    private void mockDeviceTypes() {

        when(referentialGetService.countItemImpactsForWorkspace(3L))
                .thenReturn(0L);

        when(referentialGetService.getItemTypes(null, "ORG", null))
                .thenReturn(List.of());

        when(referentialGetService.getItemTypes(null, null, null))
                .thenReturn(List.of(
                        createItemType("Laptop", "Devices"),
                        createItemType("Mobile phone", "Devices"),
                        createItemType("Tablet", "Devices"),
                        createItemType("Compute Server", "Infrastructure")
                ));

        when(outPhysicalEquipmentRepository
                .findDistinctEquipmentTypesByTaskId(524L))
                .thenReturn(List.of(
                        "Laptop",
                        "Mobile phone",
                        "Tablet",
                        "Compute Server"
                ));
    }

    @Test
    void getPhysicalEquipmentAvgAgeReturnsMappedIndicatorsWhenValidInventoryId() {
        Long inventoryId = 1L;
        Task task = new Task();
        task.setId(10L);
        List<InPhysicalEquipmentAvgAgeView> repositoryResult = List.of(InPhysicalEquipmentAvgAgeView.builder().id(1L).build());
        List<PhysicalEquipmentsAvgAgeBO> mappedResult = List.of(new PhysicalEquipmentsAvgAgeBO());

        when(taskRepository.findByInventoryAndLastCreationDate(any(Inventory.class))).thenReturn(Optional.of(task));
        when(avgAgeViewRepository.findPhysicalEquipmentAvgAgeIndicators(task.getId())).thenReturn(repositoryResult);
        when(mapper.inPhysicalEquipmentAvgAgetoDto(repositoryResult)).thenReturn(mappedResult);

        List<PhysicalEquipmentsAvgAgeBO> result = service.getPhysicalEquipmentAvgAge(inventoryId);

        assertEquals(mappedResult, result);
        verify(taskRepository).findByInventoryAndLastCreationDate(any(Inventory.class));
        verify(avgAgeViewRepository).findPhysicalEquipmentAvgAgeIndicators(task.getId());
        verify(mapper).inPhysicalEquipmentAvgAgetoDto(repositoryResult);
    }

    @Test
    void getPhysicalEquipmentAvgAgeThrowsExceptionWhenTaskNotFound() {
        Long inventoryId = 1L;

        when(taskRepository.findByInventoryAndLastCreationDate(any(Inventory.class))).thenReturn(Optional.empty());

        assertThrows(NoSuchElementException.class, () -> service.getPhysicalEquipmentAvgAge(inventoryId));
        verify(taskRepository).findByInventoryAndLastCreationDate(any(Inventory.class));
        verifyNoInteractions(avgAgeViewRepository, mapper);
    }

    @Test
    void getPhysicalEquipmentsLowImpactReturnsMappedIndicatorsWhenValidInputs() {
        String organization = "organization";
        Long workspaceId = 1L;
        Long inventoryId = 2L;
        Workspace workspace = new Workspace();
        workspace.setName("WorkName");
        List<InPhysicalEquipmentLowImpactView> repositoryResult = List.of(InPhysicalEquipmentLowImpactView.builder().build());
        List<PhysicalEquipmentLowImpactBO> mappedResult = List.of(new PhysicalEquipmentLowImpactBO());

        when(workspaceService.getWorkspaceById(workspaceId)).thenReturn(workspace);
        when(lowImpactViewRepository.findPhysicalEquipmentLowImpactIndicatorsByOrgId(inventoryId)).thenReturn(repositoryResult);
        when(mapper.inPhysicalEquipmentLowImpacttoDTO(repositoryResult)).thenReturn(mappedResult);

        List<PhysicalEquipmentLowImpactBO> result = service.getPhysicalEquipmentsLowImpact(organization, workspaceId, inventoryId);

        assertEquals(mappedResult, result);
        verify(workspaceService).getWorkspaceById(workspaceId);
        verify(lowImpactViewRepository).findPhysicalEquipmentLowImpactIndicatorsByOrgId(inventoryId);
        verify(mapper).inPhysicalEquipmentLowImpacttoDTO(repositoryResult);
    }

    @Test
    void getPhysicalEquipmentElecConsumptionReturnsMappedIndicatorsWhenValidInputs() {
        Long taskId = 1L;
        Long criteriaNumber = 2L;
        List<InPhysicalEquipmentElecConsumptionView> repositoryResult = List.of(InPhysicalEquipmentElecConsumptionView.builder().elecConsumption(32.0).build());
        List<PhysicalEquipmentElecConsumptionBO> mappedResult = List.of(new PhysicalEquipmentElecConsumptionBO());

        when(elecConsumptionViewRepository.findPhysicalEquipmentElecConsumptionIndicators(taskId, criteriaNumber)).thenReturn(repositoryResult);
        when(mapper.inPhysicalEquipmentElecConsumptionToDto(repositoryResult)).thenReturn(mappedResult);

        List<PhysicalEquipmentElecConsumptionBO> result = service.getPhysicalEquipmentElecConsumption(taskId, criteriaNumber);

        assertEquals(mappedResult, result);
        verify(elecConsumptionViewRepository).findPhysicalEquipmentElecConsumptionIndicators(taskId, criteriaNumber);
        verify(mapper).inPhysicalEquipmentElecConsumptionToDto(repositoryResult);
    }

    @ParameterizedTest
    @CsvSource({
            "40, 15, 15, 37.5, 37.5",
            "15, 15, 0, 100.0, 0.0",
            "10, 0, 10, 0.0, 100.0",
            "15, 0, 5, 0.0, 33.33333333333333",
            "40, 0, 0, 0.0, 0.0",
            "0, 0, 0, 0.0, 0.0"
    })
    void getPhysicalEquipmentUsageIndicators_shouldCalculatePercentages(
            double total,
            double byod,
            double cope,
            double expectedByod,
            double expectedCope) {

        mockDeviceTypes();

        List<String> deviceTypes =
                List.of("Laptop", "Mobile phone", "Tablet");

        List<String> all = List.of("All");

        when(outPhysicalEquipmentRepository.findUsageQuantitiesByTaskId(
                524L, deviceTypes, all, all, all, all))
                .thenReturn(createUsageProjection(total, byod, cope));

        var result = service.getPhysicalEquipmentUsageIndicators(
                "ORG", 3L, 524L,
                null, null, null, null);

        assertEquals(expectedByod, result.getByodPercentage(), 0.000001);
        assertEquals(expectedCope, result.getCopePercentage(), 0.000001);

        verify(outPhysicalEquipmentRepository)
                .findUsageQuantitiesByTaskId(
                        524L, deviceTypes, all, all, all, all);
    }

    @Test
    void getPhysicalEquipmentUsageIndicators_shouldApplySelectedFilters() {

        mockDeviceTypes();

        List<String> countries = List.of("France");
        List<String> entities = List.of("Finance");
        List<String> equipments = List.of("Laptop", "Tablet");
        List<String> statuses = List.of("In use");

        List<String> deviceTypes =
                List.of("Laptop", "Mobile phone", "Tablet");

        when(outPhysicalEquipmentRepository.findUsageQuantitiesByTaskId(
                524L,
                deviceTypes,
                countries,
                entities,
                equipments,
                statuses))
                .thenReturn(createUsageProjection(15.0, 0.0, 15.0));

        var result = service.getPhysicalEquipmentUsageIndicators(
                "ORG",
                3L,
                524L,
                countries,
                entities,
                equipments,
                statuses);

        assertEquals(0.0, result.getByodPercentage(), 0.000001);
        assertEquals(100.0, result.getCopePercentage(), 0.000001);

        verify(outPhysicalEquipmentRepository)
                .findUsageQuantitiesByTaskId(
                        524L,
                        deviceTypes,
                        countries,
                        entities,
                        equipments,
                        statuses);
    }

    @Test
    void getPhysicalEquipmentUsageIndicators_shouldReturnZeroWhenNoDevices() {

        when(referentialGetService.countItemImpactsForWorkspace(3L))
                .thenReturn(0L);

        when(referentialGetService.getItemTypes(null, "ORG", null))
                .thenReturn(List.of());

        when(referentialGetService.getItemTypes(null, null, null))
                .thenReturn(List.of(
                        createItemType("Compute Server", "Infrastructure")
                ));

        when(outPhysicalEquipmentRepository
                .findDistinctEquipmentTypesByTaskId(524L))
                .thenReturn(List.of("Compute Server"));

        var result = service.getPhysicalEquipmentUsageIndicators(
                "ORG", 3L, 524L,
                null, null, null, null);

        assertEquals(0.0, result.getByodPercentage(), 0.000001);
        assertEquals(0.0, result.getCopePercentage(), 0.000001);

        verify(outPhysicalEquipmentRepository, never())
                .findUsageQuantitiesByTaskId(
                        anyLong(), anyList(), anyList(),
                        anyList(), anyList(), anyList());
    }

    @Test
    void getPhysicalEquipmentUsageIndicators_shouldReturnZeroWhenFilterDeselected() {

        var result = service.getPhysicalEquipmentUsageIndicators(
                "ORG",
                3L,
                524L,
                null,
                null,
                List.of("!None"),
                null);

        assertEquals(0.0, result.getByodPercentage(), 0.000001);
        assertEquals(0.0, result.getCopePercentage(), 0.000001);

        verifyNoInteractions(
                outPhysicalEquipmentRepository,
                referentialGetService);
    }

    @Test
    void getPhysicalEquipmentUsageIndicators_shouldPreferWorkspaceReferential() {

        when(referentialGetService.countItemImpactsForWorkspace(3L))
                .thenReturn(1L);

        when(referentialGetService.getItemTypesForWorkspace(null, 3L))
                .thenReturn(List.of(
                        createItemType("Laptop", "Infrastructure")
                ));

        when(referentialGetService.getItemTypes(null, "ORG", null))
                .thenReturn(List.of(
                        createItemType("Laptop", "Devices")
                ));

        when(referentialGetService.getItemTypes(null, null, null))
                .thenReturn(List.of(
                        createItemType("Laptop", "Devices"),
                        createItemType("Tablet", "Devices")
                ));

        when(outPhysicalEquipmentRepository
                .findDistinctEquipmentTypesByTaskId(524L))
                .thenReturn(List.of("Laptop", "Tablet"));

        List<String> all = List.of("All");

        when(outPhysicalEquipmentRepository.findUsageQuantitiesByTaskId(
                524L,
                List.of("Tablet"),
                all, all, all, all))
                .thenReturn(createUsageProjection(10.0, 0.0, 10.0));

        var result = service.getPhysicalEquipmentUsageIndicators(
                "ORG", 3L, 524L,
                null, null, null, null);

        assertEquals(0.0, result.getByodPercentage(), 0.000001);
        assertEquals(100.0, result.getCopePercentage(), 0.000001);

        verify(outPhysicalEquipmentRepository)
                .findUsageQuantitiesByTaskId(
                        524L,
                        List.of("Tablet"),
                        all, all, all, all);
    }
}
