package com.lab.platform.storage;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class FileUploadResponse {
    private String fileName;
    private String storedFileName;
    private String contentType;
    private long fileSize;
    private String downloadToken;
    private String fileUrl;
}
