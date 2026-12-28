/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiindicator.business;

import com.soprasteria.g4it.backend.apiindicator.mapper.ApplicationIndicatorMapper;
import com.soprasteria.g4it.backend.apiindicator.mapper.EquipmentIndicatorMapper;
import com.soprasteria.g4it.backend.apiindicator.model.*;
import com.soprasteria.g4it.backend.apiindicator.utils.CriteriaUtils;
import com.soprasteria.g4it.backend.apiindicator.utils.LifecycleStepUtils;
import com.soprasteria.g4it.backend.apiinout.modeldb.OutApplication;
import com.soprasteria.g4it.backend.apiinout.modeldb.OutPhysicalEquipment;
import com.soprasteria.g4it.backend.apiinout.repository.OutApplicationRepository;
import com.soprasteria.g4it.backend.apiinout.repository.OutPhysicalEquipmentRepository;
import com.soprasteria.g4it.backend.apiinout.repository.projection.ApplicationIndicatorRowProjection;
import com.soprasteria.g4it.backend.apiuser.business.WorkspaceService;
import com.soprasteria.g4it.backend.common.utils.Constants;
import com.soprasteria.g4it.backend.common.utils.StringUtils;
import com.soprasteria.g4it.backend.external.boavizta.business.BoaviztapiService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;


/**
 * Indicator Service.
 */
@Service
@AllArgsConstructor
@Slf4j
public class IndicatorService {

    @Autowired
    private DataCenterIndicatorService dataCenterIndicatorService;

    @Autowired
    private PhysicalEquipmentIndicatorService physicalEquipmentIndicatorService;

    @Autowired
    private VirtualEquipmentIndicatorService virtualEquipmentIndicatorService;

    @Autowired
    private EquipmentIndicatorMapper equipmentIndicatorMapper;

    @Autowired
    private ApplicationIndicatorMapper applicationIndicatorMapper;

    @Autowired
    private WorkspaceService workspaceService;

    @Autowired
    private OutPhysicalEquipmentRepository outPhysicalEquipmentRepository;

    @Autowired
    private OutApplicationRepository outApplicationRepository;

    @Autowired
    private BoaviztapiService boaviztapiService;

    /**
     * Set containing the criteria, used to compute the virtual equipment
     * low-impact country quartiles (same source as {@link LowImpactService}).
     */
    @Value("${g4it.criteria}")
    private Set<String> criterias;

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Retrieve equipment indicators.
     *
     * @param taskId the task id.
     * @return indicator by criteria.
     */
    @Transactional(readOnly = true)
    public Map<String, EquipmentIndicatorBO> getEquipmentIndicators(final Long taskId) {

        // Convert each row to its lightweight DTO as soon as it is fetched instead of
        // accumulating every OutPhysicalEquipment entity for the whole task in memory
        // before mapping, to avoid exhausting the heap on large inventories.
        Map<String, List<EquipmentImpactBO>> impactsByKey = new LinkedHashMap<>();
        Map<String, String> labelByKey = new LinkedHashMap<>();
        Map<String, String> unitByKey = new LinkedHashMap<>();

        int pageNumber = 0;
        while (true) {
            Pageable page = PageRequest.of(
                    pageNumber,
                    Constants.BATCH_SIZE_10000
            );

            List<Object[]> rows =
                    outPhysicalEquipmentRepository
                            .findCriterionAndEquipmentByTaskId(taskId, page);

            if (rows.isEmpty()) {
                break;
            }

            for (Object[] row : rows) {
                final String criterion = (String) row[0];
                final OutPhysicalEquipment equipment = (OutPhysicalEquipment) row[1];
                final String key = StringUtils.snakeToKebabCase(criterion);

                labelByKey.putIfAbsent(key, criterion);
                unitByKey.putIfAbsent(key, equipment.getUnit());
                impactsByKey.computeIfAbsent(key, k -> new ArrayList<>())
                        .add(equipmentIndicatorMapper.toImpact(equipment));
            }

            rows.clear();
            entityManager.clear();
            pageNumber++;
        }

        return impactsByKey.entrySet().stream()
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        e -> EquipmentIndicatorBO.builder()
                                .unit(unitByKey.get(e.getKey()))
                                .label(labelByKey.get(e.getKey()))
                                .impacts(e.getValue())
                                .build()
                ));
    }

    /**
     * Retrieve application indicators.
     *
     * @param taskId the task id.
     * @return indicator by criteria.
     */
    /*public List<ApplicationIndicatorBO<ApplicationImpactBO>> getApplicationIndicators(final Long taskId) {
        List<OutApplication> outApplications = outApplicationRepository.findByTaskId(taskId);
        outApplications.forEach(app -> app.setLifecycleStep(LifecycleStepUtils.getReverse(app.getLifecycleStep())));

        return applicationIndicatorMapper.toOutDto(outApplications);
    }*/

    @Transactional(readOnly = true)
    public List<ApplicationIndicatorBO<ApplicationImpactBO>> getApplicationIndicators(Long taskId) {

        List<OutApplication> resultOutApplication = new ArrayList<>();

        int pageNumber = 0;
        log.info("Fetching application indicators for taskId: {} batchsize: {}", taskId, Constants.BATCH_SIZE_50000);

        while (true){
            Pageable page = PageRequest.of(
                    pageNumber,
                    Constants.BATCH_SIZE_50000
            );

            List<OutApplication> outApplications = outApplicationRepository.findByTaskIdOrderByIdAsc(taskId, page);
            if(outApplications.isEmpty()){
                break;
            }
            resultOutApplication.addAll(outApplications);
            outApplications.clear();
            entityManager.clear();
            pageNumber++;
        }
        resultOutApplication.forEach(app -> app.setLifecycleStep(LifecycleStepUtils.getReverse(app.getLifecycleStep())));
        return applicationIndicatorMapper.toOutDto(resultOutApplication);
    }


    /**
     * §4.4/§4.4.1 - retrieve a single DB-side, aggregated page (WHERE +
     * GROUP BY applicationName/criterion/unit + SUM + LIMIT/OFFSET) of
     * application indicator rows, filtered by the shared dimensions, for the
     * table view. Replicates, 100% database-side, the grouping the Angular
     * frontend used to perform client-side before this endpoint existed - see
     * spec/applicationViewOptimizationFeature/solution.md §4.4.1.
     *
     * @param taskId   the task id.
     * @param filters  the shared filter dimensions.
     * @param pageable the page/size request.
     * @return the requested page.
     */
    public ApplicationIndicatorsPageBO getApplicationIndicatorsPage(final Long taskId,
                                                                     final ApplicationCriteriaFilterBO filters,
                                                                     final Pageable pageable) {
        final org.springframework.data.domain.Page<ApplicationIndicatorRowProjection> page =
                outApplicationRepository.findByTaskId(taskId, filters, pageable);

        return ApplicationIndicatorsPageBO.builder()
                .content(applicationIndicatorMapper.toRowBO(page.getContent()))
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .build();
    }

    /**
     * §4.1 - retrieve aggregated impact totals per criterion, filtered by the
     * shared dimensions. 100% database-side aggregation - see
     * spec/applicationViewOptimizationFeature/solution.md §4.1.
     *
     * @param taskId  the task id.
     * @param filters the shared filter dimensions.
     * @return one aggregated entry per matching criterion.
     */
    @org.springframework.cache.annotation.Cacheable(value = "applicationMultiCriteriaImpacts", key = "{#taskId, #filters}")
    public List<ApplicationMultiCriteriaImpactBO> getApplicationMultiCriteriaImpacts(final Long taskId,
                                                                                      final ApplicationCriteriaFilterBO filters) {
        return applicationIndicatorMapper.toMultiCriteriaImpactBO(
                outApplicationRepository.aggregateMultiCriteriaImpacts(taskId, filters));
    }

    /**
     * §4.2/§4.3 - retrieve the dual-axis (graphLevel x repartition) aggregation
     * for the graph view, including drill-down navigation. 100% database-side
     * aggregation - see spec/applicationViewOptimizationFeature/solution.md
     * §4.2/§4.3.
     *
     * @param taskId      the task id.
     * @param criteria    the criteria to aggregate.
     * @param graphLevel  the current drill/tree position (primary grouping).
     * @param repartition the fixed secondary breakdown axis.
     * @param filters     the shared + click-path filter dimensions.
     * @return one entry per requested criterion, with nested nodes/repartitions.
     */
    @org.springframework.cache.annotation.Cacheable(value = "applicationMultiCriteria",
            key = "{#taskId, #criteria, #graphLevel, #repartition, #filters}")
    public List<ApplicationMultiCriteriaBO> getApplicationMultiCriteriaIndicators(final Long taskId,
                                                                                   final List<String> criteria,
                                                                                   final GraphLevel graphLevel,
                                                                                   final RepartitionType repartition,
                                                                                   final ApplicationCriteriaFilterBO filters) {
        return applicationIndicatorMapper.toMultiCriteriaBO(
                outApplicationRepository.aggregateMultiCriteria(taskId, criteria, graphLevel, repartition, filters));
    }

     /**
     * Retrieve aggregated total and low-impact virtual equipment counts, filtered
     * by the shared dimensions. 100% database-side aggregation, replacing the
     * client-side reduce previously performed on the full virtualEquipmentsLowImpact
     * list (see {@link VirtualEquipmentIndicatorService#getVirtualEquipmentsLowImpact}).
     *
     * @param taskId      the task id.
     * @param inventoryId the inventory id.
     * @param workspaceId the workspace id.
     * @param filters     the shared filter dimensions.
     * @return the aggregated total and low-impact counts.
     */
    @org.springframework.cache.annotation.Cacheable(value = "virtualEquipmentLowImpactCount", key = "{#taskId, #inventoryId, #workspaceId, #filters}")
    public VirtualEquipmentLowImpactCountBO getVirtualEquipmentLowImpactCount(final Long taskId,
                                                                               final Long inventoryId,
                                                                               final Long workspaceId,
                                                                               final ApplicationCriteriaFilterBO filters) {
        final Map<String, String> countryToIso = boaviztapiService.getCountryMap();
        final String[] countryNames = countryToIso.keySet().toArray(new String[0]);
        final String[] isoCodes = countryToIso.values().toArray(new String[0]);

        final String[] criteria = criterias.stream()
                .map(criterion -> StringUtils.kebabToSnakeCase(CriteriaUtils.transformCriteriaNameToCriteriaKey(criterion)))
                .collect(Collectors.toSet())
                .toArray(new String[0]);

        return applicationIndicatorMapper.toVirtualEquipmentLowImpactCountBO(
                outApplicationRepository.countVirtualEquipmentLowImpact(
                        taskId, inventoryId, workspaceId, criteria, isoCodes, countryNames, filters));
    }

    /**
     * §4.0 - retrieve distinct environment/equipmentType/lifeCycle/domain/subDomain
     * values for the given task, used to populate the application view's filter
     * selectors.
     *
     * @param taskId the task id.
     * @return the distinct filter values.
     */
    @org.springframework.cache.annotation.Cacheable(value = "applicationFilters", key = "#taskId")
    public ApplicationFiltersBO getApplicationFilters(final Long taskId) {
        return applicationIndicatorMapper.toFiltersBO(outApplicationRepository.getDistinctFilters(taskId));
    }

    /**
     * Retrieve datacenter indicators.
     *
     * @param inventoryId the inventory id.
     * @return datacenter indicators.
     */
    public List<DataCentersInformationBO> getDataCenterIndicators(final Long inventoryId) {
        return dataCenterIndicatorService.getDataCenterIndicators(inventoryId);
    }

    /**
     * Retrieve average age indicators.
     *
     * @param inventoryId the inventory id.
     * @return average age indicators.
     */

    public List<PhysicalEquipmentsAvgAgeBO> getPhysicalEquipmentAvgAge(final long inventoryId) {
        return physicalEquipmentIndicatorService.getPhysicalEquipmentAvgAge(inventoryId);
    }

    /**
     * Retrieve low impact indicators.
     *
     * @param organization the organization.
     * @param workspaceId  the workspace id.
     * @param inventoryId  the inventory id.
     * @return low impact indicators.
     */
    public List<PhysicalEquipmentLowImpactBO> getPhysicalEquipmentsLowImpact(final String organization,
                                                                             final Long workspaceId,
                                                                             final Long inventoryId) {
        return physicalEquipmentIndicatorService.getPhysicalEquipmentsLowImpact(organization, workspaceId, inventoryId);
    }

    /**
     * Retrieve electric consumption of physical equipments
     *
     * @param taskId the task id
     * @return electric consumption indicators
     */
    public List<PhysicalEquipmentElecConsumptionBO> getPhysicalEquipmentElecConsumption(final Long taskId,
                                                                                        final Long criteriaNumber) {
        return physicalEquipmentIndicatorService.getPhysicalEquipmentElecConsumption(taskId, criteriaNumber);
    }

    public List<VirtualEquipmentLowImpactBO> getVirtualEquipmentsLowImpact(final String organization,
                                                                           final Long workspaceId,
                                                                           final Long inventoryId) {

        return virtualEquipmentIndicatorService.getVirtualEquipmentsLowImpact(organization, workspaceId, inventoryId);
    }

    public List<VirtualEquipmentElecConsumptionBO> getVirtualEquipmentElecConsumption(final Long taskId) {
        return virtualEquipmentIndicatorService.getVirtualEquipmentElecConsumption(taskId);
    }

    /**
     * Retrieve aggregated electricity consumption sum and virtual equipment
     * quantity sum, filtered by the shared dimensions. 100% database-side
     * aggregation, replacing the client-side reduce previously performed on the
     * full virtualEquipmentsElecConsumption list.
     *
     * @param taskId  the task id.
     * @param filters the shared filter dimensions.
     * @return the aggregated electricity consumption and quantity sums.
     */
    @org.springframework.cache.annotation.Cacheable(value = "virtualEquipmentElecConsumptionSum", key = "{#taskId, #filters}")
    public VirtualEquipmentElecConsumptionSumBO getVirtualEquipmentElecConsumptionSum(final Long taskId,
                                                                                       final ApplicationCriteriaFilterBO filters) {
        return applicationIndicatorMapper.toVirtualEquipmentElecConsumptionSumBO(
                outApplicationRepository.sumVirtualEquipmentElecConsumption(taskId, filters));
    }

    public PhysicalEquipmentUsageIndicatorsBO getPhysicalEquipmentUsageIndicators(
            final String organization,
            final Long workspaceId,
            final Long taskId,
            final List<String> countries,
            final List<String> entities,
            final List<String> equipments,
            final List<String> statuses) {

        return physicalEquipmentIndicatorService
                .getPhysicalEquipmentUsageIndicators(
                        organization,
                        workspaceId,
                        taskId,
                        countries,
                        entities,
                        equipments,
                        statuses);
    }

}
