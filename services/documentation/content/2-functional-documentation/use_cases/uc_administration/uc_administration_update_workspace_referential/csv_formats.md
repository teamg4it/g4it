---
title: "Referential Formats"
description: "Detailed description of CSV headers for each referential type."
weight: 10
---

When updating referential data, the CSV files must follow a specific structure with exact headers. The delimiter used is the **semicolon (`;`)**.

## Item Type

**Endpoint**: `itemType`

| Header             | Description                                                   |
| ------------------ | ------------------------------------------------------------- |
| `type`             | Type of equipment (e.g., Server, Laptop).                     |
| `category`         | Higher-level category.                                        |
| `item_category`    | **Mandatory.** Item category, first level of the Item sunburst chart in inventory results. Allowed values: `Devices`, `External Services`, `Infrastructure`, `Non_IT`. Rows with another or an empty value are rejected. See [Visualize equipment footprint](../../uc_inventory/uc5_visualize_equipment_footprint.md). |
| `comment`          | Additional comments.                                          |
| `default_lifespan` | Default lifespan in years.                                    |
| `is_server`        | Boolean indicating if it's a server.                          |
| `source`           | Source of the data.                                           |
| `ref_default_item` | Default reference item.                                       |
| `subscriber`       | The organization name (must match your current organization). |
| `version`          | Versioning information.                                       |

## Item Impact

**Endpoint**: `itemImpact`

| Header                        | Description                                                   |
| ----------------------------- | ------------------------------------------------------------- |
| `criterion`                   | The code of the associated criterion.                         |
| `lifecycle_step`              | The code of the associated lifecycle step.                    |
| `name`                        | Name of the impact factor.                                    |
| `category`                    | Category of the impact.                                       |
| `avg_electricity_consumption` | Average electricity consumption.                              |
| `description`                 | Detailed description.                                         |
| `location`                    | Geographical location.                                        |
| `level`                       | Level of granularity.                                         |
| `source`                      | Source of the data.                                           |
| `tier`                        | Tier level.                                                   |
| `unit`                        | Unit of measure.                                              |
| `value`                       | Impact value.                                                 |
| `subscriber`                  | The organization name (must match your current organization). |
| `version`                     | Versioning information.                                       |

## Matching Item

**Endpoint**: `matchingItem`

| Header            | Description                                                   |
| ----------------- | ------------------------------------------------------------- |
| `item_source`     | The source item name or classification.                       |
| `ref_item_target` | The target referential item it maps to.                       |
| `subscriber`      | The organization name (must match your current organization). |

## Download the Data Model

From the **Update Workspace Reference Data** page, after selecting a workspace, administrators can download the latest **Workspace Reference Data Model**.

The downloaded file:

- Is a **generic data model** that can be used for any workspace.
- Describes the expected structure and content for reference data imports.
- Includes import rules, mandatory fields, accepted values, and validation constraints.

![workspace_datamodel.png](../images/workspace_datamodel.png)
