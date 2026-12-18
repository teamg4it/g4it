---
title: "Non-IT Activities"
description: "This use case gives an overview of how we assess the footprint of Non-IT activities supporting the Information System" 
weight: 60
---

## Table of contents

- [Table of contents](#table-of-contents)
- [How we assess the footprint of Non-IT activities](#how-we-assess-the-footprint-of-non-it-activities)
- [Non-IT Activities tab](#non-it-activities-tab)
- [Input data used for the calculation](#input-data-used-for-the-calculation)
- [Required columns](#required-columns)
- [Optional columns](#optional-columns)
- [Validation rules](#validation-rules)
- [Database table](#database-table)
- [How we calculate the footprint of Non-IT activities](#how-we-calculate-the-footprint-of-non-it-activities)
- [Integration of Non-IT activities impacts](#integration-of-non-it-activities-impacts)
- [Item-based visualization](#item-based-visualization)

## How we assess the footprint of Non-IT activities

To support the progressive extension of G4IT beyond traditional IT assets, G4IT allows you to account for Non-IT elements supporting the Information System, in addition to the IT equipment, applications and services already covered by the other inventory steps.

This section covers elements that are not directly tied to a physical or virtual IT asset, but that are still necessary for the Information System to operate, such as:

- IT facilities (premises hosting IT activity)
- IT service provider activities, expressed in person-days
- Business travel related to IT department employees

This enhancement prepares G4IT for future support of environmental assessments covering assets beyond the traditional information system scope.

## Non-IT Activities tab

The inventory creation/update journey includes a new optional tab named **Non-IT Activities**, following the same principles as the existing import tabs (Infrastructure, End-user Devices, Digital Services, External Services).

When the tab is displayed:

- An informational description explaining the purpose of Non-IT Activities imports is shown at the top of the tab.

    > This section allows you to upload non-IT elements supporting the Information System, including IT facilities, IT service provider activities (person-days), and business travel related to IT department employees.

- The user can download the global platform Data Model, which includes a dedicated **Non-IT Activities** section (`G4IT_Datamodel_and_reference_data_v3.3.0.xlsx`).
- The user can download the Non-IT Activities import template (`nonITActivitiesTemplate.csv`).
- The user can upload one or several Non-IT Activities files.

As with the existing import tabs, the upload of Non-IT Activities files is optional and does not prevent the creation of an inventory when no file is provided.

The inventory processing workflow remains unchanged: uploaded files are validated and persisted only during inventory creation or update.

## Input data used for the calculation

The Non-IT Activities are imported through a dedicated file, identified with the key `NON_IT_ACTIVITIES`.

An example file is available: `nonITActivitiesExample.csv`.

### Required columns

| Column | Description |
|---|---|
| `nomActivite` | Name of the Non-IT activity |
| `refActivite` | Reference of the Non-IT activity |
| `quantite` | Quantity associated with the Non-IT activity (must be a valid integer) |

### Optional columns

| Column | Description |
|---|---|
| `entite` | Entity related to the Non-IT activity |
| `source` | Source of the Non-IT activity |

### Validation rules

- If one or more required columns (`nomActivite`, `refActivite`, `quantite`) are missing from the uploaded file, the import is rejected and an error message identifies the missing columns.
- If a record contains an empty mandatory field (`nomActivite`, `refActivite`, or `quantite`), the import is completed with errors, and the error is displayed on the corresponding row when opening the rejected file.
- If a record contains a non-numeric value in `quantite`, the import is rejected with the validation error: `quantite should be a valid integer`.

### Database table

Non-IT Activities are persisted in a dedicated table: `in_nonitactivities`.

| Column name | Type | Not null |
|---|---|:---:|
| `id` | int8 | x |
| `activityName` | varchar(255) | x |
| `inventory_id` | int8 | x |
| `quantity` | int8 | x |
| `reference` | varchar(255) | x |
| `entity` | varchar(255) | |
| `source` | varchar(255) | |

## How we calculate the footprint of Non-IT activities

Each imported Non-IT activity is associated with a reference from the **Non-IT reference library** (`refActivite`). This reference provides the environmental impact factors used for the calculation.

The environmental impacts of a Non-IT activity are calculated as follows:

```text
impact = impact factor (from the reference) x quantity (quantite)
```

This mechanism allows G4IT to assess the environmental footprint of the Information System according to the full **RCP SI** (Référentiel des Chiffres Clés et Pratiques du Système d'Information) scope, extending beyond the traditional IT assets.

## Integration of Non-IT activities impacts

Once uploaded without errors, Non-IT Activities files are attached to the inventory draft and processed during inventory creation or update according to the existing import mechanisms, populating the `in_nonitactivities` table.

The environmental impacts calculated for Non-IT activities are integrated into the overall inventory results, alongside impacts originating from physical equipment, virtual equipment, applications, network, cloud services and AI services.

These impacts contribute to:

- The overall inventory results
- Impact breakdowns
- Applicable charts, exports and aggregations

## Item-based visualization

The Item-based visualization provided by the Sunburst chart is extended to support Non-IT Activities.

The hierarchy allows users to navigate from the global Non-IT category down to the different categories defined by the RCP SI methodology:

1. **Non-IT Activities** — top-level category grouping all imported Non-IT activities.
2. **Activity reference** — second-level categories corresponding to the activity references (`refActivite`) found in the input file (for example, `TGV`).

