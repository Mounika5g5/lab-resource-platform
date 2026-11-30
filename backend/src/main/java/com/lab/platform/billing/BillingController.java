package com.lab.platform.billing;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.billing.dto.*;
import com.lab.platform.common.UnauthorizedException;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/billing")
public class BillingController {

    private final BillingService billingService;
    private final com.lab.platform.report.PdfExportService pdfExportService;

    public BillingController(BillingService billingService, com.lab.platform.report.PdfExportService pdfExportService) {
        this.billingService = billingService;
        this.pdfExportService = pdfExportService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @GetMapping("/my-costs")
    public ResponseEntity<Page<UsageChargeDto>> getMyCosts(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.getMyCharges(getRequiredEmail(authentication), pageable));
    }

    @GetMapping("/charges")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'DEPARTMENT_HEAD', 'SYSTEM_ADMIN')")
    public ResponseEntity<Page<UsageChargeDto>> getCharges(
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) Boolean billed,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.getCharges(getRequiredEmail(authentication), departmentId, userId, billed, from, to, pageable));
    }

    @GetMapping("/cost-overview")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'DEPARTMENT_HEAD', 'SYSTEM_ADMIN')")
    public ResponseEntity<CostOverviewDto> getCostOverview(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.getCostOverview(getRequiredEmail(authentication), from, to));
    }

    @GetMapping("/budgets")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'DEPARTMENT_HEAD', 'SYSTEM_ADMIN')")
    public ResponseEntity<List<DepartmentBudgetDto>> getBudgets(
            @RequestParam(required = false) Integer fiscalYear,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.getBudgets(getRequiredEmail(authentication), fiscalYear));
    }

    @PostMapping("/budgets")
    @PreAuthorize("hasAnyRole('INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<DepartmentBudgetDto> saveBudget(
            @Valid @RequestBody BudgetCreateDto dto,
            Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billingService.saveBudget(dto, getRequiredEmail(authentication)));
    }

    @PostMapping("/invoices/generate-draft")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<InvoiceDto> generateDraftInvoice(
            @Valid @RequestBody GenerateInvoiceDto dto,
            Authentication authentication) {
        InvoiceDto draft = billingService.generateDraftInvoice(dto, getRequiredEmail(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(draft);
    }

    @GetMapping("/invoices")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'DEPARTMENT_HEAD', 'SYSTEM_ADMIN')")
    public ResponseEntity<Page<InvoiceDto>> getInvoices(
            @RequestParam(required = false) InvoiceStatus status,
            @RequestParam(required = false) Long departmentId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.getInvoices(getRequiredEmail(authentication), status, departmentId, pageable));
    }

    @GetMapping("/invoices/{id}")
    public ResponseEntity<InvoiceDto> getInvoiceById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.getInvoiceById(id, getRequiredEmail(authentication)));
    }

    @PutMapping("/invoices/{id}/issue")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<InvoiceDto> issueInvoice(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.issueInvoice(id, getRequiredEmail(authentication)));
    }

    @PutMapping("/invoices/{id}/pay")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<InvoiceDto> payInvoice(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.payInvoice(id, getRequiredEmail(authentication)));
    }

    @PutMapping("/invoices/{id}/cancel")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<InvoiceDto> cancelInvoice(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(billingService.cancelInvoice(id, getRequiredEmail(authentication)));
    }

    @GetMapping("/invoices/{id}/pdf")
    public ResponseEntity<byte[]> getInvoicePdf(
            @PathVariable Long id,
            Authentication authentication) {
        InvoiceDto invoice = billingService.getInvoiceById(id, getRequiredEmail(authentication));
        byte[] pdfBytes = pdfExportService.generateInvoicePdf(invoice);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + invoice.getInvoiceNumber() + ".pdf\"")
                .body(pdfBytes);
    }
}
