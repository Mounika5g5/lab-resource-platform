package com.lab.platform.maintenance.dto;

import com.lab.platform.maintenance.ScheduleStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class PreventiveScheduleResponseDto {
    private Long id;
    private Long equipmentId;
    private String equipmentName;
    private String equipmentModel;
    private String location;
    private Long institutionId;
    private Integer repeatPeriodDays;
    private LocalDate lastCompletedDate;
    private LocalDate nextDueDate;
    private Boolean active;
    private ScheduleStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
