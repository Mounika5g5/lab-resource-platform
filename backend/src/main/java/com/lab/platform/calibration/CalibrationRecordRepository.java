package com.lab.platform.calibration;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public interface CalibrationRecordRepository extends JpaRepository<CalibrationRecord, Long>, JpaSpecificationExecutor<CalibrationRecord> {

    List<CalibrationRecord> findByEquipmentIdOrderByCalibrationDateDesc(Long equipmentId);

    Optional<CalibrationRecord> findFirstByEquipmentIdOrderByCalibrationDateDesc(Long equipmentId);

    default Page<CalibrationRecord> findByInstitution(
            Long institutionId,
            Long equipmentId,
            Pageable pageable
    ) {
        Specification<CalibrationRecord> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (institutionId != null) {
                predicates.add(cb.equal(root.get("equipment").get("institution").get("id"), institutionId));
            }
            if (equipmentId != null) {
                predicates.add(cb.equal(root.get("equipment").get("id"), equipmentId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        Pageable sorted = pageable.getSort().isSorted()
                ? pageable
                : PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(Sort.Direction.DESC, "calibrationDate"));
        return findAll(spec, sorted);
    }

    @Query("SELECT cr FROM CalibrationRecord cr WHERE cr.nextDueDate <= :threshold " +
           "ORDER BY cr.nextDueDate ASC")
    List<CalibrationRecord> findExpiringSoon(@Param("threshold") LocalDate threshold);
}
