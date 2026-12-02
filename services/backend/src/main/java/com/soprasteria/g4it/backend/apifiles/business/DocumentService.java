/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apifiles.business;

import com.soprasteria.g4it.backend.exception.G4itRestException;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * Service to deliver protected static documents (e.g. declaration PDFs) packaged as
 * backend resources. Access is reserved to authenticated users by the global Spring
 * Security filter chain (the /documents/** route is intentionally absent from the
 * authentication whitelist).
 */
@Service
public class DocumentService {

    /**
     * Allowlist mapping a public document identifier to its classpath location.
     * Only identifiers present in this map can be downloaded: the identifier from the
     * request is never used to build a file path directly, preventing path traversal.
     */
    private static final Map<String, String> DECLARATION_DOCUMENTS = Map.of(
            "rgesn-en", "protected-documents/declarations/rgesn_2024_outil_declaration_ecoconception_V0_EN.pdf",
            "rgesn-fr", "protected-documents/declarations/rgesn_2024_outil_declaration_ecoconception_V1.pdf"
    );

    /**
     * Get a declaration document resource by its public identifier.
     *
     * @param documentId the public document identifier
     * @return the document resource
     */
    public Resource getDeclarationDocument(final String documentId) {
        final String resourcePath = DECLARATION_DOCUMENTS.get(documentId);
        if (resourcePath == null) {
            throw new G4itRestException("404", String.format("Document %s not found", documentId));
        }

        final ClassPathResource resource = new ClassPathResource(resourcePath);
        if (!resource.exists()) {
            throw new G4itRestException("404", String.format("Document %s not found", documentId));
        }
        return resource;
    }
}
