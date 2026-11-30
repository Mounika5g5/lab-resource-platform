package com.lab.platform.billing.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class CostOverviewDto {
    private BigDecimal totalUsageRevenue;
    private BigDecimal totalMaintenanceCost;
    private BigDecimal netBalance;
    private List<DepartmentAllocationDto> departmentAllocations;
    private List<EquipmentCostDto> equipmentCosts;

    @Data
    @Builder
    public static class DepartmentAllocationDto {
        private Long departmentId;
        private String departmentName;
        private BigDecimal totalSpend;
        private double percentageOfTotal;
    }

    @Data
    @Builder
    public static class EquipmentCostDto {
        private Long equipmentId;
        private String equipmentName;
        private BigDecimal usageRevenue;
        private BigDecimal maintenanceCost;
        private BigDecimal netReturn;
    }
}
