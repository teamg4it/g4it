import { init, reportA11yViolations, save, setPage } from "../utilsCypress";

type ResourceCategory =
    | "devices"
    | "networks"
    | "private-infrastructures"
    | "external-services";

// Resources are displayed one category at a time, selected from the left navigation panel
const selectResourceCategory = (category: ResourceCategory) => {
    cy.get(`app-resource-sidebar [id="${category}"] button`).click();
    cy.get(`app-resource-sidebar [id="${category}"] button`).should(
        "have.class",
        "resource-button-selected",
    );
};

describe("Digital Service", () => {
    before(() => {
        cy.visit("/");
        cy.get('[id="digital-services"]').click();
        window.localStorage.setItem("lang", "en");
        cy.injectAxe();
        init("Digital Service", Cypress.env("mode"));
    });

    after(() => {
        save(Cypress.env("mode"));
    });

    it("Test digital service", () => {
        cy.then(() => setPage("Default page"));
        cy.checkA11y(
            { exclude: [[".p-scrollpanel-bar"]] },
            undefined,
            reportA11yViolations,
            true,
        );
        // create digital service
        cy.log("### Test without change ###");
        cy.get('[id="add-digital"]').click();
        const dsName = `cy-digital-service ${Math.random().toFixed(2)}`;
        cy.wait(200).get('[id="dsName-input"]').clear().type(dsName);
        cy.wait(2000).get('[id="next-creation-button"]').click();
        cy.wait(2000).get('[id="validate-creation-button"]').click();

        // add a note
        cy.then(() => setPage("Note component"));
        cy.log("### Note ###");
        cy.get('[id="add-note"]').click();
        cy.get('[role="complementary"]').then((el) => {
            cy.checkA11y(
                {
                    include: [el.get(0)],
                    exclude: [[".p-scrollpanel-bar"]],
                },
                undefined,
                reportA11yViolations,
                true,
            );
        });
        cy.get("p-editor").type("test");
        cy.get('[id="save-note"]').click();

        // add a terminal (resources sidebar: "devices" is selected by default)
        cy.log("### Terminals ###");
        selectResourceCategory("devices");
        cy.get('[id="add-terminals"]').click();
        // test the sidebar
        cy.then(() => setPage("Add terminal component"));
        cy.get('[role="complementary"]').then((el) => {
            cy.checkA11y(
                {
                    include: [el.get(0)],
                    exclude: [[".p-scrollpanel-bar"]],
                },
                undefined,
                reportA11yViolations,
                true,
            );
        });
        cy.get('[id="submit-terminals"]').click();
        cy.checkA11y(
            { exclude: [[".p-scrollpanel-bar"]] },
            undefined,
            reportA11yViolations,
            true,
        );

        // add a networks
        cy.log("### Networks ###");
        selectResourceCategory("networks");
        cy.get('[id="add-networks"]').click();
        // test the sidebar
        cy.then(() => setPage("Add network component"));
        cy.get('[role="complementary"]').then((el) => {
            cy.checkA11y(
                {
                    include: [el.get(0)],
                    exclude: [[".p-scrollpanel-bar"]],
                },
                undefined,
                reportA11yViolations,
                true,
            );
        });
        cy.get('[id="submit-networks"]').click();
        cy.checkA11y(
            { exclude: [[".p-scrollpanel-bar"]] },
            undefined,
            reportA11yViolations,
            true,
        );

        // add a servers
        cy.log("### Servers ###");
        selectResourceCategory("private-infrastructures");
        cy.get('[id="add-servers"]').click();
        // test the sidebar
        cy.then(() => setPage("Add server previous component"));
        cy.get('[role="complementary"]').then((el) => {
            cy.checkA11y(
                {
                    include: [el.get(0)],
                    exclude: [[".p-scrollpanel-bar"]],
                },
                undefined,
                reportA11yViolations,
                true,
            );
        });
        cy.get('[id="next-servers"]').click();
        // test the next sidebar
        cy.then(() => setPage("Add server next component"));
        cy.get('[role="complementary"]').then((el) => {
            cy.checkA11y(
                {
                    include: [el.get(0)],
                    exclude: [[".p-scrollpanel-bar"]],
                },
                undefined,
                reportA11yViolations,
                true,
            );
        });
        cy.get('p-select[formControlName="host"]').click({ force: true });

        cy.get(".p-select-overlay .p-select-option").first().click({ force: true });
        cy.get('[id="vcpu"]').type("1");
        cy.get('[inputId="minmaxfraction"]').type("1");
        cy.get('[id="submit-servers"]').click();

        // cloud
        cy.log("### Cloud Servers ###");
        selectResourceCategory("external-services");
        cy.get('[id="add-cloud"]').click();
        // test the sidebar
        cy.then(() => setPage("Add cloud component"));
        cy.get('[role="complementary"]').then((el) => {
            cy.checkA11y(
                {
                    include: [el.get(0)],
                    exclude: [[".p-scrollpanel-bar"]],
                },
                undefined,
                reportA11yViolations,
                true,
            );
        });
        cy.get('[id="cloud-cancel"]').click();

        // AI services
        cy.log("### AI Services ###");
        cy.get('[id="add-ai"]').click();
        // test the sidebar
        cy.then(() => setPage("Add AI service component"));
        cy.get('[role="complementary"]').then((el) => {
            cy.checkA11y(
                {
                    include: [el.get(0)],
                    exclude: [[".p-scrollpanel-bar"]],
                },
                undefined,
                reportA11yViolations,
                true,
            );
        });
        cy.get('p-select[id="aiProvider"]').click({ force: true });
        cy.get(".p-select-overlay .p-select-option").first().click({ force: true });
        cy.get('p-select[id="aiModel"]').click({ force: true });
        cy.get(".p-select-overlay .p-select-option").first().click({ force: true });
        cy.get('[id="tokenQuantity"] input').clear().type("1000");
        cy.get('p-select[id="location"]').click({ force: true });
        cy.get(".p-select-overlay .p-select-option").first().click({ force: true });
        cy.get('[id="submit-ai"] button').click();

        cy.get('[id="calculate"]').click();

        // calculate
        cy.log("### Visualize ###");
        cy.wait(10000).get('[id="Climate change"]').click();
        cy.then(() => setPage("visualize page"));
        cy.wait(1000).checkA11y(
            { exclude: [[".p-scrollpanel-bar"]] },
            undefined,
            reportA11yViolations,
            true,
        );

        // test criteria button
        cy.then(() => setPage("Criteria component"));
        cy.log("### Criteria ###");
        cy.get('[id="criteria-button"]').click();
        cy.wait(1000)
            .get('[id="criteria"]')
            .then((el) => {
                cy.checkA11y(
                    {
                        include: [el.get(0)],
                        exclude: [[".p-scrollpanel-bar"]],
                    },
                    {
                        rules: {
                            "heading-order": { enabled: false },
                        },
                    },
                    reportA11yViolations,
                    true,
                );
            });
        cy.get('[id="criteria-cancel"]').click();
        // manage version page
        cy.wait(2000).get('[id="manage-versions"]').click();
        cy.wait(2000).get('[id="return-button"]').click();
        // delete the digital service
        cy.get('[id="return-button"]').click();

        cy.contains("p-card", dsName).within(() => {
            cy.get('[id="delete-digital-service"]').click();
        });
        cy.get('[aria-label="Yes"]').click();
    });
});
