package com.lab.platform.maintenance.dto;

import com.lab.platform.maintenance.MaintenancePriority;
import com.lab.platform.maintenance.MaintenanceRequestStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class MaintenanceRequestResponseDto {
    private Long id;
    private Long equipmentId;
    private String equipmentName;
    private String equipmentModel;
    private String location;
    private Long institutionId;
    private String institutionName;
    private Long userId;
    private String userName;
    private String userEmail;
    private String title;
    private String description;
    private MaintenancePriority priority;
    private MaintenanceRequestStatus status;
    private Long reviewerId;
    private String reviewerName;
    private LocalDateTime reviewedAt;
    private String reviewerNotes;
    private Long linkedWorkOrderId;
    private String linkedWorkOrderNumber;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
