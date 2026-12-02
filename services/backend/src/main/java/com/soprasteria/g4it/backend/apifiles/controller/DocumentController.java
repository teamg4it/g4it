/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apifiles.controller;

import com.soprasteria.g4it.backend.apifiles.business.DocumentService;
import com.soprasteria.g4it.backend.server.gen.api.DocumentsApiDelegate;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

/**
 * Protected documents endpoints. Served only to authenticated users since the
 * /documents/** route is not part of the Spring Security authentication whitelist.
 */
@Service
@RequiredArgsConstructor
public class DocumentController implements DocumentsApiDelegate {

    private final DocumentService documentService;

    /**
     * {@inheritDoc}
     */
    @Override
    public ResponseEntity<Resource> getDeclarationDocument(final String documentId) {
        final Resource resource = documentService.getDeclarationDocument(documentId);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .cacheControl(CacheControl.noStore().cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(resource.getFilename()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(resource);
    }
}
