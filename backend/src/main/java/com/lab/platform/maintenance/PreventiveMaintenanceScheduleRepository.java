package com.lab.platform.maintenance;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Repository
public interface PreventiveMaintenanceScheduleRepository extends JpaRepository<PreventiveMaintenanceSchedule, Long>, JpaSpecificationExecutor<PreventiveMaintenanceSchedule> {

    List<PreventiveMaintenanceSchedule> findByEquipmentInstitutionId(Long institutionId);

    List<PreventiveMaintenanceSchedule> findByEquipmentDepartmentId(Long departmentId);

    List<PreventiveMaintenanceSchedule> findByEquipmentId(Long equipmentId);

    List<PreventiveMaintenanceSchedule> findByActiveTrueAndNextDueDateLessThanEqual(LocalDate dueDateThreshold);

    @Query("SELECT s FROM PreventiveMaintenanceSchedule s WHERE s.active = true AND s.nextDueDate <= :windowEnd")
    List<PreventiveMaintenanceSchedule> findDueWithinWindow(@Param("windowEnd") LocalDate windowEnd);

    default Page<PreventiveMaintenanceSchedule> findFiltered(
            Long institutionId,
            Long equipmentId,
            Boolean active,
            Pageable pageable
    ) {
        Specification<PreventiveMaintenanceSchedule> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (institutionId != null) {
                predicates.add(cb.equal(root.get("equipment").get("institution").get("id"), institutionId));
            }
            if (equipmentId != null) {
                predicates.add(cb.equal(root.get("equipment").get("id"), equipmentId));
            }
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, pageable);
    }
}
