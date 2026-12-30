/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
// This file replace the environment.ts file for tests.
// The list of file replacements can be found in `angular.json`.

export const environment = {
    production: false,
    isEcomindEnabled: true,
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
    apiBaseUrl: "",
    frontEndUrl: "http://localhost:4200",
    subpath: "",
    keycloak: {
        issuer: "",
        realm: "g4it",
        clientId: "g4it",
        enabled: "false",
    },
    subpathfront: "/",
    showBetaFeatures: "true",
    feedbackUrl:
        "https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=fa-Hi0eGx02N9F9pogEbtYlEKhwfEnZBmEwKdeDS-wJUNDE5TTRNUllFU1pCSzJYN1hCRVZURUZEQi4u",
    matomo: {
        matomoTagManager: {
            containerUrl: "",
        },
    },
    applicationMaxLimit: 300000,
    equipmentMaxLimit: 300000,
};
