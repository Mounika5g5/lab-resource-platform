package com.lab.platform.maintenance.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class PreventiveScheduleCreateDto {
    @NotNull(message = "Equipment ID is required")
    private Long equipmentId;

    @NotNull(message = "Repeat period days is required")
    @Min(value = 1, message = "Repeat period must be at least 1 day")
    private Integer repeatPeriodDays;

    @NotNull(message = "Next due date is required")
    private LocalDate nextDueDate;

    private Boolean active = true;
}
