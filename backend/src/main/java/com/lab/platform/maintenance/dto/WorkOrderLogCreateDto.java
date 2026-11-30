package com.lab.platform.maintenance.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class WorkOrderLogCreateDto {
    @NotBlank(message = "Log note is required")
    private String note;
}
