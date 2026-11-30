package com.lab.platform.equipment;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EquipmentRepository extends JpaRepository<Equipment, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Equipment e WHERE e.id = :id")
    Optional<Equipment> findByIdWithPessimisticLock(@Param("id") Long id);

    boolean existsByAssetTag(String assetTag);

    boolean existsByAssetTagAndIdNot(String assetTag, Long id);

    Optional<Equipment> findByAssetTag(String assetTag);

    @Query("SELECT e FROM Equipment e WHERE " +
           "(:keyword IS NULL OR LOWER(e.name) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "  OR LOWER(e.assetTag) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "  OR LOWER(e.manufacturer) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "  OR LOWER(e.modelNumber) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "  OR LOWER(e.category) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "  OR LOWER(e.tags) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "  OR LOWER(e.description) LIKE LOWER(CONCAT('%', :keyword, '%'))) AND " +
           "(:category IS NULL OR :category = '' OR LOWER(e.category) = LOWER(:category)) AND " +
           "(:status IS NULL OR e.status = :status) AND " +
           "(:institutionId IS NULL OR e.institution.id = :institutionId) AND " +
           "(:departmentId IS NULL OR e.department.id = :departmentId) " +
           "ORDER BY e.name ASC")
    List<Equipment> findByFilter(
            @Param("keyword") String keyword,
            @Param("category") String category,
            @Param("status") EquipmentStatus status,
            @Param("institutionId") Long institutionId,
            @Param("departmentId") Long departmentId
    );

    @Query("SELECT DISTINCT e.category FROM Equipment e WHERE e.category IS NOT NULL ORDER BY e.category ASC")
    List<String> findDistinctCategories();

    List<Equipment> findByInstitutionId(Long institutionId);

    List<Equipment> findByStatus(EquipmentStatus status);

    List<Equipment> findByDepartmentId(Long departmentId);

    List<Equipment> findByCategoryAndStatus(String category, EquipmentStatus status);
}
