package com.lab.platform.billing.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class BudgetCreateDto {
    @NotNull(message = "Department ID is required")
    private Long departmentId;

    @NotNull(message = "Fiscal year is required")
    private Integer fiscalYear;

    @NotNull(message = "Allocated amount is required")
    @DecimalMin(value = "0.0", message = "Allocated amount must be non-negative")
    private BigDecimal allocatedAmount;

    private String notes;
}
