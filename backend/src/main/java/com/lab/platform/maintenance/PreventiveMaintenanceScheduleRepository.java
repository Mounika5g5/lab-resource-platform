package com.lab.platform.maintenance;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PreventiveMaintenanceScheduleRepository extends JpaRepository<PreventiveMaintenanceSchedule, Long> {

    List<PreventiveMaintenanceSchedule> findByEquipmentInstitutionId(Long institutionId);

    List<PreventiveMaintenanceSchedule> findByEquipmentDepartmentId(Long departmentId);

    List<PreventiveMaintenanceSchedule> findByEquipmentId(Long equipmentId);

    List<PreventiveMaintenanceSchedule> findByActiveTrueAndNextDueDateLessThanEqual(LocalDate dueDateThreshold);

    @Query("SELECT s FROM PreventiveMaintenanceSchedule s WHERE s.active = true AND s.nextDueDate <= :windowEnd")
    List<PreventiveMaintenanceSchedule> findDueWithinWindow(@Param("windowEnd") LocalDate windowEnd);

    @Query("SELECT s FROM PreventiveMaintenanceSchedule s WHERE (:institutionId IS NULL OR s.equipment.institution.id = :institutionId) " +
           "AND (:equipmentId IS NULL OR s.equipment.id = :equipmentId) " +
           "AND (:active IS NULL OR s.active = :active)")
    Page<PreventiveMaintenanceSchedule> findFiltered(
            @Param("institutionId") Long institutionId,
            @Param("equipmentId") Long equipmentId,
            @Param("active") Boolean active,
            Pageable pageable
    );
}
