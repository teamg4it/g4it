/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiinout.mapper;

import com.soprasteria.g4it.backend.apiinout.modeldb.InAiService;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceViewRest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import java.util.List;

/**
 * in AI service mapper.
 */
@Mapper(componentModel = "spring")
public interface InAiServiceMapper {

    List<InAiServiceRest> toRest(final List<InAiService> source);

    InAiServiceRest toRest(final InAiService source);

    @Mapping(target = "lastUpdateDate", expression = "java(java.time.LocalDateTime.now())")
    InAiService toEntity(final InAiServiceRest source);

    /**
     * Merge updated fields from an incoming entity into the persisted one, keeping identity
     * and linkage fields (id, inventoryId, digitalServiceUid, digitalServiceVersionUid, creationDate) untouched.
     *
     * @param target the persisted AI service entity to update
     * @param source the entity built from the incoming REST payload
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "inventoryId", ignore = true)
    @Mapping(target = "digitalServiceUid", ignore = true)
    @Mapping(target = "digitalServiceVersionUid", ignore = true)
    @Mapping(target = "creationDate", ignore = true)
    @Mapping(target = "lastUpdateDate", expression = "java(java.time.LocalDateTime.now())")
    void merge(@MappingTarget final InAiService target, final InAiService source);

    /**
     * Map to a lightweight view containing only serviceName, provider, outputTokens and location.
     *
     * @param source list of InAiService entities
     * @return list of InAiServiceViewRest
     */
    List<InAiServiceViewRest> toViewRest(final List<InAiService> source);

    /**
     * Map to a lightweight view containing only serviceName, provider, outputTokens and location.
     *
     * @param source InAiService entity
     * @return InAiServiceViewRest
     */
    InAiServiceViewRest toViewRest(final InAiService source);
}
