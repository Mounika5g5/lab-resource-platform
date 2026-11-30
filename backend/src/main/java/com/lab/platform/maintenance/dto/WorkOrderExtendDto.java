package com.lab.platform.maintenance.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class WorkOrderExtendDto {
    @NotNull(message = "New expected end date is required")
    private LocalDateTime newExpectedEndDate;
    private String reason;
}
