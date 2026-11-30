package com.lab.platform.maintenance;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.maintenance.dto.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/work-orders")
public class WorkOrderController {

    private final WorkOrderService workOrderService;

    public WorkOrderController(WorkOrderService workOrderService) {
        this.workOrderService = workOrderService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<WorkOrderResponseDto> createWorkOrder(
            @Valid @RequestBody WorkOrderCreateDto dto,
            Authentication authentication) {
        WorkOrderResponseDto created = workOrderService.createWorkOrder(dto, getRequiredEmail(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<Page<WorkOrderResponseDto>> getWorkOrders(
            @RequestParam(required = false) WorkOrderStatus status,
            @RequestParam(required = false) WorkOrderType type,
            @RequestParam(required = false) MaintenancePriority priority,
            @RequestParam(required = false) Long equipmentId,
            @RequestParam(required = false) Long technicianId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.getWorkOrders(getRequiredEmail(authentication), status, type, priority, equipmentId, technicianId, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorkOrderResponseDto> getWorkOrderById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.getWorkOrderById(id, getRequiredEmail(authentication)));
    }

    @GetMapping("/{id}/start-preview")
    public ResponseEntity<StartPreviewDto> getStartPreview(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.getStartPreview(id, getRequiredEmail(authentication)));
    }

    @PutMapping("/{id}/start")
    public ResponseEntity<WorkOrderResponseDto> startWorkOrder(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.startWorkOrder(id, getRequiredEmail(authentication)));
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<WorkOrderResponseDto> assignTechnician(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderAssignDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.assignTechnician(id, dto.getTechnicianId(), getRequiredEmail(authentication)));
    }

    @PutMapping("/{id}/extend")
    public ResponseEntity<WorkOrderResponseDto> extendWorkOrder(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderExtendDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.extendWorkOrder(id, dto, getRequiredEmail(authentication)));
    }

    @PutMapping("/{id}/complete")
    public ResponseEntity<WorkOrderResponseDto> completeWorkOrder(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderCompleteDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.completeWorkOrder(id, dto, getRequiredEmail(authentication)));
    }

    @PutMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<WorkOrderResponseDto> cancelWorkOrder(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderCancelDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(workOrderService.cancelWorkOrder(id, dto, getRequiredEmail(authentication)));
    }

    @PostMapping("/{id}/logs")
    public ResponseEntity<WorkOrderServiceLogDto> addServiceLog(
            @PathVariable Long id,
            @Valid @RequestBody WorkOrderLogCreateDto dto,
            Authentication authentication) {
        WorkOrderServiceLogDto created = workOrderService.addServiceLog(id, dto, getRequiredEmail(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
