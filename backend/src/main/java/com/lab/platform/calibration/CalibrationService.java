package com.lab.platform.calibration;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.calibration.dto.CalibrationCreateDto;
import com.lab.platform.calibration.dto.CalibrationOverviewDto;
import com.lab.platform.calibration.dto.CalibrationRecordDto;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.equipment.EquipmentRepository;
import com.lab.platform.maintenance.MaintenancePriority;
import com.lab.platform.maintenance.WorkOrder;
import com.lab.platform.maintenance.WorkOrderRepository;
import com.lab.platform.maintenance.WorkOrderStatus;
import com.lab.platform.maintenance.WorkOrderType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class CalibrationService {

    private static final Logger log = LoggerFactory.getLogger(CalibrationService.class);

    private final CalibrationRecordRepository recordRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;

    public CalibrationService(CalibrationRecordRepository recordRepository,
                              EquipmentRepository equipmentRepository,
                              UserRepository userRepository,
                              WorkOrderRepository workOrderRepository) {
        this.recordRepository = recordRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.workOrderRepository = workOrderRepository;
    }

    @Transactional(readOnly = true)
    public CalibrationOverviewDto getOverview(String userEmail) {
        User user = getUserByEmail(userEmail);
        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;

        List<Equipment> equipmentList = (institutionId != null && user.getRole() != Role.SYSTEM_ADMIN)
                ? equipmentRepository.findByInstitutionId(institutionId)
                : equipmentRepository.findAll();

        LocalDate today = LocalDate.now();
        LocalDate dueSoonThreshold = today.plusDays(30);

        int total = 0;
        int valid = 0;
        int dueSoon = 0;
        int expired = 0;
        List<CalibrationRecordDto> upcoming = new ArrayList<>();

        for (Equipment eq : equipmentList) {
            LocalDate due = eq.getNextCalibrationDue();
            if (due == null && eq.getLastCalibratedAt() == null) {
                continue;
            }
            total++;
            CalibrationState state;
            if (due == null) {
                state = CalibrationState.NONE;
            } else if (due.isBefore(today)) {
                state = CalibrationState.EXPIRED;
                expired++;
            } else if (!due.isAfter(dueSoonThreshold)) {
                state = CalibrationState.DUE_SOON;
                dueSoon++;
            } else {
                state = CalibrationState.VALID;
                valid++;
            }

            if (state == CalibrationState.EXPIRED || state == CalibrationState.DUE_SOON) {
                upcoming.add(CalibrationRecordDto.builder()
                        .equipmentId(eq.getId())
                        .equipmentName(eq.getName())
                        .equipmentModel(eq.getModelNumber())
                        .assetTag(eq.getAssetTag())
                        .location(eq.getLocationRoom())
                        .calibrationDate(eq.getLastCalibratedAt())
                        .nextDueDate(due)
                        .status(state)
                        .build());
            }
        }

        upcoming.sort(Comparator.comparing(CalibrationRecordDto::getNextDueDate, Comparator.nullsLast(Comparator.naturalOrder())));

        return CalibrationOverviewDto.builder()
                .totalTracked(total)
                .validCount(valid)
                .dueSoonCount(dueSoon)
                .expiredCount(expired)
                .upcomingExpirations(upcoming)
                .build();
    }

    @Transactional(readOnly = true)
    public Page<CalibrationRecordDto> getRecords(String userEmail, Long equipmentId, Pageable pageable) {
        User user = getUserByEmail(userEmail);
        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }

        Page<CalibrationRecord> page = recordRepository.findByInstitution(institutionId, equipmentId, pageable);
        return page.map(this::toDto);
    }

    @Transactional
    public CalibrationRecordDto recordCalibration(CalibrationCreateDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrTech(user);

        Equipment equipment = equipmentRepository.findById(dto.getEquipmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found with ID: " + dto.getEquipmentId()));

        equipment.setLastCalibratedAt(dto.getCalibrationDate());
        equipment.setNextCalibrationDue(dto.getNextDueDate());
        equipmentRepository.save(equipment);

        CalibrationRecord record = CalibrationRecord.builder()
                .equipment(equipment)
                .calibrationDate(dto.getCalibrationDate())
                .nextDueDate(dto.getNextDueDate())
                .performedBy(dto.getPerformedBy() != null ? dto.getPerformedBy() : user.getFullName())
                .certificateUrl(dto.getCertificateUrl())
                .notes(dto.getNotes())
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        CalibrationRecord saved = recordRepository.save(record);
        log.info("Recorded calibration for equipment {} by {}", equipment.getName(), user.getEmail());
        return toDto(saved);
    }

    /**
     * Daily 1:15 AM cron task:
     * Scans equipment where calibration nextDueDate is within 14 days or expired.
     * Generates a CALIBRATION work order if one doesn't exist already.
     */
    @Scheduled(cron = "0 15 1 * * ?")
    @Transactional
    public void generateCalibrationWorkOrders() {
        log.info("Running daily calibration check for due equipment...");
        LocalDate threshold = LocalDate.now().plusDays(14);
        List<Equipment> equipmentList = equipmentRepository.findAll();

        int count = 0;
        for (Equipment eq : equipmentList) {
            if (eq.getNextCalibrationDue() != null && !eq.getNextCalibrationDue().isAfter(threshold)) {
                List<WorkOrderStatus> activeStatuses = Arrays.asList(WorkOrderStatus.OPEN, WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS);
                List<WorkOrder> existing = workOrderRepository.findByEquipmentIdAndStatusIn(eq.getId(), activeStatuses);
                boolean hasCalibrationWo = existing.stream().anyMatch(w -> w.getType() == WorkOrderType.CALIBRATION);

                if (!hasCalibrationWo) {
                    WorkOrder wo = WorkOrder.builder()
                            .workOrderNumber(generateCalibrationWoNumber())
                            .equipment(eq)
                            .type(WorkOrderType.CALIBRATION)
                            .priority(eq.getNextCalibrationDue().isBefore(LocalDate.now()) ? MaintenancePriority.HIGH : MaintenancePriority.MEDIUM)
                            .status(WorkOrderStatus.OPEN)
                            .scheduledDate(eq.getNextCalibrationDue().atTime(9, 0))
                            .resolutionNotes("Calibration due on " + eq.getNextCalibrationDue())
                            .createdAt(LocalDateTime.now())
                            .updatedAt(LocalDateTime.now())
                            .build();

                    workOrderRepository.save(wo);
                    count++;
                }
            }
        }
        log.info("Calibration check completed. Generated {} calibration work orders.", count);
    }

    public CalibrationRecordDto toDto(CalibrationRecord r) {
        Equipment eq = r.getEquipment();
        CalibrationState state = calculateState(r.getNextDueDate());

        return CalibrationRecordDto.builder()
                .id(r.getId())
                .equipmentId(eq != null ? eq.getId() : null)
                .equipmentName(eq != null ? eq.getName() : null)
                .equipmentModel(eq != null ? eq.getModelNumber() : null)
                .assetTag(eq != null ? eq.getAssetTag() : null)
                .location(eq != null ? eq.getLocationRoom() : null)
                .calibrationDate(r.getCalibrationDate())
                .nextDueDate(r.getNextDueDate())
                .performedBy(r.getPerformedBy())
                .certificateUrl(r.getCertificateUrl())
                .notes(r.getNotes())
                .workOrderId(r.getWorkOrder() != null ? r.getWorkOrder().getId() : null)
                .workOrderNumber(r.getWorkOrder() != null ? r.getWorkOrder().getWorkOrderNumber() : null)
                .status(state)
                .createdAt(r.getCreatedAt())
                .build();
    }

    private CalibrationState calculateState(LocalDate dueDate) {
        if (dueDate == null) return CalibrationState.NONE;
        LocalDate today = LocalDate.now();
        if (dueDate.isBefore(today)) return CalibrationState.EXPIRED;
        if (!dueDate.isAfter(today.plusDays(30))) return CalibrationState.DUE_SOON;
        return CalibrationState.VALID;
    }

    private synchronized String generateCalibrationWoNumber() {
        int year = Year.now().getValue();
        String prefix = "WO-" + year + "-";
        long count = workOrderRepository.countByWorkOrderNumberStartingWith(prefix) + 1;
        String candidate;
        do {
            candidate = String.format("%s%06d", prefix, count++);
        } while (workOrderRepository.findByWorkOrderNumber(candidate).isPresent());
        return candidate;
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private void verifyManagerOrTech(User user) {
        if (user.getRole() != Role.LAB_MANAGER
                && user.getRole() != Role.INSTITUTION_ADMIN
                && user.getRole() != Role.LAB_TECHNICIAN
                && user.getRole() != Role.SYSTEM_ADMIN) {
            throw new UnauthorizedException("Only Lab Managers or Technicians can record calibration.");
        }
    }
}
