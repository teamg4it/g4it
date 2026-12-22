/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.config;

import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;

/**
 * Regression guard ensuring the protected documents route is never added to the
 * public authentication whitelist. The real authentication enforcement for
 * /documents/** therefore relies solely on SecurityConfig#filterChain's
 * anyRequest().authenticated() rule, not on anything mocked in this test.
 */
class SecurityConfigWhitelistTest {

    @Test
    void testDocumentsRouteIsNotWhitelisted() throws NoSuchFieldException, IllegalAccessException {
        final Field field = SecurityConfig.class.getDeclaredField("AUTH_WHITELIST");
        field.setAccessible(true);
        final List<String> whitelist = Arrays.asList((String[]) field.get(null));

        assertFalse(
                whitelist.stream().anyMatch(pattern -> pattern.contains("documents")),
                "The /documents/** route must remain outside the public whitelist so only authenticated users can reach it: " + whitelist);
    }
}
