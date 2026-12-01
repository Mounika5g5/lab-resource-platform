package com.lab.platform.equipment;

import jakarta.persistence.LockModeType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentRepository extends JpaRepository<Equipment, Long>, JpaSpecificationExecutor<Equipment> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Equipment e WHERE e.id = :id")
    Optional<Equipment> findByIdWithPessimisticLock(@Param("id") Long id);

    boolean existsByAssetTag(String assetTag);

    boolean existsByAssetTagAndIdNot(String assetTag, Long id);

    Optional<Equipment> findByAssetTag(String assetTag);

    /**
     * Dynamic specification-based filter to avoid PostgreSQL untyped-null issues
     * (e.g., ERROR: function lower(bytea) does not exist) when optional filters are null.
     */
    default List<Equipment> findByFilter(
            String keyword,
            String category,
            EquipmentStatus status,
            Long institutionId,
            Long departmentId
    ) {
        Specification<Equipment> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (keyword != null && !keyword.trim().isEmpty()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("assetTag")), pattern),
                        cb.like(cb.lower(root.get("manufacturer")), pattern),
                        cb.like(cb.lower(root.get("modelNumber")), pattern),
                        cb.like(cb.lower(root.get("category")), pattern),
                        cb.like(cb.lower(root.get("tags")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern)
                ));
            }

            if (category != null && !category.trim().isEmpty()) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            if (institutionId != null) {
                predicates.add(cb.equal(root.get("institution").get("id"), institutionId));
            }

            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return findAll(spec, Sort.by(Sort.Direction.ASC, "name"));
    }

    @Query("SELECT DISTINCT e.category FROM Equipment e WHERE e.category IS NOT NULL ORDER BY e.category ASC")
    List<String> findDistinctCategories();

    List<Equipment> findByInstitutionId(Long institutionId);

    List<Equipment> findByStatus(EquipmentStatus status);

    List<Equipment> findByDepartmentId(Long departmentId);

    List<Equipment> findByCategoryAndStatus(String category, EquipmentStatus status);
}
