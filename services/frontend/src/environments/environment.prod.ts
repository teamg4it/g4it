/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
// Production env variable are replaced before nginx start
export const environment = {
    production: true,
    apiBaseUrl: "$URL_INVENTORY",
    securedEndpoints: [
        "inventories",
        "digital-services",
        "digital-service-version",
        "eco-mind-ai",
        "template-files",
        "download-reject",
        "task",
        "is-workspace-specific",
    ],
    keycloak: {
        issuer: "${KEYCLOAK_URL}",
        realm: "g4it",
        clientId: "g4it",
        enabled: "${KEYCLOAK_ENABLED}",
    },
    frontEndUrl: "${FRONTEND_URL}",
    subpath: "${SUBPATH}",
    subpathfront: "${SUB_PATH_FRONT}",
    showBetaFeatures: "${SHOW_BETA_FEATURES}",
    feedbackUrl: "${FEEDBACK_FORM_URL}",
    matomo: {
        matomoTagManager: {
            containerUrl: "${MATOMO_TAG_MANAGER_URL}",
        },
    },
    isEcomindEnabled: true,
    applicationMaxLimit: "${APPLICATION_MAX_LIMIT}",
    equipmentMaxLimit: "${EQUIPMENT_MAX_LIMIT}",
};
