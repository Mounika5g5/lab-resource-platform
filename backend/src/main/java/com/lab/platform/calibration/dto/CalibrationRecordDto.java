package com.lab.platform.calibration.dto;

import com.lab.platform.calibration.CalibrationState;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class CalibrationRecordDto {
    private Long id;
    private Long equipmentId;
    private String equipmentName;
    private String equipmentModel;
    private String assetTag;
    private String location;
    private LocalDate calibrationDate;
    private LocalDate nextDueDate;
    private String performedBy;
    private String certificateUrl;
    private String notes;
    private Long workOrderId;
    private String workOrderNumber;
    private CalibrationState status;
    private LocalDateTime createdAt;
}
