/*
 * G4IT
 * Copyright 2023 Sopra Steria
 *
 * This product includes software developed by
 * French Ecological Ministery (https://gitlab-forge.din.developpement-durable.gouv.fr/pub/numeco/m4g/numecoeval)
 */

package com.soprasteria.g4it.backend.apiloadinputfiles.util;

import com.soprasteria.g4it.backend.apifiles.business.FileSystemService;
import com.soprasteria.g4it.backend.apiloadinputfiles.business.asyncloadservice.FileConversionService;
import com.soprasteria.g4it.backend.common.filesystem.business.FileStorage;
import com.soprasteria.g4it.backend.common.filesystem.business.FileSystem;
import com.soprasteria.g4it.backend.common.filesystem.business.local.LocalFileService;
import com.soprasteria.g4it.backend.common.filesystem.model.FileFolder;
import com.soprasteria.g4it.backend.common.filesystem.model.FileType;
import com.soprasteria.g4it.backend.common.mapper.FileDescriptionRestMapper;
import com.soprasteria.g4it.backend.common.model.Context;
import com.soprasteria.g4it.backend.common.model.FileToLoad;
import com.soprasteria.g4it.backend.common.utils.Constants;
import com.soprasteria.g4it.backend.exception.AsyncTaskException;
import org.apache.commons.io.FileUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;


@Component
public class FileLoadingUtils {

    @Autowired
    FileSystemService fileSystemService;
    @Autowired
    LocalFileService localFileService;
    @Value("${local.working.folder}")
    private String localWorkingFolder;
    @Autowired
    private FileSystem fileSystem;
    @Autowired
    private FileDescriptionRestMapper fileDescriptionRestMapper;

    @Autowired
    private FileConversionService fileConversionService;


    /**
     * Download a file from file storage and put it in storagetmp/input/inventory
     *
     * @param context the context
     * @return the file path
     */
    public void downloadAllFileToLoad(Context context) {
        for (FileToLoad fileToLoad : context.getFilesToLoad()) {
            try (InputStream is = fileSystemService.downloadFile(context.getOrganization(), context.getWorkspaceId(), FileFolder.INPUT, fileToLoad.getFilename())) {
                // copy file to local storage tmp
                FileUtils.copyInputStreamToFile(is, fileToLoad.getFilePath().toFile());
            } catch (Exception e) {
                throw new AsyncTaskException(String.format("%s - Cannot download file %s from storage", context.log(), fileToLoad.getOriginalFileName()), e);
            }
        }


    }

    /**
     * Compute the folder path of the rejected file folder
     *
     * @param pathId : the given pathId
     * @return : the path of the rejected folder
     */
    public Path computeRejectedFolderPath(String pathId) {

        return Path.of(localWorkingFolder).resolve("rejected").resolve(pathId);

    }

    /**
     * Clean filenames from local and file storage
     *
     * @param fileStorage the file storage
     * @param filenames   the filename list
     */
    private void cleanFromLocalAndFileStorage(String inputPath, FileStorage fileStorage, List<String> filenames) {
        try {
            final Path baseDir = Path.of(localWorkingFolder).resolve(inputPath).normalize();
            for (String filename : filenames) {
                // Discard any directory component from the user-supplied filename (e.g. "../../etc/passwd"
                // becomes "passwd") before resolving, so traversal sequences cannot reach the file system call.
                final Path fileNameOnly = Path.of(filename).getFileName();
                if (fileNameOnly == null) {
                    throw new SecurityException("Invalid file path (path traversal attempt) for file: " + filename);
                }
                final Path resolved = baseDir.resolve(fileNameOnly.toString()).normalize();
                if (!resolved.startsWith(baseDir)) {
                    throw new SecurityException("Invalid file path (path traversal attempt) for file: " + filename);
                }
                Files.delete(resolved);
            }

            for (String filename : filenames) {
                fileStorage.delete(FileFolder.INPUT, filename);
            }
        } catch (IOException e) {
            throw new AsyncTaskException("An error occurred on cleaning files in local or remote storage", e);
        }
    }

    public boolean handelRejectedFiles(String organization, Long workspaceId, Long inventoryId, String digitalServiceVersionUid,
                                       Long taskId, List<String> filenames) {

        String pathId = null != inventoryId ? String.valueOf(inventoryId) : digitalServiceVersionUid;
        String inputPath = null != inventoryId ? "input/inventory" : "input/digital-service";

        FileStorage fileStorage = fileSystem.mount(organization, workspaceId.toString());
        boolean hasRejectedFile = uploadRejectedZip(pathId, taskId, fileStorage);
        cleanFromLocalAndFileStorage(inputPath, fileStorage, filenames);
        return hasRejectedFile;
    }

    /**
     * Upload rejected zip file
     *
     * @param pathId      the pathId
     * @param taskId      the task id
     * @param fileStorage the file storage
     * @return true if has any zip uploaded
     */
    private boolean uploadRejectedZip(String pathId, Long taskId, FileStorage fileStorage) {
        try {
            final Path rejectedFolderPath = computeRejectedFolderPath(pathId);
            if (Files.exists(rejectedFolderPath) && !localFileService.isEmpty(rejectedFolderPath)) {
                // create rejected zip file
                final File rejectedZipFile = localFileService.createZipFile(rejectedFolderPath, rejectedFolderPath.resolve(Constants.REJECTED_FILES_ZIP).toString());

                // send zip to file storage
                fileStorage.upload(rejectedZipFile.getAbsolutePath(), FileFolder.OUTPUT, taskId + "/" + rejectedZipFile.getName());

                // clear directory
                Arrays.stream(Objects.requireNonNull(rejectedFolderPath.toFile().listFiles())).forEach(File::delete);
                return true;
            }
            return false;
        } catch (IOException e) {
            throw new AsyncTaskException("An error occurred on file upload of rejected zip file", e);
        }
    }

    /**
     * Get original filename
     *
     * @param fileType the file type
     * @param filename the filename
     * @return the original filename
     */
    public String getOriginalFilename(final FileType fileType, final String filename) {
        // Stored filenames are prefixed with the enum's name() (see LoadInputFilesService#newFilenames
        // and FileToLoad#computeFileType), not fileType.getFileName() which uses a different naming
        // convention (e.g. AI_SERVICE -> "AIservices"). Use name() to keep the prefixes consistent.
        String patternString = "^" + Pattern.quote(fileType.name()) + "_(.+)$";
        Pattern pattern = Pattern.compile(patternString, Pattern.CASE_INSENSITIVE);
        Matcher matcher = pattern.matcher(filename);
        if (matcher.find()) {
            return matcher.group(1);
        }

        return "";
    }

    public List<FileToLoad> mapFileToLoad(List<String> filenames, boolean isInventory) {
        String inputPath = isInventory ? "input/inventory" : "input/digital-service";
        Path baseDir = Path.of(localWorkingFolder).resolve(inputPath).normalize();

        return filenames.stream().map(filename -> {
            FileToLoad fileToLoadDto = new FileToLoad();
            fileToLoadDto.setFilename(filename);
            fileToLoadDto.computeFileType();
            fileToLoadDto.setOriginalFileName(getOriginalFilename(fileToLoadDto.getFileType(), filename));

            Path resolvedPath = baseDir.resolve(filename).normalize();

            // Ensure the resolved path stays within the expected base directory,
            // preventing path traversal via a crafted filename (e.g. "../../etc/passwd").
            if (!resolvedPath.startsWith(baseDir)) {
                throw new SecurityException(
                        "Invalid file path (path traversal attempt) for file: " + filename);
            }

            fileToLoadDto.setFilePath(resolvedPath);
            return fileToLoadDto;
        }).toList();

    }

    public void convertAllFileToLoad(Context context) throws AsyncTaskException {

        for (FileToLoad fileToLoad : context.getFilesToLoad()) {
            try {
                Path safePath = validateAndNormalize(fileToLoad.getFilePath(), fileToLoad.getOriginalFileName());
                fileToLoad.setConvertedFile(fileConversionService.convertFileToCsv(safePath.toFile(), fileToLoad.getOriginalFileName()));
            } catch (Exception e) {
                throw new AsyncTaskException(String.format("%s - Error while converting file '%s'", context.log(),
                        fileToLoad.getOriginalFileName()), e);
            }
        }

    }

    /**
     * Normalizes the given file path and ensures it does not escape its expected
     * base directory, protecting against path traversal (e.g. "../../etc/passwd").
     * <p>
     * When the application's configured working folder is available, it is used
     * as the trusted root boundary (strongest guarantee). Otherwise, the path's
     * own parent directory is used as the boundary (e.g. in unit tests that build
     * {@link FileToLoad} instances directly without wiring the full Spring context).
     *
     * @param rawPath          the candidate file path, potentially derived from user input
     * @param originalFileName the original filename, used for error reporting only
     * @return the normalized, validated path
     */
    private Path validateAndNormalize(Path rawPath, String originalFileName) {

        Path safePath = rawPath.normalize();

        Path baseDir = (localWorkingFolder != null && !localWorkingFolder.isBlank())
                ? Path.of(localWorkingFolder).normalize()
                : rawPath.getParent().normalize();

        if (!safePath.startsWith(baseDir)) {
            throw new SecurityException("Invalid file path for file: " + originalFileName);
        }

        return safePath;
    }

    public void cleanConvertedFiles(Context context) {
        for (FileToLoad fileToLoad : context.getFilesToLoad()) {
            try {
                Files.delete(fileToLoad.getConvertedFile().toPath());
            } catch (Exception e) {
                throw new AsyncTaskException(String.format("%s - Error while deleting converted file '%s'", context.log(),
                        fileToLoad.getOriginalFileName()), e);
            }
        }
    }
}