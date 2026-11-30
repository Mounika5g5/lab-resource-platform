package com.lab.platform.maintenance.dto;

import com.lab.platform.maintenance.MaintenancePriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class MaintenanceRequestCreateDto {
    @NotNull(message = "Equipment ID is required")
    private Long equipmentId;

    private String title;

    @NotBlank(message = "Description is required")
    private String description;

    private MaintenancePriority priority = MaintenancePriority.MEDIUM;
}
