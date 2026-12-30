/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */
package com.soprasteria.g4it.backend.apiinventory.business;

import com.soprasteria.g4it.backend.apiinout.modeldb.OutPhysicalEquipment;
import com.soprasteria.g4it.backend.apiinout.repository.OutPhysicalEquipmentRepository;
import com.soprasteria.g4it.backend.apiinout.repository.OutVirtualEquipmentRepository;
import com.soprasteria.g4it.backend.apiinventory.mapper.InventoryMapper;
import com.soprasteria.g4it.backend.apiinventory.model.InventoryBO;
import com.soprasteria.g4it.backend.apiinventory.modeldb.Inventory;
import com.soprasteria.g4it.backend.apiinventory.repository.InventoryRepository;
import com.soprasteria.g4it.backend.apiuser.business.RoleService;
import com.soprasteria.g4it.backend.apiuser.business.WorkspaceService;
import com.soprasteria.g4it.backend.apiuser.model.UserBO;
import com.soprasteria.g4it.backend.apiuser.modeldb.Organization;
import com.soprasteria.g4it.backend.apiuser.modeldb.User;
import com.soprasteria.g4it.backend.apiuser.modeldb.UserWorkspace;
import com.soprasteria.g4it.backend.apiuser.modeldb.Workspace;
import com.soprasteria.g4it.backend.apiuser.repository.OrganizationRepository;
import com.soprasteria.g4it.backend.apiuser.repository.UserWorkspaceRepository;
import com.soprasteria.g4it.backend.common.dbmodel.Note;
import com.soprasteria.g4it.backend.common.error.ErrorConstants;
import com.soprasteria.g4it.backend.common.task.modeldb.Task;
import com.soprasteria.g4it.backend.common.task.repository.TaskRepository;
import com.soprasteria.g4it.backend.common.utils.Constants;
import com.soprasteria.g4it.backend.common.utils.ObjectUtils;
import com.soprasteria.g4it.backend.exception.G4itRestException;
import com.soprasteria.g4it.backend.server.gen.api.dto.InventoryCreateRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InventoryType;
import com.soprasteria.g4it.backend.server.gen.api.dto.InventoryUpdateRest;
import lombok.NoArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Inventory Service.
 */
@Service
@NoArgsConstructor
@Slf4j
public class InventoryService {

    /**
     * Repository to access inventory data.
     */
    @Autowired
    private InventoryRepository inventoryRepository;
    /**
     * The Workspace service.
     */
    @Autowired
    private WorkspaceService workspaceService;
    /**
     * Mapper for inventory data.
     */
    @Autowired
    private InventoryMapper inventoryMapper;

    @Autowired
    private TaskRepository taskRepository;
    @Autowired
    private RoleService roleService;
    @Autowired
    private UserWorkspaceRepository userWorkspaceRepository;
    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private OutPhysicalEquipmentRepository outPhysicalEquipmentRepository;
    @Autowired
    private OutVirtualEquipmentRepository outVirtualEquipmentRepository;

    @Value("${g4it.data.retention.day}")
    private Integer dataRetentiondDay;


    /**
     * Retrieve number of criteria
     *
     * @param taskId the task id
     * @return number of criteria on which evaluation was done
     */
    public Long getCriteriaNumber(final Long taskId) {
        Task task = taskRepository.findById(taskId).orElseThrow();
        return (long) task.getCriteria().size();

    }

    /**
     * Retrieve all inventory of a workspace if inventoryId is null.
     * Filter on inventoryId if not null
     *
     * @param workspaceId the linked workspace id.
     * @param inventoryId the inventory id optional query param
     * @return inventories BO.
     */
    public List<InventoryBO> getInventories(final Long workspaceId, final Long inventoryId) {
        final Workspace linkedWorkspace = workspaceService.getWorkspaceById(workspaceId);

        var inventories = inventoryId == null ?
                inventoryRepository.findByWorkspace(linkedWorkspace) :
                inventoryRepository.findByWorkspaceAndId(linkedWorkspace, inventoryId).stream().toList();
        final Integer retentionDay = Optional.ofNullable(linkedWorkspace.getDataRetentionDay())
                .orElse(Optional.ofNullable(linkedWorkspace.getOrganization().getDataRetentionDay())
                        .orElse(dataRetentiondDay));
        return inventories.stream().map(inventory -> {
            InventoryBO bo = inventoryMapper.toBusinessObject(inventory);
            bo.setExpiryDate(ObjectUtils.getExpiryDate(inventory.getLastUpdateDate(), retentionDay));
            return bo;
        }).toList();
    }

    /**
     * Retrieving an inventory for a workspace and inventory id.
     *
     * @param organizationName organizationName
     * @param workspaceId      workspaceId
     * @param inventoryId      inventoryId
     * @return InventoryBO
     */
    public InventoryBO getInventory(final String organizationName, final Long workspaceId, final Long inventoryId) {
        final Workspace linkedWorkspace = workspaceService.getWorkspaceById(workspaceId);
        final Optional<Inventory> inventory = inventoryRepository.findByWorkspaceAndId(linkedWorkspace, inventoryId);

        if (inventory.isEmpty())
            throw new G4itRestException("404", String.format("inventory %d not found in %s/%s", inventoryId, organizationName, workspaceId));

        return inventoryMapper.toBusinessObject(inventory.get());
    }

    /**
     * Returns true if the inventory exists and linked to organization, workspaceId and inventoryId
     *
     * @param organizationName organizationName
     * @param workspaceId      workspaceId
     * @param inventoryId      inventoryId
     * @return InventoryBO
     */
    @Cacheable("inventoryExists")
    public boolean inventoryExists(final String organizationName, final Long workspaceId, final Long inventoryId) {
        final Workspace linkedWorkspace = workspaceService.getWorkspaceById(workspaceId);
        if (!Objects.equals(organizationName, linkedWorkspace.getOrganization().getName())) {
            return false;
        }

        return inventoryRepository.findByWorkspaceAndId(linkedWorkspace, inventoryId).isPresent();
    }

    /**
     * Create an inventory.
     *
     * @param organizationName    the client organization name.
     * @param workspaceId         the linked workspace id.
     * @param inventoryCreateRest the inventoryCreateRest.
     * @param user                the inventory's creator
     * @return inventory BO.
     */
    public InventoryBO createInventory(final String organizationName, final Long workspaceId, final InventoryCreateRest inventoryCreateRest, final UserBO user) {
        final Workspace linkedWorkspace = workspaceService.getWorkspaceById(workspaceId);

        if (inventoryRepository.findByWorkspaceAndName(linkedWorkspace, inventoryCreateRest.getName()).isPresent()) {
            throw new G4itRestException("409", String.format("inventory %s already exists in %s/%s", inventoryCreateRest.getName(), organizationName, workspaceId));
        }

        final User userEntity = User.builder().id(user.getId()).build();
        final Inventory inventoryToCreate = inventoryMapper.toEntity(linkedWorkspace, inventoryCreateRest, userEntity);

        // Deprecated inventoryDate, used to better revert if needed
        if (InventoryType.INFORMATION_SYSTEM.name().equals(inventoryCreateRest.getType().name())) {
            inventoryToCreate.setInventoryDate(inventoryCreateRest.getName());
        }

        inventoryRepository.save(inventoryToCreate);
        return inventoryMapper.toCreateBusinessObject(inventoryToCreate);
    }

    /**
     * Update note or criteria for an inventory.
     *
     * @param organizationName    the organizationName.
     * @param workspaceId         the workspace id
     * @param inventoryUpdateRest the inventoryUpdateRest.
     * @param user                the user.
     * @return InventoryBO
     */
    public InventoryBO updateInventory(final String organizationName, final Long workspaceId, final InventoryUpdateRest inventoryUpdateRest, UserBO user) {
        final Workspace linkedWorkspace = workspaceService.getWorkspaceById(workspaceId);
        final Optional<Inventory> inventory = inventoryRepository.findByWorkspaceAndId(linkedWorkspace, inventoryUpdateRest.getId());
        if (inventory.isEmpty())
            throw new G4itRestException("404", String.format("inventory %d not found in %s/%s", inventoryUpdateRest.getId(), organizationName, workspaceId));

        final Inventory inventoryToSave = inventory.get();
        inventoryToSave.setName(inventoryUpdateRest.getName());

        List<String> currentCriteria = inventoryToSave.getCriteria();
        List<String> newCriteria = inventoryUpdateRest.getCriteria();

        if (!Objects.equals(currentCriteria, newCriteria)) {
            inventoryToSave.setCriteria(newCriteria);
        }

        List<String> currentIndicators = inventoryToSave.getIndicators();
        List<String> newIndicators = inventoryUpdateRest.getIndicators() == null ? null :
                inventoryUpdateRest.getIndicators().stream().map(Enum::name).toList();

        if (!Objects.equals(currentIndicators, newIndicators)) {
            inventoryToSave.setIndicators(newIndicators);
        }

        Note note = inventoryToSave.getNote();

        if (inventoryUpdateRest.getNote() == null) {
            note = null;
        } else {
            final User userEntity = User.builder().id(user.getId()).build();
            if (inventoryToSave.getNote() == null) {
                note = Note.builder()
                        .content(inventoryUpdateRest.getNote().getContent())
                        .createdBy(userEntity)
                        .build();
            } else {
                note.setContent(inventoryUpdateRest.getNote().getContent());
            }
            note.setLastUpdatedBy(userEntity);
        }
        inventoryToSave.setNote(note);

        Boolean newEnableFlag = inventoryUpdateRest.getEnableDataInconsistency();

        boolean changeDataInconsistency =
                newEnableFlag != null &&
                        !Objects.equals(inventoryToSave.isEnableDataInconsistency(), newEnableFlag);

        Organization organization = organizationRepository.findByName(organizationName)
                .orElseThrow(() -> new G4itRestException(
                        ErrorConstants.NOT_FOUND,
                        String.format(ErrorConstants.ORGANIZATION_NOT_FOUND, organizationName)
                ));


        boolean isAdmin = roleService.hasAdminRightOnOrganizationOrWorkspace(
                user,
                organization.getId(),
                workspaceId
        );

        if (!isAdmin) {
            UserWorkspace userWorkspace = userWorkspaceRepository
                    .findByWorkspaceIdAndUserId(workspaceId, user.getId())
                    .orElseThrow();

            boolean hasWriteAccess = userWorkspace.getRoles().stream()
                    .anyMatch(role -> Constants.ROLE_INVENTORY_WRITE.equals(role.getName()));

            if (!(changeDataInconsistency || hasWriteAccess)) {
                throw new G4itRestException(ErrorConstants.NOT_AUTHORIZED, ErrorConstants.NOT_AUTHORIZED_MESSAGE);
            }
        }

        if (newEnableFlag != null) {
            inventoryToSave.setEnableDataInconsistency(newEnableFlag);
        }
        inventoryRepository.save(inventoryToSave);
        return inventoryMapper.toBusinessObject(inventoryToSave);
    }


    public List<String> getInventoriesSources(Long workspaceId, Long inventoryId) {
        Workspace workspace = workspaceService.getWorkspaceById(workspaceId);

        Inventory inventory = inventoryRepository
                .findByWorkspaceAndId(workspace, inventoryId)
                .orElseThrow(() -> new G4itRestException(
                        ErrorConstants.NOT_FOUND,
                        ErrorConstants.INVENTORY_NOT_FOUND
                ));
        Task task = taskRepository.findByInventoryAndLastCreationDate(inventory).orElse(null);
        if (task == null) {
            return Collections.emptyList();
        }
        List<String> physicalSources = outPhysicalEquipmentRepository
                .findDistinctSourcesByTaskId(task.getId());

        List<String> virtualSources = outVirtualEquipmentRepository
                .findDistinctSourcesByTaskId(task.getId());

        return java.util.stream.Stream
                .concat(physicalSources.stream(), virtualSources.stream())
                .filter(Objects::nonNull)
                .distinct()
                .toList();

    }
}
