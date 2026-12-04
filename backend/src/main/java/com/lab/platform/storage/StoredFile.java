package com.lab.platform.storage;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "stored_files")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StoredFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 500)
    private String storedFileName;

    @Column(nullable = false, length = 500)
    private String originalFileName;

    @Column(length = 150)
    private String contentType;

    private Long fileSize;

    @Column(name = "data_base64", nullable = false, columnDefinition = "TEXT")
    private String dataBase64;

    private LocalDateTime uploadedAt;

    @PrePersist
    public void prePersist() {
        if (this.uploadedAt == null) {
            this.uploadedAt = LocalDateTime.now();
        }
    }
}
