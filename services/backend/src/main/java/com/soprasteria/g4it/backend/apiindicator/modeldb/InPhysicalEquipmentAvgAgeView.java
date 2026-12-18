/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiindicator.modeldb;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.experimental.SuperBuilder;

import java.io.Serializable;

@SqlResultSetMapping(
        name = "InPhysicalEquipmentAvgAgeIndicatorsMapping",
        classes = @ConstructorResult(
                targetClass = InPhysicalEquipmentAvgAgeView.class,
                columns = {
                        @ColumnResult(name = "id", type = Long.class),
                        @ColumnResult(name = "country"),
                        @ColumnResult(name = "type"),
                        @ColumnResult(name = "nom_entite"),
                        @ColumnResult(name = "statut"),
                        @ColumnResult(name = "poids", type = Double.class),
                        @ColumnResult(name = "age_moyen", type = Double.class),
                        @ColumnResult(name = "level"),
                        @ColumnResult(name = "impact_unit"),
                        @ColumnResult(name = "upstream_lifespan_avg", type = Double.class),
                        @ColumnResult(name = "downstream_lifespan_avg", type = Double.class)
                }
        )
)

@NamedNativeQuery(name = "InPhysicalEquipmentAvgAgeView.findPhysicalEquipmentAvgAgeIndicators",
        resultSetMapping = "InPhysicalEquipmentAvgAgeIndicatorsMapping", query = """
        WITH equipment_lifespan AS (
                            SELECT
                                reference,
                                location,
                                equipment_type,
                                common_filters,
                                filters,
                                level,
                                impact_unit,
                                MAX(quantity) AS quantity,
                                MAX(lifespan) AS lifespan,
                                MAX(upstream_lifespan) AS upstream_lifespan,
                                MAX(downstream_lifespan) AS downstream_lifespan,
                                MAX(internal_usage_lifespan) AS internal_usage_lifespan
                            FROM out_physical_equipment
                            WHERE task_id = :taskId
                              AND status_indicator = 'OK'
                              AND (level = '2-Equipement' OR level IS NULL)
                              AND (impact_unit = 'Item' OR impact_unit IS NULL)
                            GROUP BY
                                reference,
                                location,
                                equipment_type,
                                common_filters,
                                filters,
                                level,
                                impact_unit,
                                upstream_lifespan,
                                downstream_lifespan,
                                internal_usage_lifespan
                        )
                        SELECT
                            ROW_NUMBER() OVER ()          AS id,
                            location                      AS country,
                            equipment_type                AS type,
                            common_filters[1]             AS nom_entite,
                            filters[1]                    AS statut,
                            SUM(quantity)                 AS poids,
                            SUM(COALESCE(internal_usage_lifespan, 0) * quantity)
                            / NULLIF(SUM(quantity), 0) AS age_moyen,
                            level                         AS level,
                            impact_unit                 AS impact_unit,
                            SUM(COALESCE(upstream_lifespan, 0) * quantity)
                                / NULLIF(SUM(quantity), 0) AS upstream_lifespan_avg,
                            
                            SUM(COALESCE(downstream_lifespan, 0) * quantity)
                                / NULLIF(SUM(quantity), 0) AS downstream_lifespan_avg
                        FROM equipment_lifespan
                        GROUP BY
                            location,
                            equipment_type,
                            common_filters,
                            filters,
                            level,
                            impact_unit;
        """)
@Data
@Entity
@SuperBuilder
@AllArgsConstructor
public class InPhysicalEquipmentAvgAgeView implements Serializable {

    @Id
    private Long id;

    private String country;

    private String type;

    private String nomEntite;

    private String statut;

    private Double poids;

    private Double ageMoyen;

    private String level;

    private String  impactUnit;

    private Double upstreamLifespanAvg;

    private Double downstreamLifespanAvg;

}
