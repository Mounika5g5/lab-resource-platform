package com.lab.platform.calibration;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface CalibrationRecordRepository extends JpaRepository<CalibrationRecord, Long> {

    List<CalibrationRecord> findByEquipmentIdOrderByCalibrationDateDesc(Long equipmentId);

    Optional<CalibrationRecord> findFirstByEquipmentIdOrderByCalibrationDateDesc(Long equipmentId);

    @Query("SELECT cr FROM CalibrationRecord cr WHERE cr.equipment.institution.id = :institutionId " +
           "AND (:equipmentId IS NULL OR cr.equipment.id = :equipmentId) " +
           "ORDER BY cr.calibrationDate DESC")
    Page<CalibrationRecord> findByInstitution(
            @Param("institutionId") Long institutionId,
            @Param("equipmentId") Long equipmentId,
            Pageable pageable
    );

    @Query("SELECT cr FROM CalibrationRecord cr WHERE cr.nextDueDate <= :threshold " +
           "ORDER BY cr.nextDueDate ASC")
    List<CalibrationRecord> findExpiringSoon(@Param("threshold") LocalDate threshold);
}
