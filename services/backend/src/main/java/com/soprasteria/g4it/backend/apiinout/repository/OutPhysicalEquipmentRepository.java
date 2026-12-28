/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiinout.repository;

import com.soprasteria.g4it.backend.apiinout.modeldb.OutPhysicalEquipment;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import org.springframework.data.domain.Pageable;
/**
 * Out OutPhysical Equipment JPA repository.
 */
@Repository
public interface OutPhysicalEquipmentRepository extends JpaRepository<OutPhysicalEquipment, Long> {

    List<OutPhysicalEquipment> findByTaskId(Long taskId, Pageable pageable);

    @Transactional
    @Modifying
    void deleteByTaskId(Long taskId);

    // In OutPhysicalEquipmentRepository
    @Query("SELECT o.criterion, o FROM OutPhysicalEquipment o WHERE o.taskId = :taskId")
    List<Object[]> findCriterionAndEquipmentByTaskId(@Param("taskId") Long taskId);

    @Query("""
        SELECT o.criterion, o
        FROM OutPhysicalEquipment o
        WHERE o.taskId = :taskId
    """)
    List<Object[]> findCriterionAndEquipmentByTaskId(
            @Param("taskId") Long taskId,
            Pageable pageable);

    @Query("""
    SELECT DISTINCT o.source
        FROM OutPhysicalEquipment o
        WHERE o.taskId = :taskId
        AND o.source IS NOT NULL
""")
    List<String> findDistinctSourcesByTaskId(@Param("taskId") Long taskId);

    List<OutPhysicalEquipment> findByTaskIdOrderByIdAsc(
            Long taskId,
            Pageable pageable);

    @Query("""
        SELECT DISTINCT o.equipmentType
        FROM OutPhysicalEquipment o
        WHERE o.taskId = :taskId
          AND o.equipmentType IS NOT NULL
        """)
    List<String> findDistinctEquipmentTypesByTaskId(
            @Param("taskId") Long taskId);

    @Query(value = """
        WITH selected_slice AS (
            SELECT criterion, lifecycle_step
            FROM out_physical_equipment
            WHERE task_id = :taskId
              AND equipment_type IN (:deviceTypes)
            GROUP BY criterion, lifecycle_step
            ORDER BY SUM(COALESCE(quantity, 0)) DESC,
                     criterion,
                     lifecycle_step
            LIMIT 1
        )
        SELECT
            COALESCE(SUM(o.quantity), 0) AS "totalQuantity",

            COALESCE(SUM(
                CASE WHEN o.usage_context = 'BYOD'
                     THEN o.quantity ELSE 0 END
            ), 0) AS "byodQuantity",

            COALESCE(SUM(
                CASE WHEN o.usage_context = 'COPE'
                     THEN o.quantity ELSE 0 END
            ), 0) AS "copeQuantity"

        FROM out_physical_equipment o
        JOIN selected_slice s
          ON o.criterion IS NOT DISTINCT FROM s.criterion
          AND o.lifecycle_step IS NOT DISTINCT FROM s.lifecycle_step

        WHERE o.task_id = :taskId
          AND o.equipment_type IN (:deviceTypes)

          AND (
              'All' IN (:countries)
              OR COALESCE(NULLIF(BTRIM(o.location), ''), '!Empty')
                 IN (:countries)
          )
          AND (
              'All' IN (:entities)
              OR COALESCE(NULLIF(BTRIM(o.common_filters[1]), ''), '!Empty')
                 IN (:entities)
          )
          AND (
              'All' IN (:equipments)
              OR COALESCE(NULLIF(BTRIM(o.equipment_type), ''), '!Empty')
                 IN (:equipments)
          )
          AND (
              'All' IN (:statuses)
              OR COALESCE(NULLIF(BTRIM(o.filters[1]), ''), '!Empty')
                 IN (:statuses)
          )
        """, nativeQuery = true)
    PhysicalEquipmentUsageProjection findUsageQuantitiesByTaskId(
            @Param("taskId") Long taskId,
            @Param("deviceTypes") List<String> deviceTypes,
            @Param("countries") List<String> countries,
            @Param("entities") List<String> entities,
            @Param("equipments") List<String> equipments,
            @Param("statuses") List<String> statuses);

}

