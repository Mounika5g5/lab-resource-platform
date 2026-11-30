package com.lab.platform.storage;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileStorageService fileStorageService;

    public FileController(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/upload")
    public ResponseEntity<FileUploadResponse> uploadFile(@RequestParam("file") MultipartFile file) {
        FileUploadResponse response = fileStorageService.storeFile(file);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/download")
    public ResponseEntity<Resource> downloadFile(@RequestParam("token") String token) {
        FileStorageService.DownloadInfo info = fileStorageService.getFileByToken(token);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(info.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + info.fileName() + "\"")
                .body(info.resource());
    }

    @GetMapping("/token")
    public ResponseEntity<String> getDownloadToken(@RequestParam("storedFileName") String storedFileName,
                                                   @RequestParam("originalFileName") String originalFileName,
                                                   @RequestParam(value = "contentType", defaultValue = "application/pdf") String contentType) {
        String token = fileStorageService.generateDownloadToken(storedFileName, originalFileName, contentType);
        return ResponseEntity.ok(token);
    }
}
