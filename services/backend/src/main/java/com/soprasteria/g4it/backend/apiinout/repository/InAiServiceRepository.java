/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiinout.repository;

import com.soprasteria.g4it.backend.apiinout.modeldb.InAiService;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.domain.Pageable;

/**
 * In AI Service JPA repository.
 */
@Repository
public interface InAiServiceRepository extends JpaRepository<InAiService, Long> {

    /**
     * Find AI services of one inventory
     *
     * @param inventoryId inventory id
     * @return return a list of AI services
     */
    List<InAiService> findByInventoryId(Long inventoryId);

    /**
     * Delete AI services of one inventory
     *
     * @param inventoryId inventory id
     */
    @Transactional
    @Modifying
    void deleteByInventoryId(Long inventoryId);

    /**
     * Delete AI services of one inventory matching the given service names.
     *
     * @param inventoryId  inventory id
     * @param serviceNames the service names
     */
    @Transactional
    @Modifying
    void deleteByInventoryIdAndServiceNameIn(Long inventoryId, Set<String> serviceNames);

    List<InAiService> findByInventoryIdOrderByIdAsc(Long inventoryId, Pageable pageable);

    long countByInventoryId(Long inventoryId);

    /**
     * Find an AI service by the functionally unique fields
     *
     * @param digitalServiceVersionUid digital service version Identifier
     * @param id                       AI service id
     * @return return an AI service
     */
    Optional<InAiService> findByDigitalServiceVersionUidAndId(String digitalServiceVersionUid, Long id);

    /**
     * Find AI services of one digital service version
     *
     * @param digitalServiceVersionUid digital service version Identifier
     * @return return a list of AI services
     */
    List<InAiService> findByDigitalServiceVersionUid(String digitalServiceVersionUid);

    /**
     * Find AI services of one digital service version, paged, ordered for evaluation.
     *
     * @param digitalServiceVersionUid digital service version Identifier
     * @param pageable                 pagination information
     * @return return a list of AI services
     */
    List<InAiService> findByDigitalServiceVersionUidOrderByIdAsc(String digitalServiceVersionUid, Pageable pageable);

    /**
     * Delete AI services of one digital service version
     *
     * @param digitalServiceVersionUid digital service version Identifier
     */
    @Transactional
    @Modifying
    void deleteByDigitalServiceVersionUid(String digitalServiceVersionUid);

    /**
     * Delete AI services of one digital service version matching the given service names.
     *
     * @param digitalServiceVersionUid digital service version Identifier
     * @param serviceNames             the service names
     */
    @Transactional
    @Modifying
    void deleteByDigitalServiceVersionUidAndServiceNameIn(String digitalServiceVersionUid, Set<String> serviceNames);

    /**
     * Count AI services of one digital service version
     *
     * @param digitalServiceVersionUid digital service version Identifier
     * @return count
     */
    long countByDigitalServiceVersionUid(String digitalServiceVersionUid);
}
