package com.lab.platform.sharing;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class SharingAgreementCreateDto {

    @NotNull(message = "Provider institution is required")
    private Long providerInstitutionId;

    @NotNull(message = "Consumer institution is required")
    private Long consumerInstitutionId;

    private LocalDate validFrom;

    private LocalDate validTo;

    @NotNull(message = "Fee per hour is required")
    @DecimalMin(value = "0.0", message = "Fee per hour cannot be negative")
    private BigDecimal feePerHour = BigDecimal.ZERO;

    private String billingTerms;
}
