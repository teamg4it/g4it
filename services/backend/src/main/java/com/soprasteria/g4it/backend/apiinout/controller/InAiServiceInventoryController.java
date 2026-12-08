/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiinout.controller;

import com.soprasteria.g4it.backend.apiinout.business.InAiServiceService;
import com.soprasteria.g4it.backend.server.gen.api.InventoryInputsAiServiceApiDelegate;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceViewRest;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.validation.annotation.Validated;

import java.util.List;

/**
 * Inventory Input AI Service Controller.
 */
@Slf4j
@Service
@AllArgsConstructor
@Validated
public class InAiServiceInventoryController implements InventoryInputsAiServiceApiDelegate {

    /**
     * Service to access AI service input data.
     */
    private InAiServiceService inAiServiceService;

    /**
     * {@inheritDoc}
     */
    @Override
    public ResponseEntity<List<InAiServiceViewRest>> getInventoryInputsAiServicesRest(final String organization,
                                                                                       final Long workspace,
                                                                                       final Long inventoryId) {
        return ResponseEntity.ok().body(inAiServiceService.getByInventory(inventoryId));
    }
}
