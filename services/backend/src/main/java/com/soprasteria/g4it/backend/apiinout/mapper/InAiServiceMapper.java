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

import java.util.List;

/**
 * in AI service mapper.
 */
@Mapper(componentModel = "spring")
public interface InAiServiceMapper {

    List<InAiServiceRest> toRest(final List<InAiService> source);

    InAiServiceRest toRest(final InAiService source);

    InAiService toEntity(final InAiServiceRest source);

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
