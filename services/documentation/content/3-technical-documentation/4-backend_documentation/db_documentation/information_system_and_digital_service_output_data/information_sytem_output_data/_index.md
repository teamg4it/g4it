---
title: 'Information Sytem output data'
description: 'Theses tables present the datamodel to store the environmental footprint calculated indicators for Information System.'
weight: 8
---
<!-- AI_DISCLAIMER v1.0 -->
> This file has been created (totally or partially) with the assistance of artificial intelligence tools.
> All content has been generated under the direct supervision of a named individual,
> and under the AI.Backbone Orchestrator Compliance framework

## Task-owned physical-equipment usage snapshot

Alongside the grouped results shown below,
`PhysicalEquipmentEvaluationTrace` stores one snapshot per evaluation task
and source-equipment id. It retains source usage context/fraction, resolved
category/reference, original unallocated quantity and the effective fraction
(including 1 for non-Devices). This is separate from the grouped
`OutPhysicalEquipment` model: context and fraction are not new grouping keys.

The task owns the trace and task deletion cascades to it. Source-equipment
identity is retained as snapshot data, without a cascading dependency on the
live source row. Replacing source rows therefore does not erase retained
evaluation usage. Re-evaluation creates a new task snapshot; same-task retry
resets only that task's traces. Historical tasks are not backfilled.

The evaluated serializer reuses persisted task/source values; Device effective
fractions use plain decimals, while non-Device usage stays raw and empty usage
stays empty. Quantity-share indicators use original quantities and stored
Device membership, not allocation-scaled output quantities or current source.
See [evaluation lifecycle]({{% ref "/3-technical-documentation/4-backend_documentation/2-api_documentation/2-evaluation/api_evaluating_inventory.md" %}}).

## Entity relationship diagram 

```mermaid
erDiagram 

  inventory {
    int8 id PK
    varchar inventory_date
    timestamp creation_date
    timestamp last_update_date
    int4 data_center_count
    int4 physical_equipment_count
    int4 virtual_equipment_count
    int4 application_count
    varchar type
    varchar name
    int8 note_id FK
    _varchar criteria
    int8 organization_id FK
    bool is_new_arch
    bool do_export
    bool do_export_verbose
    bool is_migrated
    int8 created_by FK
  }
  task {
    int8 id PK
    int8 inventory_id FK
    varchar digital_service_uid FK
    varchar type
    varchar status
    varchar progress_percentage
    _varchar criteria
    text result_file_url
    int4 result_file_size
    timestamp creation_date
    timestamp last_update_date
    timestamp end_time
    _varchar details
    _varchar filenames
    _varchar errors
    int8 created_by FK
  }
  out_application {
    int8 id PK
    varchar name
    varchar criterion
    varchar lifecycle_step
    int8 task_id FK
    varchar environment
    varchar equipment_type
    varchar location
    varchar engine_name
    varchar engine_version
    varchar referential_version
    varchar status_indicator
    float8 quantity
    float8 unit_impact
    float8 people_eq_impact
    float8 electricity_consumption
    varchar unit
    _varchar common_filters
    _varchar filters
    _varchar filters_physical_equipment
    _varchar filters_virtual_equipment
    _varchar errors
    int8 count_value
    varchar virtual_equipment_name
    varchar provider
  }
  out_physical_equipment {
    int8 id PK
    varchar name
    varchar criterion
    varchar lifecycle_step
    int8 task_id FK
    float8 lifespan
    varchar location
    varchar equipment_type
    varchar engine_name
    varchar engine_version
    varchar referential_version
    varchar status_indicator
    float8 quantity
    float8 unit_impact
    float8 people_eq_impact
    float8 electricity_consumption
    varchar unit
    _varchar common_filters
    _varchar filters
    _varchar errors
    int8 count_value
    varchar reference
    varchar hosting_efficiency
    float8 nb_user
    varchar source
  }
  out_virtual_equipment {
    int8 id PK
    varchar name
    varchar criterion
    varchar lifecycle_step
    int8 task_id FK
    varchar infrastructure_type
    varchar datacenter_name
    varchar physical_equipment_name
    varchar provider
    varchar instance_type
    varchar type
    varchar equipment_type
    varchar location
    varchar engine_name
    varchar engine_version
    varchar referential_version
    varchar status_indicator
    float8 quantity
    float8 unit_impact
    float8 people_eq_impact
    float8 electricity_consumption
    varchar unit
    _varchar common_filters
    _varchar filters
    _varchar filters_physical_equipment
    _varchar errors
    int8 count_value
    float8 usage_duration
    float8 workload
    varchar source
  }

  out_aiservice {
        int8 id PK
        varchar name
        varchar criterion
        varchar lifecycle_step
        int8 task_id FK
        varchar provider
        varchar model
        varchar location
        varchar engine_name
        varchar engine_version
        varchar referential_version
        varchar status_indicator
        float8 quantity
        float8 unit_impact
        float8 people_eq_impact
        int8 count_value
        varchar unit
        _varchar common_filters
        _varchar filters
        _varchar errors
        varchar source
        timestamp creation_date
        timestamp last_update_date 
  }
  out_nonitactivities {
        int8 id PK
        varchar name
        varchar criterion
        int8 task_id FK
        varchar category
        varchar subcategory
        varchar reference
        varchar status_indicator
        int8 quantity
        float8 unit_impact
        float8 people_eq_impact
        varchar unit
        _varchar common_filters
        _varchar errors
        varchar source
        timestamp creation_date
        timestamp last_update_date
  }
  inventory ||--o{ task : "foreign key"
  task ||--o{ out_application : "foreign key"
  task ||--o{ out_physical_equipment : "foreign key"
  task ||--o{ out_virtual_equipment : "foreign key"
  task ||--o{ out_aiservice : "foreign key"
  task ||--o{ out_nonitactivities : "foreign key"
``` 

## Tables 

### inventory 

{{% expand title="Show details" expanded="false" center="true"%}} 

#### Comments 

 - That table defines the list of information systems and characteristics associated. 

#### Columns 

| Name                     |Data type|Comments|
|--------------------------|---|---|
| **id**                   |int8||
| inventory_date           |varchar||
| creation_date            |timestamp||
| last_update_date         |timestamp||
| data_center_count        |int4||
| physical_equipment_count |int4||
| virtual_equipment_count  |int4||
| application_count        |int4||
| type                     |varchar||
| name                     |varchar||
| *note_id*                |int8||
| criteria                 |_varchar||
| *organization_id*        |int8||
| is_new_arch              |bool||
| do_export                |bool||
| do_export_verbose        |bool||
| is_migrated              |bool||
| *created_by*             |int8||

#### Primary Key 

 - id
#### Foreign keys
|Column name|Referenced table|Referenced primary key|
|---|---|---|
|note_id|note|id|
|organization_id|g4it_organization|id|
|created_by|g4it_user|id|


{{% /expand %}}
### task 

{{% expand title="Show details" expanded="false" center="true"%}} 

#### Comments 

 - That table follows the treatments done on Information System or Digital Service as integration report data, evaluation report data, export report data. 

#### Columns 

| Name                  | Data type |Comments|
|-----------------------|-----------|---|
| **id**                | int8      ||
| *inventory_id*        | int8      ||
| *digital_service_uid* | varchar   ||
| type                  | varchar   ||
| status                | varchar   ||
| progress_percentage   | varchar   ||
| criteria              | _varchar  ||
| result_file_url       | text      ||
| result_file_size      | int4      ||
| creation_date         | timestamp ||
| last_update_date      | timestamp ||
| end_time              | timestamp ||
| details               | _varchar  ||
| filenames             | _varchar  ||
| errors                | _varchar  ||
| *created_by*          | int8      ||

#### Primary Key 

 - id
#### Foreign keys
|Column name|Referenced table|Referenced primary key|
|---|---|---|
|digital_service_uid|digital_service|uid|
|inventory_id|inventory|id|
|created_by|g4it_user|id|

{{% /expand %}}
### out_application 

{{% expand title="Show details" expanded="false" center="true"%}} 

#### Comments 

 - That table stores the environmental footprint calculated indicators for Digital Service or Information System at application level. 

#### Columns 

|Name|Data type|Comments|
|---|---|---|
|**id**|int8|<ul><li>Auto incremented unique application identifier</li></ul>|
|name|varchar|<ul><li>Name of Application</li></ul>|
|criterion|varchar|<ul><li>Application Criterion</li></ul>|
|lifecycle_step|varchar|<ul><li>Application Lifecycle step</li></ul>|
|*task_id*|int8|<ul><li>Foreign key to the task</li></ul>|
|environment|varchar|<ul><li>Application Environment</li></ul>|
|equipment_type|varchar|<ul><li>Application Equipment type</li></ul>|
|location|varchar|<ul><li>Application Location</li></ul>|
|engine_name|varchar|<ul><li>Application Engine name</li></ul>|
|engine_version|varchar|<ul><li>Application Engine Version</li></ul>|
|referential_version|varchar|<ul><li>Referential version</li></ul>|
|status_indicator|varchar|<ul><li>Status indicator</li></ul>|
|quantity|float8|<ul><li>Quantity</li></ul>|
|unit_impact|float8|<ul><li>Unit impact of Application</li></ul>|
|people_eq_impact|float8|<ul><li>People equivalent impact</li></ul>|
|electricity_consumption|float8|<ul><li>Electricity consumption</li></ul>|
|unit|varchar|<ul><li>Unit of Application</li></ul>|
|common_filters|_varchar|<ul><li>Common filters</li></ul>|
|filters|_varchar|<ul><li>Filters</li></ul>|
|filters_physical_equipment|_varchar|<ul><li>Filters of physical equipment</li></ul>|
|filters_virtual_equipment|_varchar|<ul><li>Filters of virtual equipment</li></ul>|
|errors|_varchar|<ul><li>Errors</li></ul>|
|count_value|int8|<ul><li>Count value</li></ul>|
|virtual_equipment_name|varchar|<ul><li>Name of Virtual Equipment</li></ul>|
|provider|varchar|<ul><li>Provider</li></ul>|

#### Primary Key 

 - id
#### Foreign keys
|Column name|Referenced table|Referenced primary key|
|---|---|---|
|task_id|task|id|

{{% /expand %}}
### out_physical_equipment 

{{% expand title="Show details" expanded="false" center="true"%}} 

#### Comments 

 - That table stores the environmental footprint calculated indicators for Digital Service or Information System at physical equipment level. 

#### Columns 

|Name|Data type|Comments|
|---|---|---|
|**id**|int8|<ul><li>Auto incremented unique physical equipment identifier</li></ul>|
|name|varchar|<ul><li>Name of Physical Equipment</li></ul>|
|criterion|varchar|<ul><li>Equipment Criterion</li></ul>|
|lifecycle_step|varchar|<ul><li>Equipment Lifecycle Step</li></ul>|
|*task_id*|int8|<ul><li>Foreign key to the inventory</li></ul>|
|lifespan|float8|<ul><li>Lifespan of Equipment</li></ul>|
|location|varchar|<ul><li>Location of Equipment</li></ul>|
|equipment_type|varchar|<ul><li>Equipment type of Equipment</li></ul>|
|engine_name|varchar|<ul><li>Engine name</li></ul>|
|engine_version|varchar|<ul><li>Engine version</li></ul>|
|referential_version|varchar|<ul><li>Referential version</li></ul>|
|status_indicator|varchar|<ul><li>Status indicator</li></ul>|
|quantity|float8|<ul><li>Equipment Quantity</li></ul>|
|unit_impact|float8|<ul><li>Equipment Unit Impact</li></ul>|
|people_eq_impact|float8|<ul><li>People equivalent impact</li></ul>|
|electricity_consumption|float8|<ul><li>Electricity consumption</li></ul>|
|unit|varchar|<ul><li>Equipment Unit</li></ul>|
|common_filters|_varchar|<ul><li>Common filters</li></ul>|
|filters|_varchar|<ul><li>Filters</li></ul>|
|errors|_varchar|<ul><li>Errors</li></ul>|
|count_value|int8|<ul><li>Count value</li></ul>|
|reference|varchar|<ul><li>Referenced physical equipment</li></ul>|
|hosting_efficiency|varchar|<ul><li>Equipment Hosting efficiency</li></ul>|
|nb_user|float8|<ul><li>Number of users</li></ul>|
|source|varchar|<ul><li>source of calculation</li></ul>|

#### Primary Key 

 - id
#### Foreign keys
|Column name|Referenced table|Referenced primary key|
|---|---|---|
|task_id|task|id|

{{% /expand %}}
### out_virtual_equipment 

{{% expand title="Show details" expanded="false" center="true"%}} 

#### Comments 

 - That table stores the environmental footprint calculated indicators for Digital Service or Information System at virtual equipment level. 

#### Columns 

|Name|Data type|Comments|
|---|---|---|
|**id**|int8|<ul><li>Auto incremented unique virtual equipment identifier</li></ul>|
|name|varchar|<ul><li>Name of Virtual Equipment</li></ul>|
|criterion|varchar|<ul><li>Equipment Criterion</li></ul>|
|lifecycle_step|varchar|<ul><li>Equipment Lifecycle Step</li></ul>|
|*task_id*|int8|<ul><li>Foreign key to the inventory</li></ul>|
|infrastructure_type|varchar|<ul><li>Equipment Infrastructure type</li></ul>|
|datacenter_name|varchar|<ul><li>Name of Datacenter</li></ul>|
|physical_equipment_name|varchar|<ul><li>Name of physical equipment</li></ul>|
|provider|varchar|<ul><li>Equipment Provider</li></ul>|
|instance_type|varchar|<ul><li>Equipment Instance type</li></ul>|
|type|varchar|<ul><li>Cloud Type</li></ul>|
|equipment_type|varchar|<ul><li>Equipment type</li></ul>|
|location|varchar|<ul><li>Location of virtual equipment</li></ul>|
|engine_name|varchar|<ul><li>Engine Name</li></ul>|
|engine_version|varchar|<ul><li>Engine version</li></ul>|
|referential_version|varchar|<ul><li>Referential version</li></ul>|
|status_indicator|varchar|<ul><li>Status indicator</li></ul>|
|quantity|float8|<ul><li>Quantity of virtual equipment</li></ul>|
|unit_impact|float8|<ul><li>Unit Impact</li></ul>|
|people_eq_impact|float8|<ul><li>People equivalent impact</li></ul>|
|electricity_consumption|float8|<ul><li>Electricity consumption</li></ul>|
|unit|varchar|<ul><li>Unit</li></ul>|
|common_filters|_varchar|<ul><li>Common filters</li></ul>|
|filters|_varchar|<ul><li>Filters</li></ul>|
|filters_physical_equipment|_varchar|<ul><li>Filters physical equipment</li></ul>|
|errors|_varchar|<ul><li>Errors</li></ul>|
|count_value|int8|<ul><li>Count value</li></ul>|
|usage_duration|float8|<ul><li>Usage duration of virtual equipment</li></ul>|
|workload|float8|<ul><li>Average Workload</li></ul>|
|source|varchar|<ul><li>source of calculation</li></ul>|

#### Primary Key 

 - id
#### Foreign keys
|Column name|Referenced table|Referenced primary key|
|---|---|---|
|task_id|task|id|

{{% /expand %}}

### out_aiservice

{{% expand title="Show details" expanded="false" center="true"%}}

#### Comments

- This table stores the environmental footprint calculated indicators for an AI Service using the EcoLogits calculation engine.

#### Columns

|Name|Data type|Comments|
|---|---|---|
|**id**|int8|Auto incremented unique AI Service identifier|
|name|varchar(255)|Name of AI Service|
|criterion|varchar(255)|AI Service criterion|
|lifecycle_step|varchar(255)|AI Service lifecycle step|
|*task_id*|int8|Foreign key to the task|
|provider|varchar(255)|AI Service provider|
|model|varchar(255)|AI model|
|location|varchar(255)|Location used for the calculation|
|engine_name|varchar(255)|Calculation engine name|
|engine_version|varchar(255)|Calculation engine version|
|referential_version|varchar(255)|Referential version|
|status_indicator|varchar(255)|Status indicator|
|quantity|float8|Quantity|
|unit_impact|float8|Unit impact|
|people_eq_impact|float8|People equivalent impact|
|count_value|int8|Count value|
|unit|varchar(255)|Unit|
|common_filters|_varchar|Common filters|
|filters|_varchar|Filters|
|errors|_varchar|Errors encountered during calculation|
|source|varchar(255)|Source of calculation|
|creation_date|timestamp|Creation date|
|last_update_date|timestamp|Last update date|

#### Primary Key

- id

#### Foreign keys

|Column name|Referenced table|Referenced primary key|
|---|---|---|
|task_id|task|id|

{{% /expand %}}

### out_nonitactivities

{{% expand title="Show details" expanded="false" center="true"%}}

#### Comments

- This table stores the environmental footprint calculated indicators for Non-IT activities (such as IT facilities, IT service provider activities and business travel) according to the RCP SI methodology.

#### Columns

|Name|Data type|Comments|
|---|---|---|
|**id**|int8|Auto incremented unique Non-IT activity identifier|
|name|varchar(255)|Name of the Non-IT activity|
|criterion|varchar(255)|Non-IT activity criterion|
|*task_id*|int8|Foreign key to the task|
|category|varchar(255)|Non-IT activity top-level category used for the Item-based visualization|
|subcategory|varchar(255)|Non-IT activity second-level category (activity reference, e.g. TGV)|
|reference|varchar(255)|Reference of the Non-IT activity, used to retrieve the associated impact factors|
|status_indicator|varchar(255)|Status indicator|
|quantity|int8|Quantity associated with the Non-IT activity|
|unit_impact|float8|Unit impact|
|people_eq_impact|float8|People equivalent impact|
|unit|varchar(255)|Unit|
|common_filters|_varchar|Common filters|
|errors|_varchar|Errors encountered during calculation|
|source|varchar(255)|Source of calculation|
|creation_date|timestamp|Creation date|
|last_update_date|timestamp|Last update date|

#### Primary Key

- id

#### Foreign keys

|Column name|Referenced table|Referenced primary key|
|---|---|---|
|task_id|task|id|

{{% /expand %}}

