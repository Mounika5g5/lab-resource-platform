package com.lab.platform.notification.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class NotificationDto {
    private Long id;
    private Long userId;
    private String title;
    private String message;
    private String type;
    private boolean read;
    private String linkUrl;
    private LocalDateTime createdAt;
}
