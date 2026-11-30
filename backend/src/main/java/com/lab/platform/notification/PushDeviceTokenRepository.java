package com.lab.platform.notification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PushDeviceTokenRepository extends JpaRepository<PushDeviceToken, Long> {
    List<PushDeviceToken> findByUserId(Long userId);
    Optional<PushDeviceToken> findByUserIdAndToken(Long userId, String token);
}
