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
    private List<DepartmentAllocationDto> departmentBreakdown;
    private List<EquipmentCostDto> equipmentCosts;
    private List<EquipmentCostDto> equipmentRoi;

    @Data
    @Builder
    public static class DepartmentAllocationDto {
        private Long departmentId;
        private String departmentName;
        private double hoursLogged;
        private BigDecimal totalSpend;
        private double percentageOfTotal;
        private double percentOfTotal;
    }

    @Data
    @Builder
    public static class EquipmentCostDto {
        private Long equipmentId;
        private String equipmentName;
        private String equipmentCode;
        private BigDecimal usageRevenue;
        private BigDecimal maintenanceCost;
        private BigDecimal netReturn;
        private BigDecimal netProfit;
    }
}
