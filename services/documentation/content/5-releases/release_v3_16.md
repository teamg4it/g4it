---
description: Expands G4IT inventory assessments to include Non-IT
  activities, adds AI Services assessment to Digital Services, and
  improves impact analysis and inventory insights.
title: Release v3.16.0
weight: 160
---

## Overview

Release v3.16.0 expands the scope of G4IT environmental assessments and
improves the way users analyze their information system impacts.

The release introduces a new **Non-IT Activities** step in the inventory
creation journey and integrates these activities into inventory impact
calculations, results, visualizations, and exports. It also brings **AI
Services assessment** to the Digital Services module, allowing users to
evaluate AI services alongside other components of a digital service.

In addition, the release improves inventory analysis with a hierarchical
sunburst visualization, introduces an AI usage key indicator, and
provides clearer inventory summaries through dedicated Cloud Services
and AI Services counters. Several other usability and reference-data
improvements are also included.

------------------------------------------------------------------------

### Non-IT Activities in Inventory Creation

A new optional **Non-IT Activities** step is available when creating or
editing an inventory.

#### Improvements

-   Added a dedicated section to download the Non-IT Activities import
    template and the relevant data model documentation.
-   Enabled users to upload one or more Non-IT Activities files.
-   Added validation for required fields and quantities.
-   Kept the step optional, so inventories can still be created without
    a Non-IT Activities file.

This prepares G4IT to include non-digital assets and activities
supporting the information system in environmental assessments.

------------------------------------------------------------------------

### Non-IT Activities Impact Calculation and Results

Non-IT Activities are now included in inventory environmental
assessments.

#### Improvements

-   Calculated each activity's impact using its selected reference
    impact factors and imported quantity.
-   Integrated the resulting impacts into overall inventory results,
    charts, aggregations, and exports.
-   Added a **Non-IT Activities** category to the Items visualization.
-   Enabled users to explore activities by reference category, with
    transport modes available as a further breakdown for travel
    activities.

This extends inventory assessments beyond traditional IT assets and
supports a broader view of the information system's environmental
footprint.

------------------------------------------------------------------------

### AI Services Assessment in Digital Services

The Digital Services module now supports the creation and environmental
assessment of **AI Services**, alongside Devices, Networks, Private
Infrastructure, and Cloud Services.

#### Improvements

-   Added an AI Services area under External Services.
-   Enabled users to configure an AI service with its name, provider,
    model, output token count, and location.
-   Filtered available AI models according to the selected provider and
    validated token counts.
-   Integrated AI Services impact calculations through the EcoLogits
    API, following the methodology used in the Inventory module.
-   Included calculated AI impacts in Digital Service results, with
    breakdowns by AI model and lifecycle stage.
-   Redesigned the Digital Service editing experience with a collapsible
    left navigation menu.

AI Services can now be assessed as part of a Digital Service, providing
a more complete view of its environmental impacts.

------------------------------------------------------------------------

### Inventory Impact Visualization

The equipment breakdown visualization has been redesigned as a
hierarchical **sunburst chart**, allowing users to explore impact
contributions across multiple levels.

#### Improvements

-   Replaced the existing equipment breakdown chart with an Items
    sunburst visualization.
-   Added a hierarchy from item categories to item types and, where
    available, more detailed information such as providers.
-   Included Cloud Services and AI Services under External Services.
-   Added Non-IT Activities as a separate top-level category.
-   Introduced configurable item categories in the reference data to
    support the new hierarchy.

This provides a more detailed view of the main impact contributors and
makes it easier to identify the contribution of specific item types and
services.

------------------------------------------------------------------------

### Key Indicators and AI Usage

-   Added the **Ext. AI Usage (Output Tokens)** key indicator.
-   Consolidated the key indicators into a single area, with up to four
    indicators per row.
-   Updated the default indicators according to the inventory's main
    impact contributor.
-   Improved indicator configuration and updated related tooltips to
    clarify the treatment of external services.

------------------------------------------------------------------------

### Inventory List Counters

-   Added dedicated Cloud Services and AI Services counters to the
    inventory list.
-   Updated the Virtual Equipment counter to exclude Cloud Services.
-   Revised the counter layout and icons to display all six categories
    consistently.

------------------------------------------------------------------------

### EcoMind AI Module Access

-   Restored the visibility of the EcoMind AI module and its access
    rules.

------------------------------------------------------------------------

### Default Private Infrastructure References

-   Updated the default Compute, Storage, and AI Server references.
-   Changed default reference selection to use stable reference
    identifiers instead of display names.

------------------------------------------------------------------------

## 3.16.0

### Major Changes

- 52 | Add a Non-IT activities step to the inventory creation journey
- 55 | Integrate non-IT activities into inventory impact calculations and results
- 66 | Add AI Services assessment to the digital services module

### Minor Changes
- 26 | Addition of the new key indicator: AI usage, and review of the key indicator display
- 42 | Redesign equipment visualization using a sunburst chart
- 54 | Add cloud services and AI services counters to the inventory list
- 228 | Restore EcoMind AI module visibility and access rules
- 182 | Update default private infrastructure references using name

------------------------------------------------------------------------

## Installation Notes
