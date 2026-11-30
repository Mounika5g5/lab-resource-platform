package com.lab.platform.technician;

import com.lab.platform.maintenance.dto.WorkOrderResponseDto;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class TechnicianTaskGroupDto {
    private List<WorkOrderResponseDto> overdue;
    private List<WorkOrderResponseDto> today;
    private List<WorkOrderResponseDto> thisWeek;
    private List<WorkOrderResponseDto> later;
    private int totalPending;
}
