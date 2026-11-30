package com.lab.platform.billing;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UsageChargeRepository extends JpaRepository<UsageCharge, Long> {

    Optional<UsageCharge> findByBookingId(Long bookingId);

    Page<UsageCharge> findByUserId(Long userId, Pageable pageable);

    @Query("SELECT uc FROM UsageCharge uc WHERE uc.user.id = :userId ORDER BY uc.createdAt DESC")
    List<UsageCharge> findByUserIdOrderByCreatedAtDesc(@Param("userId") Long userId);

    @Query("SELECT uc FROM UsageCharge uc WHERE uc.institution.id = :institutionId " +
           "AND (:departmentId IS NULL OR (uc.department IS NOT NULL AND uc.department.id = :departmentId)) " +
           "AND (:userId IS NULL OR uc.user.id = :userId) " +
           "AND (:billed IS NULL OR uc.billed = :billed) " +
           "AND (:start IS NULL OR uc.createdAt >= :start) " +
           "AND (:end IS NULL OR uc.createdAt <= :end)")
    Page<UsageCharge> findFiltered(
            @Param("institutionId") Long institutionId,
            @Param("departmentId") Long departmentId,
            @Param("userId") Long userId,
            @Param("billed") Boolean billed,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end,
            Pageable pageable
    );

    @Query("SELECT uc FROM UsageCharge uc WHERE (:institutionId IS NULL OR uc.institution.id = :institutionId) " +
           "AND (:departmentId IS NULL OR (uc.department IS NOT NULL AND uc.department.id = :departmentId)) " +
           "AND (:equipmentId IS NULL OR (uc.equipment IS NOT NULL AND uc.equipment.id = :equipmentId)) " +
           "AND uc.billed = false " +
           "AND (:start IS NULL OR uc.createdAt >= :start) " +
           "AND (:end IS NULL OR uc.createdAt <= :end)")
    List<UsageCharge> findUnbilledCharges(
            @Param("institutionId") Long institutionId,
            @Param("departmentId") Long departmentId,
            @Param("equipmentId") Long equipmentId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @Query("SELECT uc FROM UsageCharge uc WHERE uc.institution.id = :institutionId " +
           "AND uc.createdAt >= :start AND uc.createdAt <= :end")
    List<UsageCharge> findByInstitutionInPeriod(
            @Param("institutionId") Long institutionId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @Query("SELECT uc FROM UsageCharge uc WHERE uc.department.id = :departmentId " +
           "AND uc.createdAt >= :start AND uc.createdAt <= :end")
    List<UsageCharge> findByDepartmentInPeriod(
            @Param("departmentId") Long departmentId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    List<UsageCharge> findByInvoiceId(Long invoiceId);
}
