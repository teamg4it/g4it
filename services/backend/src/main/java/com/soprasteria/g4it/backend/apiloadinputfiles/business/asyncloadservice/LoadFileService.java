/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice;

import com.soprasteria.g4it.backend.apiinout.modeldb.InApplication;
import com.soprasteria.g4it.backend.apiinout.modeldb.InVirtualEquipment;
import com.soprasteria.g4it.backend.apiinout.repository.InApplicationRepository;
import com.soprasteria.g4it.backend.apiinout.repository.InVirtualEquipmentRepository;
import com.soprasteria.g4it.backend.apiinventory.modeldb.Inventory;
import com.soprasteria.g4it.backend.apiinventory.repository.InventoryRepository;
import com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice.loadobject.LoadAiServiceService;
import com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice.loadobject.LoadNonItActivityService;
import com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice.loadobject.LoadApplicationService;
import com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice.loadobject.LoadDatacenterService;
import com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice.loadobject.LoadPhysicalEquipmentService;
import com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice.loadobject.LoadVirtualEquipmentService;
import com.soprasteria.g4it.backend.apiloadinputfiles.mapper.CsvToInMapper;
import com.soprasteria.g4it.backend.common.error.ErrorConstants;
import com.soprasteria.g4it.backend.common.filesystem.model.CsvFileMapperInfo;
import com.soprasteria.g4it.backend.common.filesystem.model.FileType;
import com.soprasteria.g4it.backend.common.model.Context;
import com.soprasteria.g4it.backend.common.model.FileToLoad;
import com.soprasteria.g4it.backend.common.model.LineError;
import com.soprasteria.g4it.backend.common.utils.Constants;
import com.soprasteria.g4it.backend.common.utils.CsvUtils;
import com.soprasteria.g4it.backend.exception.AsyncTaskException;
import com.soprasteria.g4it.backend.server.gen.api.dto.InAiServiceRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InNonItActivityRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InApplicationRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InDatacenterRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InPhysicalEquipmentRest;
import com.soprasteria.g4it.backend.server.gen.api.dto.InVirtualEquipmentRest;
import jakarta.annotation.PostConstruct;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Service;

import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.stream.Collectors;

import static java.util.stream.Collectors.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class LoadFileService {

    private static final String REJECTED = "rejected";

    private final CsvFileMapperInfo csvFileMapperInfo;
    private final MessageSource messageSource;
    private final LoadDatacenterService loadDatacenterService;

    private final LoadPhysicalEquipmentService loadPhysicalEquipmentService;
    private final LoadVirtualEquipmentService loadVirtualEquipmentService;
    private final LoadApplicationService loadApplicationService;
    private final LoadAiServiceService loadAiServiceService;
    private final LoadNonItActivityService loadNonItActivityService;
    private final CsvToInMapper csvToInMapper;
    private final InventoryRepository inventoryRepository;
    private final InVirtualEquipmentRepository inVirtualEquipmentRepository;
    private final InApplicationRepository inApplicationRepository;

    @Value("${local.working.folder}")
    private String localWorkingFolder;

    @PostConstruct
    public void initFolder() throws IOException {
        Files.createDirectories(Path.of(localWorkingFolder, REJECTED));
    }

    /**
     * Validates that the given converted file's path stays within the expected
     * local working directory, protecting against path traversal before performing
     * local disk access (read). Uses lexical normalization only (no filesystem
     * access such as canonicalization), so the validation itself never touches
     * disk with the untrusted value prior to the boundary check.
     *
     * @param convertedFile the file to validate
     * @param context       the context, used for error logging
     * @return the validated file
     */
    private File validateConvertedFile(final File convertedFile, final Context context) {
        Path safePath = convertedFile.toPath().normalize();
        Path baseDir = Path.of(localWorkingFolder).normalize();
        if (!safePath.startsWith(baseDir)) {
            throw new AsyncTaskException(String.format("%s - Invalid converted file path '%s'",
                    context.log(), convertedFile.getName()));
        }
        return safePath.toFile();
    }

    /**
     * Manage an uploaded file
     * <p>
     * Converts the original file to a CSV file and processes the data
     *
     * @param context    the context
     * @param fileToLoad the file to load
     * @return the list of errors that occurred while processing the data
     */
    public List<String> manageFile(final Context context, FileToLoad fileToLoad) {


        List<String> errors = new ArrayList<>();
        errors.addAll(manageConvertedFile(context, fileToLoad));
        return errors;
    }

    /**
     * Manage a csv formatted file
     *
     * @param context    the context
     * @param fileToLoad the file to load
     * @return the list of errors
     */
    private List<String> manageConvertedFile(final Context context, FileToLoad fileToLoad) {
        List<String> errors = new ArrayList<>();
        List<LineError> readErrors;

        try (BufferedReader reader = new BufferedReader(new FileReader(validateConvertedFile(fileToLoad.getConvertedFile(), context)))) {
            CSVParser records = CSVFormat.RFC4180.builder()
                    .setHeader()
                    .setDelimiter(CsvUtils.DELIMITER)
                    .setAllowMissingColumnNames(true)
                    .setSkipHeaderRecord(false)
                    .build()
                    .parse(reader);

            Set<String> fileHeader = new HashSet<>(records.getHeaderNames());
            fileHeader.remove("");
            csvFileMapperInfo.getHeaderFields(fileToLoad.getFileType(), false).forEach(fileHeader::remove);
            if (!fileHeader.isEmpty()) {
                errors.add(messageSource.getMessage(
                        "header.unknown",
                        new String[]{fileToLoad.getOriginalFileName(), String.join(", ", fileHeader)},
                        context.getLocale()));
            }

            readErrors = switch (fileToLoad.getFileType()) {
                case DATACENTER -> readDatacenters(context, fileToLoad, records);
                case EQUIPEMENT_PHYSIQUE -> readPhysicalEquipments(context, fileToLoad, records);
                case EQUIPEMENT_VIRTUEL -> readVirtualEquipments(context, fileToLoad, records);
                case APPLICATION -> readApplications(context, fileToLoad, records);
                case AI_SERVICE -> readAiServices(context, fileToLoad, records);
                case NON_IT_ACTIVITIES -> readNonItActivities(context, fileToLoad, records);
                default -> throw new IllegalArgumentException();
            };
        } catch (AsyncTaskException e) {
            throw e;
        }
        catch ( Exception e) {
            throw new AsyncTaskException(String.format("%s - Error while managing converted file '%s'", context.log(),
                    fileToLoad.getConvertedFile().getName()), e);
        }

        if (!readErrors.isEmpty()) {
            writeRejected(context, readErrors, fileToLoad.getFileType(), fileToLoad.getConvertedFile(), fileToLoad.getOriginalFileName());
        }

        return errors;
    }


    /**
     * Append file rejected_${fileType.getFileName()}_local_date-time.csv
     *
     * @param context          the context
     * @param readErrors       the read errors
     * @param fileType         the file type
     * @param file             the file
     * @param originalFileName the original file name
     */
    private void writeRejected(final Context context, final List<LineError> readErrors, final FileType fileType, final File file, final String originalFileName) {
        Map<Integer, List<String>> errorsByLine = readErrors.stream()
                .collect(groupingBy(LineError::line, mapping(LineError::error, toList())));

        String rejectedFileName = String.join("_", REJECTED, fileType.getFileName(), context.getDatetime().format(Constants.FILE_DATE_TIME_FORMATTER)) + Constants.CSV;
        String pathId = context.getInventoryId() != null ? String.valueOf(context.getInventoryId()) : context.getDigitalServiceVersionUid();

        // Validate the rejected output path stays within the expected working
        // directory, protecting against path traversal via a crafted pathId
        // (e.g. digitalServiceVersionUid) before performing local disk access.
        // Pure lexical normalization + startsWith checks (no filesystem access).
        Path rejectedBaseDir = Path.of(localWorkingFolder, REJECTED).normalize();
        Path rejectedDir = rejectedBaseDir.resolve(pathId).normalize();
        if (!rejectedDir.startsWith(rejectedBaseDir)) {
            throw new AsyncTaskException(String.format("%s - Invalid rejected folder path for pathId '%s'", context.log(), pathId));
        }
        Path rejectedFilePath = rejectedDir.resolve(rejectedFileName).normalize();
        if (!rejectedFilePath.startsWith(rejectedDir)) {
            throw new AsyncTaskException(String.format("%s - Invalid rejected file path '%s'", context.log(), rejectedFileName));
        }
        File rejectedDirFile = rejectedDir.toFile();
        File rejectedFile = rejectedFilePath.toFile();

        try {
            Files.createDirectories(rejectedDirFile.toPath());
        } catch (IOException e) {
            throw new AsyncTaskException(String.format("%s - Cannot create local rejected folder", context.log()), e);
        }
        try (Reader reader = new FileReader(validateConvertedFile(file, context));
             BufferedWriter writer = new BufferedWriter(new FileWriter(rejectedFile, true))
        ) {

            int lineNumber = 2;
            BufferedReader br = new BufferedReader(reader);
            String line = br.readLine();
            if (line != null) {
                // add to header
                writer.write(String.join(CsvUtils.DELIMITER, line, "inputFileName", "lineNumber", "message"));
                writer.newLine();
            }

            while (line != null) {
                line = br.readLine();
                List<String> errorLines = errorsByLine.get(lineNumber);
                if (errorLines != null) {
                    writer.write(String.join(CsvUtils.DELIMITER, line, originalFileName, String.valueOf(lineNumber), String.join(", ", errorLines)));
                    writer.newLine();
                }
                lineNumber++;
            }
        } catch (IOException e) {
            throw new AsyncTaskException(String.format("%s - Cannot read local csv file %s", context.log(), originalFileName), e);
        }
    }

    /**
     * Read datacenters from records
     *
     * @param context the context
     * @param records the CSVParser records
     * @return the list of error
     */
    private List<LineError> readDatacenters(final Context context, FileToLoad fileToLoad, final CSVParser records) {
        int row = 1;
        int pageNumber = 0;
        List<LineError> errors = new ArrayList<>();

        // read file locally by PAGE_SIZE lines page
        List<InDatacenterRest> objects = new ArrayList<>(Constants.BATCH_SIZE);

        for (CSVRecord csvRecord : records) {
            objects.add(csvToInMapper.csvInDatacenterToRest(csvRecord, context.getInventoryId(), context.getDigitalServiceVersionUid()));
            if (row >= Constants.BATCH_SIZE) {
                errors.addAll(loadDatacenterService.execute(context, fileToLoad, pageNumber, objects));
                objects.clear();
                row = 1;
                pageNumber++;
            } else {
                row++;
            }
        }

        errors.addAll(loadDatacenterService.execute(context, fileToLoad, pageNumber, objects));
        objects.clear();

        return errors;
    }

    /**
     * Read physical equipments from records
     *
     * @param context the context
     * @param records the CSVParser records
     * @return the list of error
     */
    private List<LineError> readPhysicalEquipments(final Context context, final FileToLoad fileToLoad, final CSVParser records) {
        int row = 1;
        int pageNumber = 0;
        List<LineError> errors = new ArrayList<>();

        // read file locally by PAGE_SIZE lines page
        List<InPhysicalEquipmentRest> objects = new ArrayList<>(Constants.BATCH_SIZE);

        for (CSVRecord csvRecord : records) {
            int line = Constants.BATCH_SIZE * pageNumber + row + 1;
            validateUsageFields(csvRecord, fileToLoad, line);
            objects.add(csvToInMapper.csvInPhysicalEquipmentToRest(csvRecord, context.getInventoryId(), context.getDigitalServiceVersionUid()));
            if (row >= Constants.BATCH_SIZE) {
                errors.addAll(loadPhysicalEquipmentService.execute(context, fileToLoad, pageNumber, objects));
                objects.clear();
                row = 1;
                pageNumber++;
            } else {
                row++;
            }
        }

        errors.addAll(loadPhysicalEquipmentService.execute(context, fileToLoad, pageNumber, objects));
        objects.clear();

        return errors;
    }

    /**
     * Read virtual equipments from records
     *
     * @param context the context
     * @param records the CSVParser records
     * @return the list of error
     */
    private List<LineError> readVirtualEquipments(final Context context, final FileToLoad fileToLoad, final CSVParser records) {
        int row = 1;
        int pageNumber = 0;
        List<LineError> errors = new ArrayList<>();

        // read file locally by PAGE_SIZE lines page
        List<InVirtualEquipmentRest> objects = new ArrayList<>(Constants.BATCH_SIZE);

        for (CSVRecord csvRecord : records) {
            objects.add(csvToInMapper.csvInVirtualEquipmentToRest(csvRecord, context.getInventoryId(), context.getDigitalServiceVersionUid()));
            if (row >= Constants.BATCH_SIZE) {
                errors.addAll(loadVirtualEquipmentService.execute(context, fileToLoad, pageNumber, objects));
                objects.clear();
                row = 1;
                pageNumber++;
            } else {
                row++;
            }
        }

        errors.addAll(loadVirtualEquipmentService.execute(context, fileToLoad, pageNumber, objects));
        objects.clear();

        return errors;
    }

    /**
     * Read applications from records
     *
     * @param context the context
     * @param records the CSVParser records
     * @return the list of error
     */
    private List<LineError> readApplications(final Context context, final FileToLoad fileToLoad, final CSVParser records) {
        int row = 1;
        int pageNumber = 0;
        List<LineError> errors = new ArrayList<>();

        // read file locally by PAGE_SIZE lines page
        List<InApplicationRest> objects = new ArrayList<>(Constants.BATCH_SIZE);

        for (CSVRecord csvRecord : records) {
            objects.add(csvToInMapper.csvInApplicationToRest(csvRecord, context.getInventoryId()));
            if (row >= Constants.BATCH_SIZE) {
                errors.addAll(loadApplicationService.execute(context, fileToLoad, pageNumber, objects));
                objects.clear();
                row = 1;
                pageNumber++;
            } else {
                row++;
            }
        }

        errors.addAll(loadApplicationService.execute(context, fileToLoad, pageNumber, objects));
        objects.clear();

        return errors;
    }

    /**
     * Read AI services from records
     *
     * @param context the context
     * @param records the CSVParser records
     * @return the list of error
     */
    private List<LineError> readAiServices(final Context context, final FileToLoad fileToLoad, final CSVParser records) {
        int row = 1;
        int pageNumber = 0;
        List<LineError> errors = new ArrayList<>();

        // read file locally by PAGE_SIZE lines page
        List<InAiServiceRest> objects = new ArrayList<>(Constants.BATCH_SIZE);

        for (CSVRecord csvRecord : records) {
            objects.add(csvToInMapper.csvInAiServiceToRest(csvRecord, context.getInventoryId()));
            if (row >= Constants.BATCH_SIZE) {
                errors.addAll(loadAiServiceService.execute(context, fileToLoad, pageNumber, objects));
                objects.clear();
                row = 1;
                pageNumber++;
            } else {
                row++;
            }
        }

        errors.addAll(loadAiServiceService.execute(context, fileToLoad, pageNumber, objects));
        objects.clear();

        return errors;
    }

    /**
     * Read non-IT activity file and manage errors
     *
     * @param context the context
     * @param records the CSVParser records
     * @return the list of error
     */
    private List<LineError> readNonItActivities(final Context context, final FileToLoad fileToLoad, final CSVParser records) {
        int row = 1;
        int pageNumber = 0;
        List<LineError> errors = new ArrayList<>();

        // read file locally by PAGE_SIZE lines page
        List<InNonItActivityRest> objects = new ArrayList<>(Constants.BATCH_SIZE);

        for (CSVRecord csvRecord : records) {
            objects.add(csvToInMapper.csvInNonItActivityToRest(csvRecord, context.getInventoryId()));
            if (row >= Constants.BATCH_SIZE) {
                errors.addAll(loadNonItActivityService.execute(context, fileToLoad, pageNumber, objects));
                objects.clear();
                row = 1;
                pageNumber++;
            } else {
                row++;
            }
        }

        errors.addAll(loadNonItActivityService.execute(context, fileToLoad, pageNumber, objects));
        objects.clear();

        return errors;
    }

    @Transactional
    void setInventoryCounts(final Long inventoryId) {
        Inventory inventory = inventoryRepository.findById(inventoryId)
                .orElseThrow();

        inventory.setDataCenterCount(loadDatacenterService.getDatacenterCount(inventoryId));
        inventory.setPhysicalEquipmentCount(loadPhysicalEquipmentService.getPhysicalEquipmentCount(inventoryId));
        inventory.setVirtualEquipmentCount(loadVirtualEquipmentService.getVirtualEquipmentCount(inventoryId));
        inventory.setCloudServiceCount(loadVirtualEquipmentService.getCloudServiceCount(inventoryId));
        inventory.setApplicationCount(loadApplicationService.getApplicationCount(inventoryId));
        inventory.setAiServiceCount(loadAiServiceService.getAiServiceCount(inventoryId));
        inventory.setNonItActivityCount(loadNonItActivityService.getNonItActivityCount(inventoryId));

        inventoryRepository.save(inventory);
    }

    /**
     * Check mandatory headers
     *
     * @param context the context
     * @return list of missing mandatory headers
     */
    public List<String> mandatoryHeadersCheck(final Context context) {
        List<String> errors = new ArrayList<>();

        for (FileType fileType : List.of(FileType.DATACENTER, FileType.EQUIPEMENT_PHYSIQUE, FileType.EQUIPEMENT_VIRTUEL, FileType.APPLICATION, FileType.AI_SERVICE, FileType.NON_IT_ACTIVITIES)) {
            for (FileToLoad fileToLoad : context.getFilesToLoad()) {
                if (fileType.equals(fileToLoad.getFileType())) {

                    try (BufferedReader reader = new BufferedReader(new FileReader(validateConvertedFile(fileToLoad.getConvertedFile(), context)))) {
                        CSVParser records = CSVFormat.RFC4180.builder()
                                .setHeader()
                                .setDelimiter(CsvUtils.DELIMITER)
                                .setAllowMissingColumnNames(true)
                                .setSkipHeaderRecord(false)
                                .build()
                                .parse(reader);

                        Set<String> mandatoryHeaderFields = csvFileMapperInfo.getHeaderFields(fileToLoad.getFileType(), true);
                        records.getHeaderNames().forEach(mandatoryHeaderFields::remove);

                        if (!mandatoryHeaderFields.isEmpty()) {
                            errors.add(messageSource.getMessage(
                                    "header.mandatory",
                                    new String[]{fileToLoad.getOriginalFileName(), String.join(", ", mandatoryHeaderFields)},
                                    context.getLocale())
                            );
                        }

                    } catch (Exception e) {
                        throw new AsyncTaskException(String.format("%s - Error while managing converted file '%s'", context.log(),
                                fileToLoad.getConvertedFile().getName()), e);
                    }
                }
            }
        }

        return errors;
    }

    @Transactional
    public void linkApplicationsToVirtualEquipments(Long inventoryId) {
        // Load all virtual equipments
        Map<String, InVirtualEquipment> virtualMap = inVirtualEquipmentRepository.findByInventoryId(inventoryId)
                .stream()
                .collect(Collectors.toMap(InVirtualEquipment::getName, ve -> ve));

        // Find all applications with missing physical equipment
        List<InApplication> applicationsToLink = inApplicationRepository.findByInventoryIdAndPhysicalEquipmentNameIsNull(inventoryId);

        for (InApplication app : applicationsToLink) {
            InVirtualEquipment ve = virtualMap.get(app.getVirtualEquipmentName());
            if (ve != null) {
                app.setPhysicalEquipmentName(ve.getPhysicalEquipmentName());
                // optionally update other derived fields
                inApplicationRepository.save(app);
            }
        }
    }

    private void validateUsageFields(
            final CSVRecord csvRecord,
            final FileToLoad fileToLoad,
            final int line) {

        String usageContext = CsvUtils.read(csvRecord, "contexteUsage");
        String usageFraction = CsvUtils.read(csvRecord, "fractionUsage");

        List<LineError> errors = new ArrayList<>();

        if (!csvToInMapper.isValidUsageContext(usageContext)) {
            errors.add(new LineError(
                    fileToLoad.getFilename(),
                    line,
                    ErrorConstants.INVALID_USAGE_CONTEXT));
        }

        if (!csvToInMapper.isValidUsageFraction(usageFraction)) {
            errors.add(new LineError(
                    fileToLoad.getFilename(),
                    line,
                    ErrorConstants.INVALID_USAGE_FRACTION));
        }

        if (!errors.isEmpty()) {
            Map<Integer, List<LineError>> coherenceErrors =
                    new HashMap<>(fileToLoad.getCoherenceErrorByLineNumer());

            coherenceErrors.merge(line, errors, (existing, additional) -> {
                List<LineError> merged = new ArrayList<>(existing);
                merged.addAll(additional);
                return merged;
            });

            fileToLoad.setCoherenceErrorByLineNumer(coherenceErrors);
        }
    }


}
