package com.lab.platform.billing.dto;

import com.lab.platform.billing.BudgetStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class DepartmentBudgetDto {
    private Long id;
    private Long departmentId;
    private String departmentName;
    private Long institutionId;
    private Integer fiscalYear;
    private BigDecimal allocatedAmount;
    private BigDecimal spentAmount;
    private BigDecimal remainingAmount;
    private BudgetStatus status;
    private String notes;
    private LocalDateTime updatedAt;
}
