package com.lab.platform.maintenance;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.maintenance.dto.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/maintenance")
public class MaintenanceController {

    private final MaintenanceService maintenanceService;
    private final PreventiveScheduleService scheduleService;
    private final WorkOrderService workOrderService;

    public MaintenanceController(MaintenanceService maintenanceService,
                                 PreventiveScheduleService scheduleService,
                                 WorkOrderService workOrderService) {
        this.maintenanceService = maintenanceService;
        this.scheduleService = scheduleService;
        this.workOrderService = workOrderService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @PostMapping("/requests")
    public ResponseEntity<MaintenanceRequestResponseDto> submitRequest(
            @Valid @RequestBody MaintenanceRequestCreateDto dto,
            Authentication authentication) {
        MaintenanceRequestResponseDto created = maintenanceService.submitRequest(dto, getRequiredEmail(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/requests/my")
    public ResponseEntity<Page<MaintenanceRequestResponseDto>> getMyRequests(
            @RequestParam(required = false) MaintenanceRequestStatus status,
            @RequestParam(required = false) MaintenancePriority priority,
            @RequestParam(required = false) Long equipmentId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(maintenanceService.getMyRequests(getRequiredEmail(authentication), status, priority, equipmentId, pageable));
    }

    @GetMapping("/requests/queue")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<Page<MaintenanceRequestResponseDto>> getQueue(
            @RequestParam(required = false) MaintenanceRequestStatus status,
            @RequestParam(required = false) MaintenancePriority priority,
            @RequestParam(required = false) Long equipmentId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(maintenanceService.getQueue(getRequiredEmail(authentication), status, priority, equipmentId, pageable));
    }

    @GetMapping("/requests/{id}")
    public ResponseEntity<MaintenanceRequestResponseDto> getRequestById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(maintenanceService.getRequestById(id, getRequiredEmail(authentication)));
    }

    @PutMapping("/requests/{id}/approve")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<MaintenanceRequestResponseDto> approveRequest(
            @PathVariable Long id,
            @RequestBody(required = false) MaintenanceRequestApproveDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(maintenanceService.approveRequest(id, dto, getRequiredEmail(authentication)));
    }

    @PutMapping("/requests/{id}/reject")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<MaintenanceRequestResponseDto> rejectRequest(
            @PathVariable Long id,
            @Valid @RequestBody MaintenanceRequestRejectDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(maintenanceService.rejectRequest(id, dto, getRequiredEmail(authentication)));
    }

    // Preventive Maintenance Schedules
    @GetMapping("/schedules")
    public ResponseEntity<Page<PreventiveScheduleResponseDto>> getSchedules(
            @RequestParam(required = false) Long equipmentId,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "nextDueDate", direction = Sort.Direction.ASC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(scheduleService.getSchedules(getRequiredEmail(authentication), equipmentId, active, pageable));
    }

    @PostMapping("/schedules")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<PreventiveScheduleResponseDto> createSchedule(
            @Valid @RequestBody PreventiveScheduleCreateDto dto,
            Authentication authentication) {
        PreventiveScheduleResponseDto created = scheduleService.createSchedule(dto, getRequiredEmail(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/schedules/{id}")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<PreventiveScheduleResponseDto> updateSchedule(
            @PathVariable Long id,
            @Valid @RequestBody PreventiveScheduleCreateDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(scheduleService.updateSchedule(id, dto, getRequiredEmail(authentication)));
    }

    @DeleteMapping("/schedules/{id}")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<Void> deleteSchedule(
            @PathVariable Long id,
            Authentication authentication) {
        scheduleService.deleteSchedule(id, getRequiredEmail(authentication));
        return ResponseEntity.noContent().build();
    }

    // Downtime summary
    @GetMapping("/downtime-summary")
    public ResponseEntity<DowntimeSummaryDto> getDowntimeSummary(
            @RequestParam(required = false) Long equipmentId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.getDowntimeSummary(getRequiredEmail(authentication), equipmentId, from, to));
    }
}
