/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiloadinputfiles.mapper;

import com.soprasteria.g4it.backend.common.error.ErrorConstants;
import com.soprasteria.g4it.backend.common.utils.InfrastructureType;
import com.soprasteria.g4it.backend.exception.AsyncTaskException;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InApplicationRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InDatacenterRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InNonItActivityRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InPhysicalEquipmentRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InVirtualEquipmentRest;
import org.apache.commons.csv.CSVRecord;
import org.mapstruct.Mapper;

import java.time.LocalDateTime;
import java.util.List;

import static com.soprasteria.g4it.backend.common.utils.CsvUtils.*;

@Mapper(componentModel = "spring")
public interface CsvToInMapper {

    /**
     * From Csv import to Rest
     */
    default InDatacenterRest csvInDatacenterToRest(CSVRecord csvRecord, final Long inventoryId, String digitalServiceVersionUid) {
        final String pueValue = read(csvRecord, "pue");
        if (pueValue != null && pueValue.contains(",")) {
            throw new AsyncTaskException(ErrorConstants.INVALID_DECIMAL_NUMBER_FORMAT);
        }

        return InDatacenterRest.builder()
                .name(read(csvRecord, "nomCourtDatacenter"))
                .inventoryId(inventoryId)
                .digitalServiceVersionUid(digitalServiceVersionUid)
                .fullName(read(csvRecord, "nomLongDatacenter"))
                .pue(pueValue!=null? Double.valueOf(pueValue):null)
                .location(read(csvRecord, "localisation"))
                .creationDate(LocalDateTime.now())
                .commonFilters(List.of(read(csvRecord, "nomEntite", "")))
                .build();
    }

    default InPhysicalEquipmentRest csvInPhysicalEquipmentToRest(CSVRecord csvRecord, final Long inventoryId, String digitalServiceVersionUid) {
        final String quantityValue = read(csvRecord, "quantite");
        final String consoElecAnnulledValue = read(csvRecord, "consoElecAnnuelle");
        final String internalLifespanValue = read(csvRecord, "dureeUsageInterne");
        final String upstreamLifespanValue = read(csvRecord, "dureeVieAmont");
        final String downstreamLifespanValue = read(csvRecord, "dureeVieAval");
        if ((quantityValue != null && quantityValue.contains(",")) || (consoElecAnnulledValue != null && consoElecAnnulledValue.contains(",")) ) {
            throw new AsyncTaskException(ErrorConstants.INVALID_DECIMAL_NUMBER_FORMAT);
        }
        return InPhysicalEquipmentRest.builder()
                .name(read(csvRecord, "nomEquipementPhysique"))
                .inventoryId(inventoryId)
                .digitalServiceVersionUid(digitalServiceVersionUid)
                .datacenterName(read(csvRecord, "nomCourtDatacenter"))
                .location(read(csvRecord, "paysDUtilisation"))
                .quantity(quantityValue!=null?Double.valueOf(quantityValue):null)
                .type(read(csvRecord, "type"))
                .model(read(csvRecord, "modele"))
                .durationHour(readDouble(csvRecord, "dureeUtilisation"))
                .datePurchase(readLocalDate(csvRecord, "dateAchat"))
                .dateWithdrawal(readLocalDate(csvRecord, "dateRetrait"))
                .internalUsageLifespan(parseLifespan(internalLifespanValue))
                .upstreamLifespan(parseLifespan(upstreamLifespanValue))
                .downstreamLifespan(parseLifespan(downstreamLifespanValue))
                .source(read(csvRecord, "nomSourceDonnee"))
                .cpuCoreNumber(readDouble(csvRecord, "nbCoeur"))
                .sizeDiskGb(readDouble(csvRecord, "tailleDuDisque"))
                .electricityConsumption(consoElecAnnulledValue!=null? Double.valueOf(consoElecAnnulledValue):null)
                .numberOfUsers(readDouble(csvRecord, "nombreUtilisateur"))
                .creationDate(LocalDateTime.now())
                .filters(List.of(read(csvRecord, "statut", "")))
                .commonFilters(List.of(read(csvRecord, "nomEntite", "")))
                .sizeMemoryGb(readDouble(csvRecord, "tailleMemoire"))
                .build();
    }

    default InVirtualEquipmentRest csvInVirtualEquipmentToRest(CSVRecord csvRecord, final Long inventoryId, String digitalServiceVersionUid) {

        final String consoElecAnnValue = read(csvRecord, "consoElecAn");
        final String cleRepartitionValue = read(csvRecord, "cleRepartition");
        final String vcpuValue = read(csvRecord, "vCPU");
        final String capaciteStockageValue = read(csvRecord, "capaciteStockage");
        final String dureeUtilisationAnnuelleValue = read(csvRecord, "dureeUtilisationAnnuelle");
        final String chargeMoyValue = read(csvRecord, "chargeMoy");

        if((consoElecAnnValue!=null && consoElecAnnValue.contains(",")) || (cleRepartitionValue != null && cleRepartitionValue.contains(","))
                || (vcpuValue != null && vcpuValue.contains(","))
                || (capaciteStockageValue != null && capaciteStockageValue.contains(","))
                || (dureeUtilisationAnnuelleValue != null && dureeUtilisationAnnuelleValue.contains(","))
                || (chargeMoyValue != null && chargeMoyValue.contains(","))) {
            throw new AsyncTaskException(ErrorConstants.INVALID_DECIMAL_NUMBER_FORMAT);
        }

        Double workload = chargeMoyValue != null? Double.parseDouble(chargeMoyValue):null;

        return InVirtualEquipmentRest.builder()
                .name(read(csvRecord, "nomEquipementVirtuel"))
                .inventoryId(inventoryId)
                .digitalServiceVersionUid(digitalServiceVersionUid)
                .physicalEquipmentName(read(csvRecord, "nomEquipementPhysique"))
                .quantity(readDouble(csvRecord, "quantite", 1d))
                .type(read(csvRecord, "typeEqv"))
                .vcpuCoreNumber(vcpuValue!=null?Double.valueOf(vcpuValue):null)
                .sizeDiskGb(capaciteStockageValue!=null?Double.valueOf(capaciteStockageValue):null)
                .allocationFactor(cleRepartitionValue!=null?Double.valueOf(cleRepartitionValue):null)
                .electricityConsumption(consoElecAnnValue != null ? Double.valueOf(consoElecAnnValue) : null)
                .infrastructureType(read(csvRecord, "typeInfrastructure", InfrastructureType.NON_CLOUD_SERVERS.name()))
                .provider(read(csvRecord, "provider"))
                .instanceType(read(csvRecord, "typeInstance"))
                .location(read(csvRecord, "location"))
                .durationHour(dureeUtilisationAnnuelleValue!=null?Double.valueOf(dureeUtilisationAnnuelleValue):null)
                .workload(workload == null ? null : workload / 100.0)
                .creationDate(LocalDateTime.now())
                .filters(List.of(read(csvRecord, "cluster", "")))
                .commonFilters(List.of(read(csvRecord, "nomEntite", "")))
                .build();
    }

    default InApplicationRest csvInApplicationToRest(CSVRecord csvRecord, final Long inventoryId) {
        return InApplicationRest.builder()
                .name(read(csvRecord, "nomApplication"))
                .inventoryId(inventoryId)
                .environment(read(csvRecord, "typeEnvironnement"))
                .virtualEquipmentName(read(csvRecord, "nomEquipementVirtuel"))
                .physicalEquipmentName(read(csvRecord, "nomEquipementPhysique"))
                .creationDate(LocalDateTime.now())
                .filters(List.of(
                        read(csvRecord, "domaine", "Unknown"),
                        read(csvRecord, "sousDomaine", "Unknown")
                ))
                .commonFilters(List.of(read(csvRecord, "nomEntite", "")))
                .build();
    }

    default InAiServiceRest csvInAiServiceToRest(CSVRecord csvRecord, final Long inventoryId) {
        final String outputTokensValue = read(csvRecord, "outputTokens");
        Long outputTokens = null;
        if (outputTokensValue != null) {
            try {
                outputTokens = Long.valueOf(outputTokensValue.trim());
            } catch (NumberFormatException e) {
                throw new AsyncTaskException(ErrorConstants.INVALID_INTEGER_NUMBER_FORMAT);
            }
        }

        return InAiServiceRest.builder()
                .serviceName(read(csvRecord, "serviceName"))
                .inventoryId(inventoryId)
                .provider(read(csvRecord, "provider"))
                .model(read(csvRecord, "model"))
                .outputTokens(outputTokens)
                .location(read(csvRecord, "location"))
                .commonFilters(List.of(read(csvRecord, "nomEntite", "")))
                .source(read(csvRecord, "nomSourceDonnee"))
                .creationDate(LocalDateTime.now())
                .lastUpdateDate(LocalDateTime.now())
                .build();
    }

    default InNonItActivityRest csvInNonItActivityToRest(CSVRecord csvRecord, final Long inventoryId) {
        final String quantityValue = read(csvRecord, "quantite");
        Long quantity = null;
        if (quantityValue != null) {
            try {
                quantity = Long.valueOf(quantityValue.trim());
            } catch (NumberFormatException e) {
                throw new AsyncTaskException(ErrorConstants.NON_IT_ACTIVITY_INVALID_QUANTITY);
            }
        }

        return InNonItActivityRest.builder()
                .activityName(read(csvRecord, "nomActivite"))
                .inventoryId(inventoryId)
                .reference(read(csvRecord, "refActivite"))
                .quantity(quantity)
                .entity(read(csvRecord, "nomEntite"))
                .source(read(csvRecord, "nomSourceDonnee"))
                .creationDate(LocalDateTime.now())
                .lastUpdateDate(LocalDateTime.now())
                .build();
    }

    default Double parseLifespan(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        String trimmedValue = value.trim();

        if (!trimmedValue.matches("\\d+(\\.\\d+)?")) {
            return null;
        }

        return Double.valueOf(trimmedValue);
    }

    default boolean isValidLifespan(String value) {
        return value == null || value.isBlank()
                || value.trim().matches("\\d+(\\.\\d+)?");
    }
}
