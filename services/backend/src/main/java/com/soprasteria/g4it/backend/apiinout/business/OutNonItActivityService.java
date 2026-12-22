/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiinout.business;

import com.soprasteria.g4it.backend.apiinout.mapper.OutNonItActivityMapper;
import com.soprasteria.g4it.backend.apiinout.modeldb.OutNonItActivity;
import com.soprasteria.g4it.backend.apiinout.repository.OutNonItActivityRepository;
import com.soprasteria.g4it.backend.apiinventory.modeldb.Inventory;
import com.soprasteria.g4it.backend.apireferential.modeldb.ItemType;
import com.soprasteria.g4it.backend.apireferential.repository.ItemTypeRepository;
import com.soprasteria.g4it.backend.common.task.modeldb.Task;
import com.soprasteria.g4it.backend.common.task.repository.TaskRepository;
import com.soprasteria.g4it.backend.common.utils.Constants;
import com.soprasteria.g4it.backend.server.gen.api.dto.OutNonItActivityRest;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class OutNonItActivityService {

    private final OutNonItActivityRepository outNonItActivityRepository;
    private final TaskRepository taskRepository;
    private final OutNonItActivityMapper outNonItActivityMapper;
    private final EntityManager entityManager;
    private final ItemTypeRepository itemTypeRepository;

    @Transactional(readOnly = true)
    public List<OutNonItActivityRest> getByInventory(final Inventory inventory, final String organization, final Long workspaceId) {
        Optional<Task> task = taskRepository.findByInventoryAndLastCreationDate(inventory);
        List<OutNonItActivityRest> result = task.map(t -> getNonItActivitiesByTaskId(t.getId())).orElse(List.of());
        enrichWithItemType(result, organization, workspaceId);
        return result;
    }

    /**
     * every OutNonItActivity row is a Non-IT activity by definition, so the macro category is always
     * {@link Constants#NON_IT_ITEM_CATEGORY}.
     *
     * @param nonItActivities the non-IT activities to enrich.
     * @param organization    the organization.
     * @param workspaceId     the workspaceId.
     */
    private void enrichWithItemType(final List<OutNonItActivityRest> nonItActivities, final String organization, final Long workspaceId) {
        // Keep applicable definitions ordered so workspace and organization overrides win.
        List<ItemType> itemTypes = itemTypeRepository
                .findByWorkspaceIdOrWorkspaceIdIsNull(workspaceId).stream()
                .filter(itemType -> itemType.getOrganization() == null
                        || Objects.equals(itemType.getOrganization(), organization))
                .sorted(Comparator
                        .comparing((ItemType itemType) -> !Objects.equals(itemType.getWorkspaceId(), workspaceId))
                        .thenComparing(itemType -> !Objects.equals(itemType.getOrganization(), organization)))
                .toList();
        Map<String, ItemType> itemTypesByType = itemTypes.stream()
                .collect(Collectors.toMap(
                        ItemType::getType,
                        itemType -> itemType,
                        (preferred, ignored) -> preferred
                ));
        Map<String, ItemType> itemTypesByReference = itemTypes.stream()
                .filter(itemType -> itemType.getRefDefaultItem() != null)
                .collect(Collectors.toMap(
                        ItemType::getRefDefaultItem,
                        itemType -> itemType,
                        (preferred, ignored) -> preferred
                ));
        nonItActivities.forEach(nonItActivity -> {
            ItemType itemType = itemTypesByReference.get(nonItActivity.getReference());
            if (itemType == null) {
                itemType = itemTypesByType.get(nonItActivity.getReference());
            }
            nonItActivity.setItemType(itemType == null ? nonItActivity.getReference() : itemType.getType());
            nonItActivity.setItemCategory(Constants.NON_IT_ITEM_CATEGORY);
        });
    }

    public List<OutNonItActivityRest> getNonItActivitiesByTaskId(final Long taskId) {
        int pageNumber = 0;
        List<OutNonItActivityRest> result = new ArrayList<>();
        log.info("Fetching OutNonItActivities for taskId: {} batchsize: {}", taskId, Constants.BATCH_SIZE_50000);
        while (true) {
            Pageable page = PageRequest.of(pageNumber, Constants.BATCH_SIZE_50000);
            List<OutNonItActivity> nonItActivities = outNonItActivityRepository.findByTaskIdOrderByIdAsc(taskId, page);
            if (nonItActivities.isEmpty()) {
                break;
            }
            result.addAll(outNonItActivityMapper.toRest(nonItActivities));
            entityManager.clear();
            pageNumber++;
        }
        return result;
    }
}
