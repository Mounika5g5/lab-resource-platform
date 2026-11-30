package com.lab.platform.notification.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class NotificationPreferenceDto {
    private boolean emailNotifications;
    private boolean pushNotifications;
    private boolean bookingReminders;
    private boolean maintenanceAlerts;
    private boolean billingAlerts;
}
