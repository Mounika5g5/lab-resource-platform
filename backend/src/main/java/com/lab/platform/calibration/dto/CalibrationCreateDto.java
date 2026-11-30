package com.lab.platform.calibration.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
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
    @JsonAlias({"expirationDate", "nextDueDate"})
    private LocalDate nextDueDate;

    @JsonAlias({"calibratedBy", "performedBy"})
    private String performedBy;

    @JsonAlias({"certificateDocumentPath", "certificateUrl"})
    private String certificateUrl;

    @JsonAlias({"certificateNotes", "notes"})
    private String notes;
}
