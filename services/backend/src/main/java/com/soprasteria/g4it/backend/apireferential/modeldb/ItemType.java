// This file has been created (totally or partially) with the assistance of artificial intelligence tools.
// All content has been generated under the direct supervision of a named individual,
// and under the AI.Backbone Orchestrator Compliance framework

/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apireferential.modeldb;

import com.soprasteria.g4it.backend.common.utils.Constants;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

import java.io.Serializable;
import java.util.Set;

/**
 * Referential ItemType
 */
@Data
@EqualsAndHashCode(callSuper = false)
@NoArgsConstructor
@Entity
@SuperBuilder
@Table(name = "ref_item_type")
public class ItemType implements Serializable {

    /**
     * Auto generated id
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Item type
     */
    private String type;

    /**
     * Category
     */
    private String category;

    @Column(name = "item_category", nullable = false)
    private String itemCategory;

    /**
     * Comment
     */
    private String comment;

    /**
     * Default lifespan
     */
    private Double defaultLifespan;

    /**
     * Is a server
     */
    private Boolean isServer;

    /**
     * Source
     */
    private String source;

    /**
     * Ref default item
     */
    private String refDefaultItem;

    /**
     * Subscriber
     */
    @Column(name = "subscriber")
    private String organization;

    /**
     * Version
     */
    private String version;

    @Column(name = "workspace_id")
    private Long workspaceId;

    public static String[] getCsvHeaders() {
        return new String[]{"type", "category", "item_category", "comment", "default_lifespan", "is_server",
                "source", "ref_default_item","subscriber", "version"};
    }

    public Object[] toCsvRecord() {
        return new Object[]{type, category, itemCategory, comment, defaultLifespan, isServer,
                source, refDefaultItem, organization, version};
    }

    public static String[] getCsvHeadersForWorkspace() {
        return new String[]{"type", "category", "item_category", "comment", "default_lifespan", "is_server",
                "source", "ref_default_item","version"};
    }

    public Object[] toCsvRecordForWorkspace() {
        return new Object[]{type, category, itemCategory, comment, defaultLifespan, isServer,
                source, refDefaultItem, version};
    }

    public static boolean isValidItemCategory(String itemCategory) {
        return itemCategory != null
                && !itemCategory.isBlank()
                && Constants.ALLOWED_ITEM_CATEGORIES.contains(itemCategory);
    }

}
