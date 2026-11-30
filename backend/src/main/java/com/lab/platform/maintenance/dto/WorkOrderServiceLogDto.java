package com.lab.platform.maintenance.dto;

import com.lab.platform.maintenance.WorkOrderStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class WorkOrderServiceLogDto {
    private Long id;
    private Long workOrderId;
    private Long authorId;
    private String authorName;
    private String note;
    private WorkOrderStatus previousStatus;
    private WorkOrderStatus newStatus;
    private LocalDateTime createdAt;
}
