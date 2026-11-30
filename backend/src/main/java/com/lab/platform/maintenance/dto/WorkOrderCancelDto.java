package com.lab.platform.maintenance.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class WorkOrderCancelDto {
    @NotBlank(message = "Cancellation reason is required")
    private String cancellationReason;
}
