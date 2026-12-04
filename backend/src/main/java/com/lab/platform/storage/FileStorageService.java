package com.lab.platform.storage;

import com.lab.platform.common.BadRequestException;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    private final Path uploadDir;
    private final StoredFileRepository storedFileRepository;
    private static final long MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB (matches spring.servlet.multipart)
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "png", "jpg", "jpeg", "webp");
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "application/pdf",
            "image/png",
            "image/jpeg",
            "image/jpg",
            "image/webp"
    );

    // Short-lived tokens: token -> TokenEntry
    private final Map<String, TokenEntry> tokenStore = new ConcurrentHashMap<>();

    public FileStorageService(
            @Value("${app.upload.dir:./uploads}") String uploadPath,
            StoredFileRepository storedFileRepository) {
        this.storedFileRepository = storedFileRepository;
        this.uploadDir = initializeWritableDirectory(uploadPath);
    }

    private Path initializeWritableDirectory(String uploadPath) {
        Path primary = Paths.get(uploadPath).toAbsolutePath().normalize();
        try {
            Files.createDirectories(primary);
            if (Files.isWritable(primary)) {
                return primary;
            }
        } catch (IOException | SecurityException ex) {
            log.warn("Primary upload directory '{}' is not writable ({}). Falling back to temp dir.", primary, ex.getMessage());
        }

        Path fallback = Paths.get(System.getProperty("java.io.tmpdir"), "lab-platform-uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(fallback);
        } catch (IOException ex) {
            log.warn("Could not create fallback temp directory '{}': {}", fallback, ex.getMessage());
        }
        return fallback;
    }

    @Transactional
    public FileUploadResponse storeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Cannot upload an empty file.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException("File size exceeds maximum limit of 20 MB.");
        }

        String rawName = Objects.requireNonNullElse(file.getOriginalFilename(), "certificate.pdf");
        String originalFilename = StringUtils.cleanPath(Paths.get(rawName).getFileName().toString());
        if (originalFilename.isBlank()) {
            originalFilename = "certificate.pdf";
        }

        String extension = "";
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex > 0) {
            extension = originalFilename.substring(dotIndex + 1).toLowerCase();
        }

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BadRequestException("Invalid file extension: " + extension + ". Allowed: PDF, PNG, JPG, JPEG, WEBP.");
        }

        String contentType = file.getContentType();
        if (contentType == null || contentType.isBlank()) {
            contentType = extension.equals("pdf") ? "application/pdf" : "image/" + (extension.equals("jpg") ? "jpeg" : extension);
        } else if (!ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            log.warn("MIME type {} not in standard list, but extension {} is valid.", contentType, extension);
        }

        String safeBaseName = originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");
        if (safeBaseName.length() > 140) {
            safeBaseName = safeBaseName.substring(safeBaseName.length() - 140);
        }
        String storedFileName = UUID.randomUUID() + "_" + safeBaseName;

        byte[] fileBytes;
        try {
            fileBytes = file.getBytes();
        } catch (IOException e) {
            throw new RuntimeException("Failed to read uploaded file: " + originalFilename, e);
        }

        // Persist in database so files survive container restarts/sleeps on Render
        StoredFile entity = StoredFile.builder()
                .storedFileName(storedFileName)
                .originalFileName(originalFilename)
                .contentType(contentType)
                .fileSize((long) fileBytes.length)
                .dataBase64(Base64.getEncoder().encodeToString(fileBytes))
                .build();
        storedFileRepository.save(entity);

        // Best-effort local disk cache
        try {
            Files.createDirectories(this.uploadDir);
            Path targetLocation = this.uploadDir.resolve(storedFileName).normalize();
            Files.write(targetLocation, fileBytes, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
        } catch (IOException | SecurityException e) {
            log.warn("Disk cache write skipped for '{}': {}", storedFileName, e.getMessage());
        }

        // Generate 10-minute download token
        String token = generateDownloadToken(storedFileName, originalFilename, contentType);

        return FileUploadResponse.builder()
                .fileName(originalFilename)
                .storedFileName(storedFileName)
                .contentType(contentType)
                .fileSize((long) fileBytes.length)
                .downloadToken(token)
                .fileUrl("/api/files/download?token=" + token)
                .build();
    }

    public String generateDownloadToken(String storedFileName, String downloadName, String contentType) {
        String token = UUID.randomUUID().toString();
        tokenStore.put(token, new TokenEntry(storedFileName, downloadName, contentType, LocalDateTime.now().plusMinutes(10)));
        return token;
    }

    @Transactional(readOnly = true)
    public DownloadInfo getFileByToken(String token) {
        TokenEntry entry = tokenStore.get(token);
        if (entry == null) {
            throw new UnauthorizedException("Invalid or expired download link.");
        }
        if (entry.expiresAt.isBefore(LocalDateTime.now())) {
            tokenStore.remove(token);
            throw new UnauthorizedException("Download link has expired. Links are valid for 10 minutes.");
        }

        // 1. Try local disk cache first
        try {
            Path filePath = this.uploadDir.resolve(entry.storedFileName).normalize();
            if (Files.exists(filePath) && Files.isReadable(filePath)) {
                Resource resource = new UrlResource(filePath.toUri());
                if (resource.exists() && resource.isReadable()) {
                    return new DownloadInfo(resource, entry.downloadName, entry.contentType);
                }
            }
        } catch (MalformedURLException | SecurityException e) {
            log.debug("Disk cache miss for '{}': {}", entry.storedFileName, e.getMessage());
        }

        // 2. Fallback to persistent database record
        StoredFile dbFile = storedFileRepository.findByStoredFileName(entry.storedFileName)
                .orElseThrow(() -> new ResourceNotFoundException("File not found or cannot be read: " + entry.downloadName));
        byte[] decoded = Base64.getDecoder().decode(dbFile.getDataBase64());
        String resolvedContentType = entry.contentType != null ? entry.contentType : dbFile.getContentType();
        String resolvedName = entry.downloadName != null ? entry.downloadName : dbFile.getOriginalFileName();
        return new DownloadInfo(new ByteArrayResource(decoded), resolvedName, resolvedContentType);
    }

    public record TokenEntry(String storedFileName, String downloadName, String contentType, LocalDateTime expiresAt) {}
    public record DownloadInfo(Resource resource, String fileName, String contentType) {}
}
