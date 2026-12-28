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
import com.soprasteria.g4it.backend.apiindicator.modeldb.InPhysicalEquipmentLowImpactView;
import com.soprasteria.g4it.backend.apiindicator.repository.InPhysicalEquipmentAvgAgeViewRepository;
import com.soprasteria.g4it.backend.apiindicator.repository.InPhysicalEquipmentElecConsumptionViewRepository;
import com.soprasteria.g4it.backend.apiindicator.repository.InPhysicalEquipmentLowImpactViewRepository;
import com.soprasteria.g4it.backend.apiindicator.utils.TypeUtils;
import com.soprasteria.g4it.backend.apiinventory.modeldb.Inventory;
import com.soprasteria.g4it.backend.apiuser.business.WorkspaceService;
import com.soprasteria.g4it.backend.apiuser.modeldb.Workspace;
import com.soprasteria.g4it.backend.common.task.modeldb.Task;
import com.soprasteria.g4it.backend.common.task.repository.TaskRepository;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.soprasteria.g4it.backend.apiindicator.model.PhysicalEquipmentUsageIndicatorsBO;
import com.soprasteria.g4it.backend.apiinout.repository.OutPhysicalEquipmentRepository;
import com.soprasteria.g4it.backend.apireferential.business.ReferentialGetService;
import com.soprasteria.g4it.backend.server.gen.api.dto.ItemTypeRest;

import java.util.HashMap;
import java.util.Map;

import java.util.List;

/**
 * Physical Equipment indicator Service.
 */
@Service
@AllArgsConstructor
@Slf4j
public class PhysicalEquipmentIndicatorService {

    @Autowired
    private InPhysicalEquipmentAvgAgeViewRepository inPhysicalEquipmentAvgAgeViewRepository;

    @Autowired
    private InPhysicalEquipmentLowImpactViewRepository inPhysicalEquipmentLowImpactViewRepository;

    @Autowired
    private OutPhysicalEquipmentRepository outPhysicalEquipmentRepository;

    @Autowired
    private ReferentialGetService referentialGetService;

    @Autowired
    private InPhysicalEquipmentElecConsumptionViewRepository inPhysicalEquipmentElecConsumptionViewRepository;

    /**
     * Physical equipment indicators mapper.
     */
    @Autowired
    private PhysicalEquipmentIndicatorMapper physicalEquipmentIndicatorMapper;

    /**
     * The Workspace Service
     */
    @Autowired
    private WorkspaceService workspaceService;

    /**
     * The LowImpact Service
     */
    @Autowired
    private LowImpactService lowImpactService;

    @Autowired
    private TaskRepository taskRepository;

    private static final String DEVICES_CATEGORY = "Devices";
    private static final String ALL_FILTER = "All";
    private static final String NONE_FILTER = "!None";

    /**
     * Retrieve average age indicators.
     *
     * @param inventoryId the inventory id.
     * @return average age indicators.
     */
    public List<PhysicalEquipmentsAvgAgeBO> getPhysicalEquipmentAvgAge(final Long inventoryId) {
        Task task = taskRepository.findByInventoryAndLastCreationDate(Inventory.builder().id(inventoryId).build()).orElseThrow();
        var result = inPhysicalEquipmentAvgAgeViewRepository.findPhysicalEquipmentAvgAgeIndicators(task.getId());

        return physicalEquipmentIndicatorMapper.inPhysicalEquipmentAvgAgetoDto(result);
    }


    /**
     * Retrieve low impact indicators.
     *
     * @param organization     the organization.
     * @param workspaceId the workspace id.
     * @param inventoryId    the inventory id.
     * @return low impact indicators.
     */
    public List<PhysicalEquipmentLowImpactBO> getPhysicalEquipmentsLowImpact(final String organization, final Long workspaceId, final Long inventoryId) {

        final Workspace linkedWorkspace = workspaceService.getWorkspaceById(workspaceId);

        final List<InPhysicalEquipmentLowImpactView> indicators = inPhysicalEquipmentLowImpactViewRepository.findPhysicalEquipmentLowImpactIndicatorsByOrgId(inventoryId);
        indicators.forEach(indicator -> {
                    indicator.setType(TypeUtils.getShortType(organization, linkedWorkspace.getName(), indicator.getType()));
                    indicator.setLowImpact(lowImpactService.isLowImpact(indicator.getCountry(),workspaceId));
                }
        );
        return physicalEquipmentIndicatorMapper.inPhysicalEquipmentLowImpacttoDTO(indicators);
    }

    /**
     * Retrieve electric consumption of physical equipments
     *
     * @param taskId the taskId
     * @return electric consumption indicators
     */
    public List<PhysicalEquipmentElecConsumptionBO> getPhysicalEquipmentElecConsumption(final Long taskId, final Long criteriaNumber) {
        final var indicators = inPhysicalEquipmentElecConsumptionViewRepository.findPhysicalEquipmentElecConsumptionIndicators(taskId, criteriaNumber);

        return physicalEquipmentIndicatorMapper.inPhysicalEquipmentElecConsumptionToDto(indicators);
    }

    public PhysicalEquipmentUsageIndicatorsBO getPhysicalEquipmentUsageIndicators(
            final String organization,
            final Long workspaceId,
            final Long taskId,
            final List<String> countries,
            final List<String> entities,
            final List<String> equipments,
            final List<String> statuses) {

        List<String> countryFilters = normalizeFilter(countries);
        List<String> entityFilters = normalizeFilter(entities);
        List<String> equipmentFilters = normalizeFilter(equipments);
        List<String> statusFilters = normalizeFilter(statuses);

        if (countryFilters.contains(NONE_FILTER)
                || entityFilters.contains(NONE_FILTER)
                || equipmentFilters.contains(NONE_FILTER)
                || statusFilters.contains(NONE_FILTER)) {
            return new PhysicalEquipmentUsageIndicatorsBO(0.0, 0.0);
        }

        List<String> deviceTypes = getDeviceTypes(
                organization, workspaceId, taskId);

        if (deviceTypes.isEmpty()) {
            return new PhysicalEquipmentUsageIndicatorsBO(0.0, 0.0);
        }

        var quantities =
                outPhysicalEquipmentRepository.findUsageQuantitiesByTaskId(
                        taskId,
                        deviceTypes,
                        countryFilters,
                        entityFilters,
                        equipmentFilters,
                        statusFilters);

        double totalQuantity = quantities.getTotalQuantity();

        if (totalQuantity <= 0) {
            return new PhysicalEquipmentUsageIndicatorsBO(0.0, 0.0);
        }

        double byodPercentage =
                quantities.getByodQuantity() / totalQuantity * 100;

        double copePercentage =
                quantities.getCopeQuantity() / totalQuantity * 100;

        return new PhysicalEquipmentUsageIndicatorsBO(
                byodPercentage,
                copePercentage);
    }

    private List<String> getDeviceTypes(
            final String organization,
            final Long workspaceId,
            final Long taskId) {

        Map<String, ItemTypeRest> itemTypes = new HashMap<>();

        if (referentialGetService.countItemImpactsForWorkspace(workspaceId) > 0) {
            referentialGetService
                    .getItemTypesForWorkspace(null, workspaceId)
                    .forEach(item -> itemTypes.putIfAbsent(
                            item.getType(), item));
        }

        referentialGetService
                .getItemTypes(null, organization, null)
                .forEach(item -> itemTypes.putIfAbsent(
                        item.getType(), item));

        referentialGetService
                .getItemTypes(null, null, null)
                .forEach(item -> itemTypes.putIfAbsent(
                        item.getType(), item));

        return outPhysicalEquipmentRepository
                .findDistinctEquipmentTypesByTaskId(taskId)
                .stream()
                .filter(type -> {
                    ItemTypeRest itemType = itemTypes.get(type);

                    return itemType != null
                            && DEVICES_CATEGORY.equalsIgnoreCase(
                            itemType.getItemCategory());
                })
                .toList();
    }

    private List<String> normalizeFilter(final List<String> filters) {

        if (filters == null || filters.contains(ALL_FILTER)) {
            return List.of(ALL_FILTER);
        }

        if (filters.isEmpty() || filters.contains(NONE_FILTER)) {
            return List.of(NONE_FILTER);
        }

        return filters;
    }
}
