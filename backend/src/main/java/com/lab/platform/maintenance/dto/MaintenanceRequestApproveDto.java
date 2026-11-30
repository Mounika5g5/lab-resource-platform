package com.lab.platform.maintenance.dto;

import com.lab.platform.maintenance.MaintenancePriority;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class MaintenanceRequestApproveDto {
    private Long assignedTechnicianId;
    private MaintenancePriority priority;
    private LocalDateTime scheduledDate;
    private LocalDateTime expectedEndDate;
    private String notes;
}
