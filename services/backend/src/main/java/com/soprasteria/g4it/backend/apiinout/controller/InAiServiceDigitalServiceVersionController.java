/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiinout.controller;

import com.soprasteria.g4it.backend.apidigitalservice.business.DigitalServiceVersionService;
import com.soprasteria.g4it.backend.apiinout.business.InAiServiceService;
import com.soprasteria.g4it.backend.server.gen.api.DigitalServiceVersionInputsAiServiceApiDelegate;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceRest;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.validation.annotation.Validated;

import java.util.List;

/**
 * Digital Service Version Input AI Service Controller.
 */
@Slf4j
@Service
@AllArgsConstructor
@Validated
public class InAiServiceDigitalServiceVersionController implements DigitalServiceVersionInputsAiServiceApiDelegate {

    /**
     * Service to access AI service input data.
     */
    private InAiServiceService inAiServiceService;
    private DigitalServiceVersionService digitalServiceVersionService;

    /**
     * {@inheritDoc}
     */
    @Override
    public ResponseEntity<InAiServiceRest> postDigitalServiceVersionInputsAiServicesRest(final String organization, final Long workspace, final String digitalServiceVersionUid, final InAiServiceRest inAiServiceRest) {
        digitalServiceVersionService.updateLastUpdateDate(digitalServiceVersionUid);
        return new ResponseEntity<>(inAiServiceService.createInAiServiceDigitalServiceVersion(digitalServiceVersionUid, inAiServiceRest), HttpStatus.CREATED);
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public ResponseEntity<List<InAiServiceRest>> getDigitalServiceVersionInputsAiServicesRest(final String organization, final Long workspace, final String digitalServiceVersionUid) {
        return ResponseEntity.ok().body(inAiServiceService.getByDigitalServiceVersion(digitalServiceVersionUid));
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public ResponseEntity<InAiServiceRest> getDigitalServiceVersionInputsAiServiceRest(final String organization, final Long workspace, final String digitalServiceVersionUid, final Long id) {
        return ResponseEntity.ok().body(inAiServiceService.getByDigitalServiceVersionAndId(digitalServiceVersionUid, id));
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public ResponseEntity<Void> deleteDigitalServiceVersionInputsAiServiceRest(final String organization, final Long workspace, final String digitalServiceVersionUid, final Long id) {
        digitalServiceVersionService.updateLastUpdateDate(digitalServiceVersionUid);
        inAiServiceService.deleteInAiService(digitalServiceVersionUid, id);
        return ResponseEntity.noContent().build();
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public ResponseEntity<InAiServiceRest> putDigitalServiceVersionInputsAiServiceRest(final String organization, final Long workspace, final String digitalServiceVersionUid, final Long id, final InAiServiceRest inAiServiceRest) {
        digitalServiceVersionService.updateLastUpdateDate(digitalServiceVersionUid);
        return new ResponseEntity<>(inAiServiceService.updateInAiService(digitalServiceVersionUid, id, inAiServiceRest), HttpStatus.OK);
    }
}
