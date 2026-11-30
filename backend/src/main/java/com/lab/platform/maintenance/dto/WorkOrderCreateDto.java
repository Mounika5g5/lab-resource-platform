package com.lab.platform.maintenance.dto;

import com.lab.platform.maintenance.MaintenancePriority;
import com.lab.platform.maintenance.WorkOrderType;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class WorkOrderCreateDto {
    @NotNull(message = "Equipment ID is required")
    private Long equipmentId;

    @NotNull(message = "Type is required")
    private WorkOrderType type;

    private MaintenancePriority priority = MaintenancePriority.MEDIUM;
    private Long assignedTechnicianId;
    private LocalDateTime scheduledDate;
    private LocalDateTime expectedEndDate;
    private String description;
}
