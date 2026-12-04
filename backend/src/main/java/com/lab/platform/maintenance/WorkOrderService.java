package com.lab.platform.maintenance;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.booking.Booking;
import com.lab.platform.booking.BookingRepository;
import com.lab.platform.booking.BookingStatus;
import com.lab.platform.calibration.CalibrationRecord;
import com.lab.platform.calibration.CalibrationRecordRepository;
import com.lab.platform.common.BadRequestException;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.equipment.EquipmentRepository;
import com.lab.platform.equipment.EquipmentStatus;
import com.lab.platform.maintenance.dto.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class WorkOrderService {

    private static final Logger log = LoggerFactory.getLogger(WorkOrderService.class);

    private final WorkOrderRepository workOrderRepository;
    private final WorkOrderServiceLogRepository logRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final PreventiveMaintenanceScheduleRepository scheduleRepository;
    private final CalibrationRecordRepository calibrationRecordRepository;
    private final com.lab.platform.usage.EquipmentStatusPublisher statusPublisher;

    public WorkOrderService(WorkOrderRepository workOrderRepository,
                            WorkOrderServiceLogRepository logRepository,
                            EquipmentRepository equipmentRepository,
                            UserRepository userRepository,
                            BookingRepository bookingRepository,
                            PreventiveMaintenanceScheduleRepository scheduleRepository,
                            CalibrationRecordRepository calibrationRecordRepository,
                            com.lab.platform.usage.EquipmentStatusPublisher statusPublisher) {
        this.workOrderRepository = workOrderRepository;
        this.logRepository = logRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.scheduleRepository = scheduleRepository;
        this.calibrationRecordRepository = calibrationRecordRepository;
        this.statusPublisher = statusPublisher;
    }

    @Transactional
    public WorkOrderResponseDto createWorkOrder(WorkOrderCreateDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Equipment equipment = equipmentRepository.findById(dto.getEquipmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found with ID: " + dto.getEquipmentId()));

        User technician = null;
        WorkOrderStatus initialStatus = WorkOrderStatus.OPEN;
        if (dto.getAssignedTechnicianId() != null) {
            technician = userRepository.findById(dto.getAssignedTechnicianId())
                    .orElseThrow(() -> new ResourceNotFoundException("Technician not found with ID: " + dto.getAssignedTechnicianId()));
            initialStatus = WorkOrderStatus.ASSIGNED;
        }

        WorkOrder workOrder = WorkOrder.builder()
                .workOrderNumber(generateWorkOrderNumber())
                .equipment(equipment)
                .type(dto.getType())
                .priority(dto.getPriority() != null ? dto.getPriority() : MaintenancePriority.MEDIUM)
                .status(initialStatus)
                .assignedTechnician(technician)
                .scheduledDate(dto.getScheduledDate())
                .expectedEndDate(dto.getExpectedEndDate())
                .resolutionNotes(dto.getDescription())
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        WorkOrder saved = workOrderRepository.save(workOrder);

        addLogEntry(saved, user, "Work order created by " + user.getFullName(), null, initialStatus);

        log.info("Work order {} created for equipment {}", saved.getWorkOrderNumber(), equipment.getName());
        return toDto(saved);
    }

    @Transactional
    public WorkOrder createWorkOrderFromRequest(MaintenanceRequest request, MaintenanceRequestApproveDto dto, User approver) {
        User technician = null;
        WorkOrderStatus initialStatus = WorkOrderStatus.OPEN;
        if (dto != null && dto.getAssignedTechnicianId() != null) {
            technician = userRepository.findById(dto.getAssignedTechnicianId()).orElse(null);
            if (technician != null) {
                initialStatus = WorkOrderStatus.ASSIGNED;
            }
        }

        MaintenancePriority priority = (dto != null && dto.getPriority() != null)
                ? dto.getPriority()
                : request.getPriority();

        WorkOrder workOrder = WorkOrder.builder()
                .workOrderNumber(generateWorkOrderNumber())
                .equipment(request.getEquipment())
                .type(WorkOrderType.CORRECTIVE)
                .priority(priority != null ? priority : MaintenancePriority.MEDIUM)
                .status(initialStatus)
                .assignedTechnician(technician)
                .maintenanceRequest(request)
                .scheduledDate(dto != null ? dto.getScheduledDate() : LocalDateTime.now())
                .expectedEndDate(dto != null ? dto.getExpectedEndDate() : null)
                .resolutionNotes(request.getDescription())
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        WorkOrder saved = workOrderRepository.save(workOrder);
        addLogEntry(saved, approver, "Corrective work order created from approved request #" + request.getId(), null, initialStatus);
        return saved;
    }

    @Transactional
    public WorkOrder createWorkOrderFromSchedule(PreventiveMaintenanceSchedule schedule) {
        WorkOrder workOrder = WorkOrder.builder()
                .workOrderNumber(generateWorkOrderNumber())
                .equipment(schedule.getEquipment())
                .type(WorkOrderType.PREVENTIVE)
                .priority(MaintenancePriority.MEDIUM)
                .status(WorkOrderStatus.OPEN)
                .preventiveSchedule(schedule)
                .scheduledDate(schedule.getNextDueDate() != null ? schedule.getNextDueDate().atTime(9, 0) : LocalDateTime.now())
                .resolutionNotes("Scheduled preventive maintenance (Repeat period: " + schedule.getRepeatPeriodDays() + " days)")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        WorkOrder saved = workOrderRepository.save(workOrder);
        addLogEntry(saved, null, "Auto-generated from PM schedule #" + schedule.getId(), null, WorkOrderStatus.OPEN);
        return saved;
    }

    @Transactional(readOnly = true)
    public Page<WorkOrderResponseDto> getWorkOrders(String userEmail,
                                                    WorkOrderStatus status,
                                                    WorkOrderType type,
                                                    MaintenancePriority priority,
                                                    Long equipmentId,
                                                    Long technicianId,
                                                    Pageable pageable) {
        User user = getUserByEmail(userEmail);
        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }

        // Lab Technician can see assigned work orders or institution work orders
        if (user.getRole() == Role.LAB_TECHNICIAN && technicianId == null) {
            technicianId = user.getId();
        }

        Page<WorkOrder> page = (institutionId != null)
                ? workOrderRepository.findFiltered(institutionId, status, type, priority, equipmentId, technicianId, pageable)
                : workOrderRepository.findAllFiltered(status, type, priority, equipmentId, technicianId, pageable);

        return page.map(this::toDto);
    }

    @Transactional(readOnly = true)
    public WorkOrderResponseDto getWorkOrderById(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        WorkOrder workOrder = workOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + id));

        verifyAccess(user, workOrder);
        return toDto(workOrder);
    }

    @Transactional(readOnly = true)
    public StartPreviewDto getStartPreview(Long workOrderId, String userEmail) {
        User user = getUserByEmail(userEmail);
        WorkOrder wo = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        LocalDateTime start = LocalDateTime.now();
        LocalDateTime end = wo.getExpectedEndDate() != null ? wo.getExpectedEndDate() : start.plusHours(24);

        List<Booking> overlapping = bookingRepository.findOverlappingBookingsForEquipment(
                wo.getEquipment().getId(),
                Arrays.asList(BookingStatus.CONFIRMED, BookingStatus.PENDING_APPROVAL),
                start,
                end
        );

        List<StartPreviewDto.AffectedBookingDto> affected = overlapping.stream()
                .map(b -> StartPreviewDto.AffectedBookingDto.builder()
                        .bookingId(b.getId())
                        .bookingReference("BK-" + b.getId())
                        .userId(b.getUser() != null ? b.getUser().getId() : null)
                        .userName(b.getUser() != null ? b.getUser().getFullName() : null)
                        .userEmail(b.getUser() != null ? b.getUser().getEmail() : null)
                        .startTime(b.getStartTime())
                        .endTime(b.getEndTime())
                        .status(b.getStatus().name())
                        .build())
                .collect(Collectors.toList());

        return StartPreviewDto.builder()
                .workOrderId(wo.getId())
                .workOrderNumber(wo.getWorkOrderNumber())
                .equipmentId(wo.getEquipment().getId())
                .equipmentName(wo.getEquipment().getName())
                .expectedEndDate(wo.getExpectedEndDate())
                .overlappingBookingsCount(affected.size())
                .affectedBookings(affected)
                .build();
    }

    @Transactional
    public WorkOrderResponseDto startWorkOrder(Long workOrderId, String userEmail) {
        User user = getUserByEmail(userEmail);
        WorkOrder wo = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        verifyManagerOrTech(user, wo);

        if (wo.getStatus() == WorkOrderStatus.IN_PROGRESS) {
            throw new BadRequestException("Work order is already in progress.");
        }
        if (wo.getStatus() == WorkOrderStatus.COMPLETED || wo.getStatus() == WorkOrderStatus.CANCELLED) {
            throw new BadRequestException("Cannot start a closed work order.");
        }

        WorkOrderStatus prevStatus = wo.getStatus();
        wo.setStatus(WorkOrderStatus.IN_PROGRESS);
        wo.setActualStartDate(LocalDateTime.now());
        if (wo.getAssignedTechnician() == null && user.getRole() == Role.LAB_TECHNICIAN) {
            wo.setAssignedTechnician(user);
        }

        // Equipment state -> UNDER_MAINTENANCE
        Equipment equipment = wo.getEquipment();
        equipment.setStatus(EquipmentStatus.UNDER_MAINTENANCE);
        equipmentRepository.save(equipment);

        // Auto-cancel overlapping bookings
        LocalDateTime endWindow = wo.getExpectedEndDate() != null ? wo.getExpectedEndDate() : LocalDateTime.now().plusHours(24);
        List<Booking> overlapping = bookingRepository.findOverlappingBookingsForEquipment(
                equipment.getId(),
                Arrays.asList(BookingStatus.CONFIRMED, BookingStatus.PENDING_APPROVAL),
                wo.getActualStartDate(),
                endWindow
        );

        for (Booking b : overlapping) {
            b.setStatus(BookingStatus.CANCELLED);
            b.setCancellationReason("Equipment placed under maintenance (Work Order " + wo.getWorkOrderNumber() + ")");
            bookingRepository.save(b);
            log.info("Auto-cancelled booking #{} due to start of work order {}", b.getId(), wo.getWorkOrderNumber());
        }

        addLogEntry(wo, user, "Work order started. Equipment status changed to UNDER_MAINTENANCE. " +
                overlapping.size() + " overlapping booking(s) cancelled.", prevStatus, WorkOrderStatus.IN_PROGRESS);

        WorkOrder saved = workOrderRepository.save(wo);

        statusPublisher.publishAfterCommit(new com.lab.platform.usage.EquipmentStatusUpdateMessage(
                equipment.getId(),
                equipment.getName(),
                equipment.getAssetTag(),
                EquipmentStatus.UNDER_MAINTENANCE.name(),
                false,
                null,
                null,
                "MAINTENANCE_START"
        ));

        return toDto(saved);
    }

    @Transactional
    public WorkOrderResponseDto assignTechnician(Long workOrderId, Long technicianId, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        WorkOrder wo = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        User tech = userRepository.findById(technicianId)
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found with ID: " + technicianId));

        WorkOrderStatus prevStatus = wo.getStatus();
        wo.setAssignedTechnician(tech);
        if (wo.getStatus() == WorkOrderStatus.OPEN) {
            wo.setStatus(WorkOrderStatus.ASSIGNED);
        }

        addLogEntry(wo, user, "Assigned to technician " + tech.getFullName() + " (" + tech.getEmail() + ")", prevStatus, wo.getStatus());
        WorkOrder saved = workOrderRepository.save(wo);
        return toDto(saved);
    }

    @Transactional
    public WorkOrderResponseDto extendWorkOrder(Long workOrderId, WorkOrderExtendDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        WorkOrder wo = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        verifyManagerOrTech(user, wo);

        if (dto.getNewExpectedEndDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("New expected end date cannot be in the past.");
        }

        LocalDateTime previousEnd = wo.getExpectedEndDate();
        wo.setExpectedEndDate(dto.getNewExpectedEndDate());

        // Also check if any additional bookings need to be cancelled if the work order is currently in progress
        if (wo.getStatus() == WorkOrderStatus.IN_PROGRESS) {
            LocalDateTime searchStart = previousEnd != null ? previousEnd : LocalDateTime.now();
            List<Booking> newlyOverlapping = bookingRepository.findOverlappingBookingsForEquipment(
                    wo.getEquipment().getId(),
                    Arrays.asList(BookingStatus.CONFIRMED, BookingStatus.PENDING_APPROVAL),
                    searchStart,
                    dto.getNewExpectedEndDate()
            );
            for (Booking b : newlyOverlapping) {
                b.setStatus(BookingStatus.CANCELLED);
                b.setCancellationReason("Work order " + wo.getWorkOrderNumber() + " extended. Reason: " + dto.getReason());
                bookingRepository.save(b);
            }
        }

        addLogEntry(wo, user, "Expected end date extended to " + dto.getNewExpectedEndDate() +
                ". Reason: " + (dto.getReason() != null ? dto.getReason() : "N/A"), wo.getStatus(), wo.getStatus());

        WorkOrder saved = workOrderRepository.save(wo);
        return toDto(saved);
    }

    @Transactional
    public WorkOrderResponseDto completeWorkOrder(Long workOrderId, WorkOrderCompleteDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        WorkOrder wo = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        verifyManagerOrTech(user, wo);

        if (wo.getStatus() == WorkOrderStatus.COMPLETED || wo.getStatus() == WorkOrderStatus.CANCELLED) {
            throw new BadRequestException("Work order is already closed.");
        }

        WorkOrderStatus prevStatus = wo.getStatus();
        wo.setStatus(WorkOrderStatus.COMPLETED);
        wo.setActualEndDate(LocalDateTime.now());
        if (wo.getActualStartDate() == null) {
            wo.setActualStartDate(wo.getCreatedAt());
        }

        long downtime = Duration.between(wo.getActualStartDate(), wo.getActualEndDate()).toMinutes();
        wo.setDowntimeMinutes(downtime > 0 ? downtime : 0L);

        if (dto != null) {
            if (dto.getResolutionNotes() != null) {
                wo.setResolutionNotes(dto.getResolutionNotes());
            }
            if (dto.getCost() != null) {
                wo.setCost(dto.getCost());
            }
        }

        Equipment equipment = wo.getEquipment();

        // Check if any other work order on this equipment is still IN_PROGRESS
        List<WorkOrder> inProgressOthers = workOrderRepository.findByEquipmentIdAndStatus(equipment.getId(), WorkOrderStatus.IN_PROGRESS);
        boolean stillOtherInProgress = inProgressOthers.stream().anyMatch(o -> !o.getId().equals(wo.getId()));
        if (!stillOtherInProgress) {
            equipment.setStatus(EquipmentStatus.AVAILABLE);
            equipmentRepository.save(equipment);
        }

        // If linked to PM schedule, update last completed date & advance next due date
        if (wo.getPreventiveSchedule() != null) {
            PreventiveMaintenanceSchedule sched = wo.getPreventiveSchedule();
            sched.setLastCompletedDate(LocalDate.now());
            sched.setNextDueDate(LocalDate.now().plusDays(sched.getRepeatPeriodDays()));
            scheduleRepository.save(sched);
            log.info("Advanced PM Schedule #{} next due date to {}", sched.getId(), sched.getNextDueDate());
        }

        // If calibration type, record calibration event
        if (wo.getType() == WorkOrderType.CALIBRATION) {
            equipment.setLastCalibratedAt(LocalDate.now());
            equipment.setNextCalibrationDue(LocalDate.now().plusMonths(6));
            equipmentRepository.save(equipment);

            CalibrationRecord cal = CalibrationRecord.builder()
                    .equipment(equipment)
                    .calibrationDate(LocalDate.now())
                    .nextDueDate(LocalDate.now().plusMonths(6))
                    .performedBy(wo.getAssignedTechnician() != null ? wo.getAssignedTechnician().getFullName() : user.getFullName())
                    .certificateUrl(dto != null ? dto.getCertificateUrl() : null)
                    .notes(dto != null ? dto.getResolutionNotes() : "Calibration completed via work order " + wo.getWorkOrderNumber())
                    .workOrder(wo)
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();
            calibrationRecordRepository.save(cal);
            log.info("Calibration record created for equipment {} via work order {}", equipment.getName(), wo.getWorkOrderNumber());
        }

        addLogEntry(wo, user, "Work order completed. Downtime: " + wo.getDowntimeMinutes() + " mins. Resolution: " +
                (wo.getResolutionNotes() != null ? wo.getResolutionNotes() : "N/A"), prevStatus, WorkOrderStatus.COMPLETED);

        WorkOrder saved = workOrderRepository.save(wo);

        statusPublisher.publishAfterCommit(new com.lab.platform.usage.EquipmentStatusUpdateMessage(
                equipment.getId(),
                equipment.getName(),
                equipment.getAssetTag(),
                equipment.getStatus().name(),
                false,
                null,
                null,
                "MAINTENANCE_COMPLETE"
        ));

        return toDto(saved);
    }

    @Transactional
    public WorkOrderResponseDto cancelWorkOrder(Long workOrderId, WorkOrderCancelDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        WorkOrder wo = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        verifyManagerOrAdmin(user);

        if (wo.getStatus() == WorkOrderStatus.COMPLETED || wo.getStatus() == WorkOrderStatus.CANCELLED) {
            throw new BadRequestException("Work order is already closed.");
        }

        WorkOrderStatus prevStatus = wo.getStatus();
        wo.setStatus(WorkOrderStatus.CANCELLED);
        wo.setCancellationReason(dto.getCancellationReason());

        Equipment equipment = wo.getEquipment();
        List<WorkOrder> inProgressOthers = workOrderRepository.findByEquipmentIdAndStatus(equipment.getId(), WorkOrderStatus.IN_PROGRESS);
        boolean stillOtherInProgress = inProgressOthers.stream().anyMatch(o -> !o.getId().equals(wo.getId()));
        if (!stillOtherInProgress && equipment.getStatus() == EquipmentStatus.UNDER_MAINTENANCE) {
            equipment.setStatus(EquipmentStatus.AVAILABLE);
            equipmentRepository.save(equipment);
        }

        addLogEntry(wo, user, "Work order cancelled. Reason: " + dto.getCancellationReason(), prevStatus, WorkOrderStatus.CANCELLED);
        WorkOrder saved = workOrderRepository.save(wo);

        statusPublisher.publishAfterCommit(new com.lab.platform.usage.EquipmentStatusUpdateMessage(
                equipment.getId(),
                equipment.getName(),
                equipment.getAssetTag(),
                equipment.getStatus().name(),
                false,
                null,
                null,
                "MAINTENANCE_CANCELLED"
        ));

        return toDto(saved);
    }

    @Transactional
    public WorkOrderServiceLogDto addServiceLog(Long workOrderId, WorkOrderLogCreateDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        WorkOrder wo = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));

        verifyAccess(user, wo);

        WorkOrderServiceLog logEntry = addLogEntry(wo, user, dto.getNote(), wo.getStatus(), wo.getStatus());
        return toLogDto(logEntry);
    }

    @Transactional(readOnly = true)
    public DowntimeSummaryDto getDowntimeSummary(String userEmail, Long equipmentId, LocalDate from, LocalDate to) {
        User user = getUserByEmail(userEmail);
        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }

        LocalDateTime start = (from != null) ? from.atStartOfDay() : LocalDate.now().minusDays(30).atStartOfDay();
        LocalDateTime end = (to != null) ? to.atTime(23, 59, 59) : LocalDateTime.now();

        List<WorkOrder> completed = (equipmentId != null)
                ? workOrderRepository.findCompletedByEquipmentInPeriod(equipmentId, start, end)
                : (institutionId != null)
                ? workOrderRepository.findCompletedByInstitutionInPeriod(institutionId, start, end)
                : workOrderRepository.findAllCompletedInPeriod(start, end);

        long totalDowntimeMinutes = 0L;
        Map<Long, List<WorkOrder>> byEquipment = new HashMap<>();
        for (WorkOrder wo : completed) {
            if (wo.getEquipment() == null) continue;
            long mins = (wo.getDowntimeMinutes() != null) ? wo.getDowntimeMinutes() : 0L;
            totalDowntimeMinutes += mins;
            byEquipment.computeIfAbsent(wo.getEquipment().getId(), k -> new ArrayList<>()).add(wo);
        }

        long daysBetween = Math.max(1, Duration.between(start, end).toDays());
        // Assume 10 open lab hours per day = 600 minutes
        long openHoursMinutesPerEquipment = daysBetween * 600L;
        int equipmentCount = Math.max(1, byEquipment.size());
        long totalOpenHours = openHoursMinutesPerEquipment * equipmentCount;

        double lostPercentage = totalOpenHours > 0
                ? Math.min(100.0, ((double) totalDowntimeMinutes / (double) totalOpenHours) * 100.0)
                : 0.0;
        double roundedPct = Math.round(lostPercentage * 10.0) / 10.0;
        double totalDowntimeHrs = Math.round((totalDowntimeMinutes / 60.0) * 10.0) / 10.0;
        double totalOpenHrs = Math.round((totalOpenHours / 60.0) * 10.0) / 10.0;

        List<DowntimeSummaryDto.EquipmentDowntimeDto> breakdown = new ArrayList<>();
        for (Map.Entry<Long, List<WorkOrder>> entry : byEquipment.entrySet()) {
            List<WorkOrder> list = entry.getValue();
            Equipment eq = list.get(0).getEquipment();
            long eqDowntime = list.stream().mapToLong(w -> w.getDowntimeMinutes() != null ? w.getDowntimeMinutes() : 0L).sum();
            double eqHours = Math.round((eqDowntime / 60.0) * 10.0) / 10.0;
            String deptName = eq.getDepartment() != null ? eq.getDepartment().getName() : "General";

            breakdown.add(DowntimeSummaryDto.EquipmentDowntimeDto.builder()
                    .equipmentId(eq.getId())
                    .equipmentName(eq.getName())
                    .equipmentCode(eq.getAssetTag())
                    .equipmentModel(eq.getModelNumber())
                    .departmentName(deptName)
                    .downtimeMinutes(eqDowntime)
                    .totalDowntimeHours(eqHours)
                    .openHoursLost(eqHours)
                    .incidentCount(list.size())
                    .currentStatus(eq.getStatus() != null ? eq.getStatus().name() : "UNKNOWN")
                    .build());
        }

        return DowntimeSummaryDto.builder()
                .totalDowntimeMinutes(totalDowntimeMinutes)
                .totalDowntimeHours(totalDowntimeHrs)
                .totalOpenHoursMinutes(totalOpenHours)
                .openHoursDowntimeHours(totalDowntimeHrs)
                .openHoursLostPercentage(roundedPct)
                .percentOpenHoursLost(roundedPct)
                .totalIncidents(completed.size())
                .equipmentBreakdown(breakdown)
                .build();
    }

    private WorkOrderServiceLog addLogEntry(WorkOrder wo, User author, String note, WorkOrderStatus prev, WorkOrderStatus next) {
        WorkOrderServiceLog logEntry = WorkOrderServiceLog.builder()
                .workOrder(wo)
                .author(author)
                .note(note)
                .previousStatus(prev)
                .newStatus(next)
                .createdAt(LocalDateTime.now())
                .build();
        return logRepository.save(logEntry);
    }

    private synchronized String generateWorkOrderNumber() {
        int year = Year.now().getValue();
        String prefix = "WO-" + year + "-";
        long count = workOrderRepository.countByWorkOrderNumberStartingWith(prefix) + 1;
        String candidate;
        do {
            candidate = String.format("%s%06d", prefix, count++);
        } while (workOrderRepository.findByWorkOrderNumber(candidate).isPresent());
        return candidate;
    }

    public WorkOrderResponseDto toDto(WorkOrder wo) {
        Equipment eq = wo.getEquipment();
        User tech = wo.getAssignedTechnician();
        MaintenanceRequest req = wo.getMaintenanceRequest();
        PreventiveMaintenanceSchedule sched = wo.getPreventiveSchedule();

        List<WorkOrderServiceLogDto> logDtos = (wo.getServiceLogs() != null)
                ? wo.getServiceLogs().stream().map(this::toLogDto).collect(Collectors.toList())
                : (wo.getId() != null ? logRepository.findByWorkOrderIdOrderByCreatedAtAsc(wo.getId()).stream().map(this::toLogDto).collect(Collectors.toList()) : Collections.emptyList());

        return WorkOrderResponseDto.builder()
                .id(wo.getId())
                .workOrderNumber(wo.getWorkOrderNumber())
                .equipmentId(eq != null ? eq.getId() : null)
                .equipmentName(eq != null ? eq.getName() : null)
                .equipmentModel(eq != null ? eq.getModelNumber() : null)
                .location(eq != null ? eq.getLocationRoom() : null)
                .institutionId(eq != null && eq.getInstitution() != null ? eq.getInstitution().getId() : null)
                .institutionName(eq != null && eq.getInstitution() != null ? eq.getInstitution().getName() : null)
                .type(wo.getType())
                .priority(wo.getPriority())
                .status(wo.getStatus())
                .assignedTechnicianId(tech != null ? tech.getId() : null)
                .assignedTechnicianName(tech != null ? tech.getFullName() : null)
                .assignedTechnicianEmail(tech != null ? tech.getEmail() : null)
                .maintenanceRequestId(req != null ? req.getId() : null)
                .maintenanceRequestTitle(req != null ? req.getTitle() : null)
                .preventiveScheduleId(sched != null ? sched.getId() : null)
                .scheduledDate(wo.getScheduledDate())
                .expectedEndDate(wo.getExpectedEndDate())
                .actualStartDate(wo.getActualStartDate())
                .actualEndDate(wo.getActualEndDate())
                .downtimeMinutes(wo.getDowntimeMinutes())
                .cost(wo.getCost())
                .resolutionNotes(wo.getResolutionNotes())
                .cancellationReason(wo.getCancellationReason())
                .serviceLogs(logDtos)
                .createdAt(wo.getCreatedAt())
                .updatedAt(wo.getUpdatedAt())
                .build();
    }

    public WorkOrderServiceLogDto toLogDto(WorkOrderServiceLog l) {
        return WorkOrderServiceLogDto.builder()
                .id(l.getId())
                .workOrderId(l.getWorkOrder() != null ? l.getWorkOrder().getId() : null)
                .authorId(l.getAuthor() != null ? l.getAuthor().getId() : null)
                .authorName(l.getAuthor() != null ? l.getAuthor().getFullName() : "System")
                .note(l.getNote())
                .previousStatus(l.getPreviousStatus())
                .newStatus(l.getNewStatus())
                .createdAt(l.getCreatedAt())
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

    private void verifyManagerOrTech(User user, WorkOrder wo) {
        if (user.getRole() == Role.SYSTEM_ADMIN || user.getRole() == Role.INSTITUTION_ADMIN || user.getRole() == Role.LAB_MANAGER) {
            return;
        }
        if (user.getRole() == Role.LAB_TECHNICIAN) {
            if (wo.getAssignedTechnician() == null || wo.getAssignedTechnician().getId().equals(user.getId())) {
                return;
            }
        }
        throw new UnauthorizedException("You do not have permission to modify this work order.");
    }

    private void verifyAccess(User user, WorkOrder wo) {
        if (user.getRole() == Role.SYSTEM_ADMIN) return;
        if (wo.getAssignedTechnician() != null && wo.getAssignedTechnician().getId().equals(user.getId())) return;
        if (user.getInstitution() != null && wo.getEquipment().getInstitution() != null &&
                user.getInstitution().getId().equals(wo.getEquipment().getInstitution().getId())) {
            return;
        }
        throw new UnauthorizedException("You are not authorized to view this work order.");
    }
}
