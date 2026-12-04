package com.lab.platform.maintenance;

import com.lab.platform.auth.Role;
import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.common.BadRequestException;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.equipment.Equipment;
import com.lab.platform.equipment.EquipmentRepository;
import com.lab.platform.maintenance.dto.PreventiveScheduleCreateDto;
import com.lab.platform.maintenance.dto.PreventiveScheduleResponseDto;
import com.lab.platform.maintenance.dto.WorkOrderCreateDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Service
public class PreventiveScheduleService {

    private static final Logger log = LoggerFactory.getLogger(PreventiveScheduleService.class);

    private final PreventiveMaintenanceScheduleRepository scheduleRepository;
    private final EquipmentRepository equipmentRepository;
    private final UserRepository userRepository;
    private final WorkOrderRepository workOrderRepository;
    private final WorkOrderService workOrderService;

    public PreventiveScheduleService(PreventiveMaintenanceScheduleRepository scheduleRepository,
                                     EquipmentRepository equipmentRepository,
                                     UserRepository userRepository,
                                     WorkOrderRepository workOrderRepository,
                                     @Lazy WorkOrderService workOrderService) {
        this.scheduleRepository = scheduleRepository;
        this.equipmentRepository = equipmentRepository;
        this.userRepository = userRepository;
        this.workOrderRepository = workOrderRepository;
        this.workOrderService = workOrderService;
    }

    @Transactional
    public PreventiveScheduleResponseDto createSchedule(PreventiveScheduleCreateDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        Equipment equipment = equipmentRepository.findById(dto.getEquipmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found with ID: " + dto.getEquipmentId()));

        PreventiveMaintenanceSchedule schedule = PreventiveMaintenanceSchedule.builder()
                .equipment(equipment)
                .title(dto.getTitle() != null && !dto.getTitle().isBlank() ? dto.getTitle().trim() : "PM: " + equipment.getName())
                .description(dto.getDescription())
                .repeatPeriodDays(dto.getRepeatPeriodDays())
                .nextDueDate(dto.getNextDueDate())
                .active(dto.getActive() != null ? dto.getActive() : true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        PreventiveMaintenanceSchedule saved = scheduleRepository.save(schedule);
        log.info("Created PM schedule #{} for equipment {}", saved.getId(), equipment.getName());
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public Page<PreventiveScheduleResponseDto> getSchedules(String userEmail, Long equipmentId, Boolean active, Pageable pageable) {
        User user = getUserByEmail(userEmail);
        Long institutionId = user.getInstitution() != null ? user.getInstitution().getId() : null;
        if (user.getRole() == Role.SYSTEM_ADMIN) {
            institutionId = null;
        }

        Page<PreventiveMaintenanceSchedule> page = scheduleRepository.findFiltered(institutionId, equipmentId, active, pageable);
        return page.map(this::toDto);
    }

    @Transactional
    public PreventiveScheduleResponseDto updateSchedule(Long id, PreventiveScheduleCreateDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        PreventiveMaintenanceSchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PM Schedule not found with ID: " + id));

        if (dto.getRepeatPeriodDays() != null) {
            schedule.setRepeatPeriodDays(dto.getRepeatPeriodDays());
        }
        if (dto.getNextDueDate() != null) {
            schedule.setNextDueDate(dto.getNextDueDate());
        }
        if (dto.getActive() != null) {
            schedule.setActive(dto.getActive());
        }
        schedule.setUpdatedAt(LocalDateTime.now());

        PreventiveMaintenanceSchedule saved = scheduleRepository.save(schedule);
        return toDto(saved);
    }

    @Transactional
    public void deleteSchedule(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        verifyManagerOrAdmin(user);

        PreventiveMaintenanceSchedule schedule = scheduleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PM Schedule not found with ID: " + id));

        schedule.setActive(false);
        schedule.setUpdatedAt(LocalDateTime.now());
        scheduleRepository.save(schedule);
        log.info("Deactivated PM Schedule #{}", id);
    }

    /**
     * Daily 1:00 AM Cron task:
     * Scans active PM schedules with nextDueDate within 7 days.
     * Generates PREVENTIVE work orders if not already generated.
     */
    @Scheduled(cron = "0 0 1 * * ?")
    @Transactional
    public void generatePreventiveWorkOrders() {
        log.info("Running daily PM work order generation check...");
        LocalDate windowEnd = LocalDate.now().plusDays(7);
        List<PreventiveMaintenanceSchedule> schedules = scheduleRepository.findDueWithinWindow(windowEnd);

        int count = 0;
        for (PreventiveMaintenanceSchedule schedule : schedules) {
            List<WorkOrderStatus> activeStatuses = Arrays.asList(WorkOrderStatus.OPEN, WorkOrderStatus.ASSIGNED, WorkOrderStatus.IN_PROGRESS);
            List<WorkOrder> existing = workOrderRepository.findByPreventiveScheduleIdAndStatusIn(schedule.getId(), activeStatuses);
            if (existing.isEmpty()) {
                workOrderService.createWorkOrderFromSchedule(schedule);
                count++;
            }
        }
        log.info("Daily PM check finished. Generated {} preventive work orders.", count);
    }

    public PreventiveScheduleResponseDto toDto(PreventiveMaintenanceSchedule s) {
        Equipment eq = s.getEquipment();
        return PreventiveScheduleResponseDto.builder()
                .id(s.getId())
                .equipmentId(eq != null ? eq.getId() : null)
                .equipmentName(eq != null ? eq.getName() : null)
                .equipmentModel(eq != null ? eq.getModelNumber() : null)
                .location(eq != null ? eq.getLocationRoom() : null)
                .institutionId(eq != null && eq.getInstitution() != null ? eq.getInstitution().getId() : null)
                .repeatPeriodDays(s.getRepeatPeriodDays())
                .lastCompletedDate(s.getLastCompletedDate())
                .nextDueDate(s.getNextDueDate())
                .active(s.getActive())
                .status(s.calculateStatus())
                .createdAt(s.getCreatedAt())
                .updatedAt(s.getUpdatedAt())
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
            throw new UnauthorizedException("Only Lab Managers or Institution Administrators can manage PM schedules.");
        }
    }
}
