package com.lab.platform.billing;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public interface UsageChargeRepository extends JpaRepository<UsageCharge, Long>, JpaSpecificationExecutor<UsageCharge> {

    Optional<UsageCharge> findByBookingId(Long bookingId);

    Page<UsageCharge> findByUserId(Long userId, Pageable pageable);

    @Query("SELECT uc FROM UsageCharge uc WHERE uc.user.id = :userId ORDER BY uc.createdAt DESC")
    List<UsageCharge> findByUserIdOrderByCreatedAtDesc(@Param("userId") Long userId);

    default Page<UsageCharge> findFiltered(
            Long institutionId,
            Long departmentId,
            Long userId,
            Boolean billed,
            LocalDateTime start,
            LocalDateTime end,
            Pageable pageable
    ) {
        Specification<UsageCharge> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (institutionId != null) {
                predicates.add(cb.equal(root.get("institution").get("id"), institutionId));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }
            if (userId != null) {
                predicates.add(cb.equal(root.get("user").get("id"), userId));
            }
            if (billed != null) {
                predicates.add(cb.equal(root.get("billed"), billed));
            }
            if (start != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), start));
            }
            if (end != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), end));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, pageable);
    }

    default List<UsageCharge> findUnbilledCharges(
            Long institutionId,
            Long departmentId,
            Long equipmentId,
            LocalDateTime start,
            LocalDateTime end
    ) {
        Specification<UsageCharge> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isFalse(root.get("billed")));
            if (institutionId != null) {
                predicates.add(cb.equal(root.get("institution").get("id"), institutionId));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }
            if (equipmentId != null) {
                predicates.add(cb.equal(root.get("equipment").get("id"), equipmentId));
            }
            if (start != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), start));
            }
            if (end != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), end));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec);
    }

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
