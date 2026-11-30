package com.lab.platform.storage;

import com.lab.platform.common.BadRequestException;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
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
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "png", "jpg", "jpeg");
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "application/pdf",
            "image/png",
            "image/jpeg",
            "image/jpg"
    );

    // Short-lived tokens: token -> TokenEntry
    private final Map<String, TokenEntry> tokenStore = new ConcurrentHashMap<>();

    public FileStorageService(@Value("${app.upload.dir:./uploads}") String uploadPath) {
        this.uploadDir = Paths.get(uploadPath).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadDir);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize upload directory: " + this.uploadDir, e);
        }
    }

    public FileUploadResponse storeFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BadRequestException("Cannot upload an empty file.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException("File size exceeds maximum limit of 10 MB.");
        }

        String originalFilename = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "file"));
        String extension = "";
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex > 0) {
            extension = originalFilename.substring(dotIndex + 1).toLowerCase();
        }

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BadRequestException("Invalid file extension: " + extension + ". Allowed: PDF, PNG, JPG, JPEG.");
        }

        String contentType = file.getContentType();
        if (contentType != null && !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            log.warn("MIME type {} not in standard list, but extension {} is valid.", contentType, extension);
        }

        String storedFileName = UUID.randomUUID().toString() + "_" + originalFilename.replaceAll("\\s+", "_");
        Path targetLocation = this.uploadDir.resolve(storedFileName);

        try {
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file: " + originalFilename, e);
        }

        // Generate 10-minute download token
        String token = generateDownloadToken(storedFileName, originalFilename, contentType != null ? contentType : "application/octet-stream");

        return FileUploadResponse.builder()
                .fileName(originalFilename)
                .storedFileName(storedFileName)
                .contentType(contentType)
                .fileSize(file.getSize())
                .downloadToken(token)
                .fileUrl("/api/files/download?token=" + token)
                .build();
    }

    public String generateDownloadToken(String storedFileName, String downloadName, String contentType) {
        String token = UUID.randomUUID().toString();
        tokenStore.put(token, new TokenEntry(storedFileName, downloadName, contentType, LocalDateTime.now().plusMinutes(10)));
        return token;
    }

    public DownloadInfo getFileByToken(String token) {
        TokenEntry entry = tokenStore.get(token);
        if (entry == null) {
            throw new UnauthorizedException("Invalid or expired download link.");
        }
        if (entry.expiresAt.isBefore(LocalDateTime.now())) {
            tokenStore.remove(token);
            throw new UnauthorizedException("Download link has expired. Links are valid for 10 minutes.");
        }

        try {
            Path filePath = this.uploadDir.resolve(entry.storedFileName).normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("File not found or cannot be read: " + entry.downloadName);
            }
            return new DownloadInfo(resource, entry.downloadName, entry.contentType);
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Malformed URL for file: " + entry.downloadName);
        }
    }

    public record TokenEntry(String storedFileName, String downloadName, String contentType, LocalDateTime expiresAt) {}
    public record DownloadInfo(Resource resource, String fileName, String contentType) {}
}
