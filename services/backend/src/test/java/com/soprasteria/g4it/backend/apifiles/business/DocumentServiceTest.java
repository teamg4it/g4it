/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apifiles.business;

import com.soprasteria.g4it.backend.exception.G4itRestException;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DocumentServiceTest {

    private final DocumentService documentService = new DocumentService();

    @Test
    void testGetDeclarationDocument_knownId_returnsExistingResource() {
        for (final String documentId : new String[]{"rgesn-en", "rgesn-fr"}) {
            final Resource resource = documentService.getDeclarationDocument(documentId);
            assertTrue(resource.exists(), "Resource for " + documentId + " should exist");
            assertDoesNotThrow(resource::contentLength);
        }
    }

    @Test
    void testGetDeclarationDocument_unknownId_throws404() {
        final G4itRestException exception = assertThrows(G4itRestException.class,
                () -> documentService.getDeclarationDocument("unknown-id"));
        assertEquals("404", exception.getCode());
    }

    @Test
    void testGetDeclarationDocument_pathTraversalId_throws404() {
        final G4itRestException exception = assertThrows(G4itRestException.class,
                () -> documentService.getDeclarationDocument("../../../../etc/passwd"));
        assertEquals("404", exception.getCode());
    }

    @Test
    void testGetDeclarationDocument_encodedTraversalId_throws404() {
        final G4itRestException exception = assertThrows(G4itRestException.class,
                () -> documentService.getDeclarationDocument("%2e%2e%2fetc%2fpasswd"));
        assertEquals("404", exception.getCode());
    }

    @Test
    void testGetDeclarationDocument_blankId_throws404() {
        final G4itRestException exception = assertThrows(G4itRestException.class,
                () -> documentService.getDeclarationDocument(""));
        assertEquals("404", exception.getCode());
    }
}
