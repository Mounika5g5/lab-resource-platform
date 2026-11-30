package com.lab.platform.maintenance;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.common.BadRequestException;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.equipment.EquipmentRepository;
import com.lab.platform.maintenance.dto.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class MaintenanceService {

    private static final Logger log = LoggerFactory.getLogger(MaintenanceService.class);

    private final MaintenanceRequestRepository maintenanceRequestRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final WorkOrderService workOrderService;

    public MaintenanceService(MaintenanceRequestRepository maintenanceRequestRepository,
                              EquipmentRepository equipmentRepository,
                              UserRepository userRepository,
                              @Lazy WorkOrderService workOrderService) {
        this.maintenanceRequestRepository = maintenanceRequestRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.workOrderService = workOrderService;
    }

    @Transactional
    public MaintenanceRequestResponseDto submitRequest(MaintenanceRequestCreateDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        Equipment equipment = equipmentRepository.findById(dto.getEquipmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found with ID: " + dto.getEquipmentId()));

        String title = (dto.getTitle() != null && !dto.getTitle().trim().isEmpty())
                ? dto.getTitle().trim()
                : "Problem Report: " + equipment.getName();

        MaintenanceRequest request = MaintenanceRequest.builder()
                .equipment(equipment)
                .user(user)
                .title(title)
                .description(dto.getDescription())
                .priority(dto.getPriority() != null ? dto.getPriority() : MaintenancePriority.MEDIUM)
                .status(MaintenanceRequestStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        MaintenanceRequest saved = maintenanceRequestRepository.save(request);
        log.info("Maintenance request #{} submitted by {} for equipment {}", saved.getId(), user.getEmail(), equipment.getName());
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public Page<MaintenanceRequestResponseDto> getMyRequests(String userEmail,
                                                             MaintenanceRequestStatus status,
                                                             MaintenancePriority priority,
                                                             Long equipmentId,
                                                             Pageable pageable) {
        User user = getUserByEmail(userEmail);
        Page<MaintenanceRequest> page = maintenanceRequestRepository.findMyRequests(user.getId(), status, priority, equipmentId, pageable);
        return page.map(this::toDto);
    }

    @Transactional(readOnly = true)
    public Page<MaintenanceRequestResponseDto> getQueue(String userEmail,
                                                        MaintenanceRequestStatus status,
                                                        MaintenancePriority priority,
                                                        Long equipmentId,
                                                        Pageable pageable) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null; // or show all if system admin
        }

        Page<MaintenanceRequest> page = maintenanceRequestRepository.findQueue(institutionId, status, priority, equipmentId, pageable);
        return page.map(this::toDto);
    }

    @Transactional(readOnly = true)
    public MaintenanceRequestResponseDto getRequestById(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        MaintenanceRequest request = maintenanceRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request not found with ID: " + id));

        // Ensure user belongs to same institution or is the creator or manager
        if (user.getRole() != Role.SYSTEM_ADMIN
                && !request.getUser().getId().equals(user.getId())
                && (user.getInstitution() == null || !user.getInstitution().getId().equals(request.getEquipment().getInstitution().getId()))) {
            throw new UnauthorizedException("You are not authorized to view this maintenance request.");
        }

        return toDto(request);
    }

    @Transactional
    public MaintenanceRequestResponseDto approveRequest(Long id, MaintenanceRequestApproveDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        MaintenanceRequest request = maintenanceRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request not found with ID: " + id));

        if (request.getStatus() != MaintenanceRequestStatus.PENDING) {
            throw new BadRequestException("Only PENDING maintenance requests can be approved. Current status: " + request.getStatus());
        }

        request.setStatus(MaintenanceRequestStatus.APPROVED);
        request.setReviewer(user);
        request.setReviewedAt(LocalDateTime.now());
        if (dto != null && dto.getNotes() != null) {
            request.setReviewerNotes(dto.getNotes());
        }

        // Create linked corrective work order
        WorkOrder workOrder = workOrderService.createWorkOrderFromRequest(request, dto, user);
        request.setLinkedWorkOrder(workOrder);

        MaintenanceRequest saved = maintenanceRequestRepository.save(request);
        log.info("Maintenance request #{} approved by {}, linked WorkOrder #{}", saved.getId(), user.getEmail(), workOrder.getWorkOrderNumber());
        return toDto(saved);
    }

    @Transactional
    public MaintenanceRequestResponseDto rejectRequest(Long id, MaintenanceRequestRejectDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        MaintenanceRequest request = maintenanceRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Maintenance request not found with ID: " + id));

        if (request.getStatus() != MaintenanceRequestStatus.PENDING) {
            throw new BadRequestException("Only PENDING maintenance requests can be rejected. Current status: " + request.getStatus());
        }

        request.setStatus(MaintenanceRequestStatus.REJECTED);
        request.setReviewer(user);
        request.setReviewedAt(LocalDateTime.now());
        request.setRejectionReason(dto.getRemarks());

        MaintenanceRequest saved = maintenanceRequestRepository.save(request);
        log.info("Maintenance request #{} rejected by {}. Reason: {}", saved.getId(), user.getEmail(), dto.getRemarks());
        return toDto(saved);
    }

    public MaintenanceRequestResponseDto toDto(MaintenanceRequest r) {
        Equipment eq = r.getEquipment();
        User u = r.getUser();
        User rev = r.getReviewer();
        WorkOrder wo = r.getLinkedWorkOrder();

        return MaintenanceRequestResponseDto.builder()
                .id(r.getId())
                .equipmentId(eq != null ? eq.getId() : null)
                .equipmentName(eq != null ? eq.getName() : null)
                .equipmentModel(eq != null ? eq.getModelNumber() : null)
                .location(eq != null ? eq.getLocationRoom() : null)
                .institutionId(eq != null && eq.getInstitution() != null ? eq.getInstitution().getId() : null)
                .institutionName(eq != null && eq.getInstitution() != null ? eq.getInstitution().getName() : null)
                .userId(u != null ? u.getId() : null)
                .userName(u != null ? u.getFullName() : null)
                .userEmail(u != null ? u.getEmail() : null)
                .title(r.getTitle())
                .description(r.getDescription())
                .priority(r.getPriority())
                .status(r.getStatus())
                .reviewerId(rev != null ? rev.getId() : null)
                .reviewerName(rev != null ? rev.getFullName() : null)
                .reviewedAt(r.getReviewedAt())
                .reviewerNotes(r.getReviewerNotes() != null ? r.getReviewerNotes() : r.getRejectionReason())
                .linkedWorkOrderId(wo != null ? wo.getId() : null)
                .linkedWorkOrderNumber(wo != null ? wo.getWorkOrderNumber() : null)
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .build();
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private void verifyManagerOrAdmin(User user) {
        if (user.getRole() != Role.LAB_MANAGER
                && user.getRole() != Role.INSTITUTION_ADMIN
                && user.getRole() != Role.SYSTEM_ADMIN) {
            throw new UnauthorizedException("Only Lab Managers or Institution Administrators can perform this action.");
        }
    }
}
