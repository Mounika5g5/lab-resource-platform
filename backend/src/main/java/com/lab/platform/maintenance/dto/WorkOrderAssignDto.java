package com.lab.platform.maintenance.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class WorkOrderAssignDto {
    @NotNull(message = "Technician ID is required")
    private Long technicianId;
}
