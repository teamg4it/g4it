---
title: "1.5. Visualize equipment footprint"
description: "This use case describes how to visualize the equipment's impact of my IS"
weight: 50
mermaid: true
---

## Table of contents

-   [Table of contents](#table-of-contents)
-   [Description](#description)
-   [State Diagram](#state-diagram)
-   [Mockup](#mockup)
-   [Sequence Diagram](#sequence-diagram)

## Description

The use case allows a sustainable IT leader to visualize the inventory's impact of the Information system, which is versioned to track their evolution over time.
The key indicators displayed on the radar graph are data center and equipment.
The results can be filtered by a number of criteria, such as the country of the equipment/data center.
It is also possible to display results for a single criteria only.

More information about how indicators are produced here:
https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval/-/blob/develop/docs/MoteurDeCalculG4IT_V1.1.adoc

1. Radar graph representing the equipment's impact by criteria in people eq.
2. By overflowing, the user can collect data corresponding to a certain phase in the life cycle of the equipment, a click on a specific criteria redirects to view by criteria
3. Each tab represents the impact for one specific criterion
4. Filter's menu. On this view, filters available are :
    - Country
    - Entity
    - Equipment
    - Status
5. Each button allows seeing the impact for one specific filter
6. Quick description of what people eq. means. For each graph displayed in the results (Inventories and Digital Services), a new “Source” section is added between Analysis and To go further. This section lists the references used (previously only available in calculation traces) and the engines involved in the computation.
7. Key indicators about a Data center
8. Key indicators about Equipment

**Navigation Path**

Input :

-   My Information System / Visualize my inventories / My inventory / Equipment button

Output :

-   My Information System / Visualize my inventories / My inventory / Equipment footprint page

**Access Conditions**  
The connected user must have the read role for that module one the selected workspace.

## State Diagram

{{< mermaid align="center">}}
graph TD;
Step1[List of inventory view] --> Decision1{First estimation is done ?}
Decision1-->|Yes|Step2[Button 'Equipment' is available]
Decision1-->|No|Step3[Button 'Equipment' is not available]
Step2-->|Click on 'Inventory' button|Step4[Multi criteria view about the impact\n of my IS inventory is displayed]-->|Click on a filter in the radar graph bar menu|Step7[Specific filter view is displayed]
Step4-->|Click on one of the criteria impact in the bar menu|Step5[Specific view for this criteria is displayed]
Step7-->|New filters selected|Step6[View is updated according to the filters]
Step5-->|New filters selected|Step6[View is updated according to the filters]
{{< /mermaid >}}

## Mockup

### Global view

![uc5_visualize_equipment_footprint.png](../images/uc5_visualize_equipment_footprint.png)
{{% expand title="Show the behavior detail" expanded="false" center="true"%}}

| Reference | Group                      | Elements                                        | Sub-Elements     | Type   | Description                                                                                                                                                                                                                                                                                                                                                                                    |
| --------- | -------------------------- | ----------------------------------------------- | ---------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|           | Page Header                |                                                 |                  | group  |                                                                                                                                                                                                                                                                                                                                                                                                |
| 1         |                            | Back Button               |                         | button | <li><u>initialization rules</u>: Back button to go back to previous page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2         |                            | IS version or name                              |                  | label  | <li><u>_initialization rules_</u>: The IS version or name of the IS selected for which the user want to visualize equipment footprint. The type of visualization (Equipment) is also shown.                                                                                                                                                                                                    |
| 3         |                            | Add a note                                      |                  | button | <li><u>_action rules_</u>: Details of the behaviour is described in _to complete_.                                                                                                                                                                                                                                                                                                             |
| 4         |                            | Download                                        |                  | button | <li><u>_action rules_</u>: Data can be exported at any time . Details of the behaviour is described in [1.7 Export files](./uc7_export_files.md).                                                                                                                                                                                                                                              |
| 5         |                            | Filter your visualization                       |                  | filter | <li><u>_action rules_</u>: Filters allow you to restrict the analysis to a particular country, entity, equipment type or equipment status. This filter applies to all graphs. <br> The corresponding values for each criteria depend on the equipment's of the selected inventory. <br> The filter icon is filled in when filters are selected. The type name of the active filters are shown. |
|           | Overall view of the impact |                                                 |                  | group  | Details of the behaviour and content are described in [Multi-criteria View](#multi-criteria-view) or in [View dedicated for each criterion](#view-dedicated-for-each-criterion)                                                                                                                                                                                                                |
| 6         |                            | Criteria selection                              |                  | tab    |                                                                                                                                                                                                                                                                                                                                                                                                |
| 7         |                            | Graphical visualization                         |                  | group  | Each pie chart provides an overall view of the impact of the information system according to the selected **criteria**.                                                                                                                                                                                                                                                                        |
| 8         |                            |                                                 | Data Consistency | button | <li><u>_action rules_</u>: Click to view graph of data consistency for all criteria. See [Global concepts/ Data consistency](../../global_concepts/uc1_dataconsistency.md)</li>                                                                                                                                                                                                                |
| 9         |                            | Key indicators                                  |                  | group  | These **key indicators** contextualize the impacts observed and represent the main levers for action to reduce impacts.                                                                                                                                                                                                                                                                        |

{{% /expand %}}

### Multi-criteria view

![uc5_visualize_equipment_footprint_multi.png](../images/uc5_visualize_equipment_footprint_multi.png)
{{% expand title="Show the behavior detail" expanded="false" center="true"%}}

| Reference | Group                      | Elements               | Sub-Elements              | Type   | Description                                                                                                                                                                                        |
| --------- | -------------------------- | ---------------------- | ------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|           | Global Vision (People eq.) |                        |                           | group  |                                                                                                                                                                                                    |
| 1         |                            | Filters                |                           | list   | <li><u>_initialization rules_</u>: The possible values are 'Lifecycle', 'Item', 'Country', 'Entity' and 'Status'. By default, 'Lifecycle' is selected.                                        |
| 2         |                            | Graph                  |                           | radar  | <li><u>_initialization rules_</u>:The axes of the radar correspond of the criteria selected for inventory for the last estimate. Value based on the selected filters.                              |
| 3         |                            | Legend                 |                           | list   | <li><u>_initialization rules_</u>: Items are the values available for the selected filter for the inventory. <br>Each item is clickable and filter the graph. Value based on the selected filters. |
| 4         |                            | Data consistency       |                           | button | <li><u>_action rules_</u>: Click to view graph of data consistency for all criteria. See [Global concepts/ Data consistency](../../global_concepts/uc1_dataconsistency.md)</li>                    |
|           | Key indicators             |                        |                           |        |                                                                                                                                                                                                    |
|           |                            | Infrastructure         |                           |        |                                                                                                                                                                                                    |
| 5         |                            |                        | Number of equipments      | label  |  The Number of Equipment metric includes only items belonging to the "2 – Equipment" category with the unit "Item". Items from other categories or using different units (e.g. GB) are excluded to ensure the count represents only physical equipment.                                                                                                                                                                                                  |
| 6         |                            |                        | Avg. lifespan             | label  | The Lifespan for each equipment is calculated as(date_retrait - date_achat)/365.0 years, where date_achat defaults to current date if empty. The Average Lifespan is calculated using only items belonging to the "2 – Equipment" category with the unit "Item". Items from other categories or using different units are excluded to provide an accurate average lifespan for physical equipment only.                                                      |
| 7         |                            |                        | Number of Cloud Instances | label  |                                                                                                                                                                                                    |
|           |                            | Energy                 |                           |        |                                                                                                                                                                                                    |
| 8         |                            |                        | Total power consumption   | label  |                                                                                                                                                                                                    |
| 9         |                            |                        | Low impact                | label  |                                                                                                                                                                                                    |
| 10        |                            |                        | Avg. PUE                  | label  |                                                                                                                                                                                                    |

{{% /expand %}}

### Reverse Axes on the multicriteria graph

![uc5_visualize_equipment_footprint_multi_reverse1.png](../images/uc5_visualize_equipment_footprint_multi_reverse1.png)
![uc5_visualize_equipment_footprint_multi_reverse2.png](../images/uc5_visualize_equipment_footprint_multi_reverse2.png)
{{% expand title="Show the behavior detail" expanded="false" center="true"%}}

| Reference | Group                      | Elements               | Sub-Elements              | Type   | Description                                                                                                                                                                                        |
| --------- | -------------------------- | ---------------------- | ------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1         | Inverse the Axis (Off)     | Toggle Button          |                           | button | <li><u>_initialization rules_</u>: Allows users to switch the orientation of the graph axes. By default, the Inverse Axis option is Off, and the graph is displayed using its standard axis orientation.   |
| 2         | Inverse the Axis (On)      | Toggle Button          |                           | button | <li><u>_initialization rules_</u>: When the Inverse Axis option is enabled (On), the graph axes are reversed. The chart is immediately redrawn using the inverted orientation while preserving the displayed data and applied filters.   |
| 3         | Multicriteria-graph        | Graph                  |                           | graph   | <li><u>_initialization rules_</u>: The Inverse Axis feature is available on the Inventory module's equipment view multicriteria graphs. Enabling the option swaps the chart axes to provide an alternative visualization, making it easier to analyze the same inventory data from a different perspective without affecting the underlying dataset. |

{{% /expand %}}

### Adaptive Visualization for Multi-Criteria Graph
![uc5_visualize_equipment_footprint_multi_items1.png](../images/uc5_visualize_equipment_footprint_multi_items1.png)
- **Default Visualization**
  A radial chart is displayed when 5 or fewer items are shown.
 - **Automatic Conversion**
  When more than 5 items are displayed on the axis, the graph automatically changes to a bar chart.
- **Purpose**
  This behavior improves readability by avoiding overlapping axis labels and ensuring that all items remain clearly visible.
- The underlying data, calculations, filters, and interactions remain unchanged; only the chart visualization is adapted.
- If the number of displayed items is reduced to 5 or fewer, the visualization automatically shifts to the radial chart.
  


### View dedicated for each criterion

![uc5_visualize_equipment_footprint_one.png](../images/uc5_visualize_equipment_footprint_one.png)
{{% expand title="Show the behavior detail" expanded="false" center="true"%}}

| Reference | Group                      | Elements                            | Sub-Elements            | Type   | Description                                                                                                                                                                                        |
| --------- | -------------------------- | ----------------------------------- | ----------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|           | Global Vision (People eq.) |                                     |                         | group  |                                                                                                                                                                                                    |
| 1         |                            | Filters                             |                         | list   | <li><u>_initialization rules_</u>: The possible values are 'Lifecycle', 'Item', 'Country', 'Entity' and 'Status'. By default, 'Lifecycle' is selected.                                        |
| 2         |                            | Graph                               |                         | radar  | <li><u>_initialization rules_</u>:The axes of the radar correspond of the criteria selected for inventory for the last estimate. Value based on the selected filters.                              |
| 3         |                            | Legend                              |                         | list   | <li><u>_initialization rules_</u>: Items are the values available for the selected filter for the inventory. <br>Each item is clickable and filter the graph. Value based on the selected filters. |
| 4         |                            | Data consistency                    |                         | button | <li><u>_action rules_</u>: Click to view graph of data consistency for the selected criteria. See [Global concepts/ Data consistency](../../global_concepts/uc1_dataconsistency.md)</li>           |
| 5         |                            | Back to Multi Criteria View         | Particulate matter      | button  | <li><u>_initialization rules_</u>: On Click of this button multi-criteria view will be visible.                                                                         |

{{% /expand %}}

#### Item view: sunburst chart
![uc5_visualize_equipment_footprint_sunburst.png](../images/uc5_visualize_equipment_footprint_sunburst.png)
When a single criterion is selected and the **Item** filter (formerly *Equipment*) is chosen in the filter list, the semi-donut chart is replaced by a **sunburst chart**. It lets the user explore the contribution of each item to the impact through up to three hierarchical levels:

| Level | Content                                                                                                 | Examples                                                |
| ----- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 1     | **Item category**                                                                                       | Devices, Infrastructure, Ext. services, Non-IT          |
| 2     | **Item**: the equipment type, the service type (cloud / AI) or the Non-IT activity reference            | Laptop, Compute Server, Cloud services, AI services     |
| 3     | Detailed breakdown, when available: the equipment name, or the provider for cloud and AI services       | A laptop name, AWS, Azure, OpenAI, MistralAI            |

**Behavior**

-   The 'Item' label is the second entry of the filter list (Lifecycle, Item, Country, Entity, Status).
-   The **item category** comes from the `item_category` column of the `Item Type` reference data (see [Referential formats](../uc_administration/uc_administration_update_referential/csv_formats.md)). Allowed values are `Devices`, `External Services`, `Infrastructure` and `Non_IT`.
-   For a physical equipment, the item type is found first from the equipment reference (`ref_default_item`), then from the equipment type. When no item type matches, the equipment is classified under **Infrastructure**.
-   **Cloud services** and **AI services** do not use the item type / item category mapping: they are always classified under **Ext. services**, then **Cloud services** or **AI services** at the second level, and by provider (upper case) at the third level. When the provider is empty, the equipment name is displayed instead.
-   **Non-IT activities** are always classified under **Non-IT**; the second level is the activity reference and there is no third level.
-   When some equipment of an item has no name, it is grouped under **Unclassified** at the third level.
-   The chart values follow the selected unit (people eq. or the unit of the criterion) and the active filters; the tooltip shows the name and the value of the hovered segment.
-   The data consistency graph lists only the items (second level) having inconsistent data, the worst first. When data consistency is enabled on the inventory, segments with errors are flagged in the chart.

**Classification rules summary**

| Source             | Classification                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| Physical equipment | Item category (from item type: reference, then equipment type) → Equipment type → Equipment name |
| Cloud services     | Ext. services → Cloud services → Provider                                                        |
| AI services        | Ext. services → AI services → Provider                                                           |
| Non-IT activities  | Non-IT → Activity reference                                                                      |

### View dedicated for data consistency

![uc5_visualize_equipment_footprint_data_consistency.png](../images/uc5_visualize_equipment_footprint_data_consistency.png)
{{% expand title="Show the behavior detail" expanded="false" center="true"%}}

| Reference | Group | Elements         | Sub-Elements | Type   | Description                                                                                                                                                                                                                                                     |
| --------- | ----- | ---------------- | ------------ | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1         |       | Data consistency |              | button | <li><u>_action rules_</u>: Click to view graph of data consistency for the selected criteria. See [Global concepts/ Data consistency](../../global_concepts/uc1_dataconsistency.md)</li>                                                                        |
| 2         |       | Graph            |              | bar    | <li><u>_initialization rules_</u>:The axes of the bar correspond to the criteria or filters selected, and it displays results where the impact is calculated in blue and the impact that cannot be calculated in red. The value is represented as a percentage. |

{{% /expand %}}

## Sequence Diagram

{{< mermaid >}}
sequenceDiagram
actor RND as Sustainable IT Leader
participant front as G4IT Front-End
participant back as G4IT Back-End
participant Database
RND ->> front: Click on "Equipment" button or one of the tab in the view or one the chart of multi-criteria tab
front ->> back: GET /api/{organization}/{workspace}/inventories?inventoryId={inventory_id}
Database--> back: Get inventory information
back -->> front: Send the details of selected inventory Id on my view related to my view
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventory_id}/outputs/virtual-equipments
Database--> back: Get indicators from out_virtual_equipment table
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventory_id}/inputs/virtual-equipments
Database--> back: Get virtual equipments from in_virtual_equipment table
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventory_id}/indicators/equipments
Database--> back: Get indicators from out_physical_equipment table
back -->> front: Indicators aggregated to be displayed
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventoryId}/indicators/physicalEquipmentsElecConsumption
Database --> back : Get total power consumption of the equipments
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventoryId}/indicators/physicalEquipmentsLowImpact
Database --> back : Get the number of physical equipments which are in low impact
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventoryId}/indicators/physicalEquipmentsAvgAge
Database --> back : Get average Age of physical equipments
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventoryId}/indicators/datacenters
Database --> back : Get number of datacenters
front ->> back: GET /api/organizations/{organization}/workspaces/{workspace}/inventories/{inventory_id}/outputs/ai-services
Database--> back: Get indicators from out_ai_service table
front ->> back: GET /api/referential/boaviztapi/countries
Database --> back : Get referential countries from boaviztapi
front ->> back: GET /organizations/{organization}/workspaces/{workspace}/inventories/{inventory_id}/outputs/non-it-activities
Database--> back: Get the Non-IT Activities impacts from in_nonitactivities table
Database--> back: Return the Non-IT Activities impacts
back ->> front: Return the Non-IT Activities impacts

front --> RND: Display the list of filters related to my view
front ->> RND: Display filtered graphs and key indicators related to the view

{{< /mermaid >}}
