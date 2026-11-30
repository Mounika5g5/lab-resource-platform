package com.lab.platform.maintenance.dto;

import com.lab.platform.maintenance.MaintenancePriority;
import com.lab.platform.maintenance.WorkOrderStatus;
import com.lab.platform.maintenance.WorkOrderType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class WorkOrderResponseDto {
    private Long id;
    private String workOrderNumber;
    private Long equipmentId;
    private String equipmentName;
    private String equipmentModel;
    private String location;
    private Long institutionId;
    private String institutionName;
    private WorkOrderType type;
    private MaintenancePriority priority;
    private WorkOrderStatus status;
    private Long assignedTechnicianId;
    private String assignedTechnicianName;
    private String assignedTechnicianEmail;
    private Long maintenanceRequestId;
    private String maintenanceRequestTitle;
    private Long preventiveScheduleId;
    private LocalDateTime scheduledDate;
    private LocalDateTime expectedEndDate;
    private LocalDateTime actualStartDate;
    private LocalDateTime actualEndDate;
    private Long downtimeMinutes;
    private BigDecimal cost;
    private String resolutionNotes;
    private String cancellationReason;
    private List<WorkOrderServiceLogDto> serviceLogs;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
