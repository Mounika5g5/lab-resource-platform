package com.lab.platform.maintenance.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class MaintenanceRequestRejectDto {
    @NotBlank(message = "Remarks are required for rejection")
    private String remarks;
}
