/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiinout.business;

import com.soprasteria.g4it.backend.apiinout.mapper.InAiServiceMapper;
import com.soprasteria.g4it.backend.apiinout.modeldb.InAiService;
import com.soprasteria.g4it.backend.apiinout.repository.InAiServiceRepository;
import com.soprasteria.g4it.backend.common.utils.Constants;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceViewRest;
import jakarta.persistence.EntityManager;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * Inventory Input AI Service Service.
 */
@Slf4j
@Service
@AllArgsConstructor
public class InAiServiceService {

    private InAiServiceRepository inAiServiceRepository;
    private InAiServiceMapper inAiServiceMapper;
    private EntityManager entityManager;

    /**
     * Get the AI services list linked to an inventory, with only selected fields
     * (serviceName, provider, outputTokens, location).
     *
     * @param inventoryId the inventory id
     * @return the AI service view list.
     */
    @Transactional(readOnly = true)
    public List<InAiServiceViewRest> getByInventory(final Long inventoryId) {

        List<InAiServiceViewRest> result = new ArrayList<>();
        int pageNumber = 0;

        log.info("Fetching InAiServices for inventoryId: {} batchsize: {}", inventoryId, Constants.BATCH_SIZE_50000);
        while (true) {
            Pageable page = PageRequest.of(pageNumber, Constants.BATCH_SIZE_50000);
            List<InAiService> aiServices = inAiServiceRepository.findByInventoryIdOrderByIdAsc(inventoryId, page);
            if (aiServices.isEmpty()) {
                break;
            }
            result.addAll(inAiServiceMapper.toViewRest(aiServices));
            entityManager.clear();
            pageNumber++;
        }
        return result;
    }
}
