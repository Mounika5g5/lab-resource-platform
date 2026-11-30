package com.lab.platform.technician;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TechnicianWorkloadDto {
    private Long technicianId;
    private String name;
    private String email;
    private String departmentName;
    private int assignedCount;
    private int inProgressCount;
    private int overdueCount;
    private int completedTotal;
}
