package com.lab.platform.notification.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class NotificationPayloadDto {
    private long unreadCount;
    private NotificationDto latestNotification;
}
