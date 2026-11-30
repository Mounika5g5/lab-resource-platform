package com.lab.platform.report;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.common.UnauthorizedException;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'DEPARTMENT_HEAD', 'SYSTEM_ADMIN')")
public class ReportController {

    private final ReportService reportService;
    private final PdfExportService pdfExportService;
    private final ExcelExportService excelExportService;

    public ReportController(ReportService reportService,
                            PdfExportService pdfExportService,
                            ExcelExportService excelExportService) {
        this.reportService = reportService;
        this.pdfExportService = pdfExportService;
        this.excelExportService = excelExportService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @GetMapping("/registry")
    public ResponseEntity<List<Map<String, String>>> getRegistry() {
        return ResponseEntity.ok(reportService.getRegistry());
    }

    @GetMapping("/data")
    public ResponseEntity<ReportDataDto> getReportData(
            @RequestParam String reportType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            Authentication authentication) {
        return ResponseEntity.ok(reportService.generateReportData(reportType, from, to, getRequiredEmail(authentication)));
    }

    @GetMapping("/export/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @RequestParam String reportType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            Authentication authentication) {
        ReportDataDto data = reportService.generateReportData(reportType, from, to, getRequiredEmail(authentication));
        byte[] pdfBytes = pdfExportService.generatePdfReport(reportType, data.getHeaders(), data.getRows(), data.getTitle(), from, to);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + reportType.toLowerCase() + "_report.pdf\"")
                .body(pdfBytes);
    }

    @GetMapping("/export/excel")
    public ResponseEntity<byte[]> exportExcel(
            @RequestParam String reportType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            Authentication authentication) {
        ReportDataDto data = reportService.generateReportData(reportType, from, to, getRequiredEmail(authentication));
        byte[] excelBytes = excelExportService.generateExcelReport(reportType, data.getHeaders(), data.getRows(), data.getTitle());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + reportType.toLowerCase() + "_report.xlsx\"")
                .body(excelBytes);
    }
}
