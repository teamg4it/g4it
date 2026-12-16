/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiinout.business;

import com.soprasteria.g4it.backend.apidigitalservice.modeldb.DigitalServiceVersion;
import com.soprasteria.g4it.backend.apidigitalservice.repository.DigitalServiceVersionRepository;
import com.soprasteria.g4it.backend.apiinout.mapper.InAiServiceMapper;
import com.soprasteria.g4it.backend.apiinout.modeldb.InAiService;
import com.soprasteria.g4it.backend.apiinout.repository.InAiServiceRepository;
import com.soprasteria.g4it.backend.common.utils.CommonValidationUtil;
import com.soprasteria.g4it.backend.common.utils.Constants;
import com.soprasteria.g4it.backend.exception.G4itRestException;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceViewRest;
import jakarta.persistence.EntityManager;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Input AI Service Service.
 */
@Slf4j
@Service
@AllArgsConstructor
public class InAiServiceService {

    private InAiServiceRepository inAiServiceRepository;
    private InAiServiceMapper inAiServiceMapper;
    private DigitalServiceVersionRepository digitalServiceVersionRepository;
    private CommonValidationUtil commonValidationUtil;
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

    // *** DIGITAL SERVICE VERSION PART ***

    /**
     * Get the AI services list linked to a digital service version.
     *
     * @param digitalServiceVersionUid the digital service version UID.
     * @return the AI service list.
     */
    @Transactional(readOnly = true)
    public List<InAiServiceRest> getByDigitalServiceVersion(final String digitalServiceVersionUid) {

        List<InAiServiceRest> result = new ArrayList<>();
        int pageNumber = 0;

        while (true) {
            Pageable page = PageRequest.of(pageNumber, Constants.BATCH_SIZE_10000);
            List<InAiService> aiServices = inAiServiceRepository
                    .findByDigitalServiceVersionUidOrderByIdAsc(digitalServiceVersionUid, page);
            if (aiServices.isEmpty()) {
                break;
            }
            result.addAll(inAiServiceMapper.toRest(aiServices));
            entityManager.clear();
            pageNumber++;
        }
        return result;
    }

    /**
     * Retrieving an AI service for a digital service version and an AI service id.
     *
     * @param digitalServiceVersionUid the digital service version UID.
     * @param id                       the AI service id
     * @return InAiServiceRest
     */
    public InAiServiceRest getByDigitalServiceVersionAndId(final String digitalServiceVersionUid, final Long id) {
        final InAiService inAiService = findByDigitalServiceVersionAndId(digitalServiceVersionUid, id);
        return inAiServiceMapper.toRest(inAiService);
    }

    /**
     * Create a new AI service for a specific digital service version.
     *
     * @param digitalServiceVersionUid the digitalServiceVersionUid.
     * @param inAiServiceRest          the inAiServiceRest.
     * @return the AI service created.
     */
    public InAiServiceRest createInAiServiceDigitalServiceVersion(final String digitalServiceVersionUid, final InAiServiceRest inAiServiceRest) {
        final DigitalServiceVersion digitalServiceVersion = digitalServiceVersionRepository.findById(digitalServiceVersionUid)
                .orElseThrow(() -> new G4itRestException("404", String.format("the digital service of uid : %s, doesn't exist", digitalServiceVersionUid)));

        validateLocationByBoaviztaApi(inAiServiceRest);
        final InAiService inAiServiceToCreate = inAiServiceMapper.toEntity(inAiServiceRest);
        inAiServiceToCreate.setId(null);
        final LocalDateTime now = LocalDateTime.now();
        inAiServiceToCreate.setDigitalServiceVersionUid(digitalServiceVersionUid);
        inAiServiceToCreate.setDigitalServiceUid(digitalServiceVersion.getDigitalService().getUid());
        inAiServiceToCreate.setInventoryId(null);
        inAiServiceToCreate.setCreationDate(now);
        inAiServiceToCreate.setLastUpdateDate(now);

        inAiServiceRepository.save(inAiServiceToCreate);
        return inAiServiceMapper.toRest(inAiServiceToCreate);
    }

    /**
     * Update an AI service of a digital service version.
     *
     * @param digitalServiceVersionUid the digitalServiceVersionUid.
     * @param id                       the AI service's id
     * @param inAiServiceUpdateRest    the updated payload.
     * @return the updated AI service.
     */
    public InAiServiceRest updateInAiService(final String digitalServiceVersionUid, final Long id, final InAiServiceRest inAiServiceUpdateRest) {
        final InAiService objectToUpdate = findByDigitalServiceVersionAndId(digitalServiceVersionUid, id);

        validateLocationByBoaviztaApi(inAiServiceUpdateRest);
        final InAiService updates = inAiServiceMapper.toEntity(inAiServiceUpdateRest);
        inAiServiceMapper.merge(objectToUpdate, updates);

        inAiServiceRepository.save(objectToUpdate);
        return inAiServiceMapper.toRest(objectToUpdate);
    }

    /**
     * Delete the AI service of a digital service version.
     *
     * @param digitalServiceVersionUid the digital service version uid
     * @param id                       the AI service id.
     */
    public void deleteInAiService(final String digitalServiceVersionUid, final Long id) {
        findByDigitalServiceVersionAndId(digitalServiceVersionUid, id);
        inAiServiceRepository.deleteById(id);
    }

    private InAiService findByDigitalServiceVersionAndId(final String digitalServiceVersionUid, final Long id) {
        final Optional<InAiService> inAiService = inAiServiceRepository.findByDigitalServiceVersionUidAndId(digitalServiceVersionUid, id);
        if (inAiService.isEmpty()) {
            throw new G4itRestException("404", String.format("the digital service version uid provided: %s has no AI service with id : %s", digitalServiceVersionUid, id));
        }

        if (!Objects.equals(digitalServiceVersionUid, inAiService.get().getDigitalServiceVersionUid())) {
            throw new G4itRestException("409", String.format("the digital service version uid provided: %s is not compatible with the digital service version uid : %s linked to this AI service id: %d", digitalServiceVersionUid, inAiService.get().getDigitalServiceVersionUid(), id));
        }

        return inAiService.get();
    }

    private void validateLocationByBoaviztaApi(final InAiServiceRest inAiServiceRest) {
        if (inAiServiceRest.getLocation() != null && !inAiServiceRest.getLocation().isBlank()) {
            if (!commonValidationUtil.validateboaviztaCountry(inAiServiceRest.getLocation())) {
                throw new G4itRestException("400", String.format("Selected Country : %s, doesn't exist", inAiServiceRest.getLocation()));
            }
        }
    }
}
