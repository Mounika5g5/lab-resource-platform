package com.lab.platform.calibration.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class CalibrationCreateDto {
    @NotNull(message = "Equipment ID is required")
    private Long equipmentId;

    @NotNull(message = "Calibration date is required")
    private LocalDate calibrationDate;

    @NotNull(message = "Next due date is required")
    private LocalDate nextDueDate;

    private String performedBy;
    private String certificateUrl;
    private String notes;
}
