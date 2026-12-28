/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.common.error;

public class ErrorConstants {

    private ErrorConstants() {
        // Utility class
    }

    public static final String ORGANIZATION_NOT_FOUND =
            "Organization %s not found";

    public static final String NOT_FOUND = "404";
    public static final String NOT_AUTHORIZED = "403";
    public static final String NOT_AUTHORIZED_MESSAGE = "Not authorized";
    public static final String DIGITAL_SERVICE_NOT_FOUND =
            "Digital service %s not found";
    public static final String INVENTORY_NOT_FOUND =
            "Inventory %d not found";
    public static final String WORKSPACE_NOT_FOUND =
            "Workspace %d not found";
    public static final String INVALID_RENEW_ACTION = "Invalid renew action.";
    public static final String INVALID_DECIMAL_NUMBER_FORMAT = "Import failed: Decimal numbers should not contain a comma, but a period (e.g., 1.25).";
    public static final String INVALID_INTEGER_NUMBER_FORMAT = "outputTokens should be a valid whole number";
    public static final String PUE_SHOULD_GREATER_THAN_ONE = "The PUE of a datacenter must be strictly greater than 1.";
    public static final String NON_IT_ACTIVITY_INVALID_QUANTITY = "quantite should be a valid integer";
    public static final String INVALID_USAGE_CONTEXT =
            "Invalid value for column \"contexteUsage\". Allowed values are: BYOD, COPE, or empty.";

    public static final String INVALID_USAGE_FRACTION =
            "Invalid value for column \"fractionUsage\". The value must be a number between 0 and 1.";

}
