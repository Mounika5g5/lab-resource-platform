package com.lab.platform.dashboard;

import com.lab.platform.billing.dto.DepartmentBudgetDto;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class InstitutionDashboardDto {
    private int totalEquipment;
    private BigDecimal totalAssetValue;
    private BigDecimal totalRevenueGenerated;
    private BigDecimal totalMaintenanceExpenditure;
    private BigDecimal netFinancialOutcome;
    private int activeSharingAgreements;
    private BigDecimal interInstitutionRevenue;
    private List<DepartmentBudgetDto> budgetHealth;
    private List<EquipmentRoiDto> topRoiEquipment;
    private List<ProcurementRecommendationDto> procurementRecommendations;
}
