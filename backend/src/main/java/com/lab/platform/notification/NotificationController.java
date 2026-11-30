package com.lab.platform.notification;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.notification.dto.DeviceTokenDto;
import com.lab.platform.notification.dto.NotificationDto;
import com.lab.platform.notification.dto.NotificationPreferenceDto;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @GetMapping
    public ResponseEntity<Page<NotificationDto>> getNotifications(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(notificationService.getNotifications(getRequiredEmail(authentication), pageable));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(Authentication authentication) {
        long count = notificationService.getUnreadCount(getRequiredEmail(authentication));
        return ResponseEntity.ok(Map.of("unreadCount", count));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable Long id,
            Authentication authentication) {
        notificationService.markAsRead(id, getRequiredEmail(authentication));
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(Authentication authentication) {
        notificationService.markAllAsRead(getRequiredEmail(authentication));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/preferences")
    public ResponseEntity<NotificationPreferenceDto> getPreferences(Authentication authentication) {
        return ResponseEntity.ok(notificationService.getPreferences(getRequiredEmail(authentication)));
    }

    @PutMapping("/preferences")
    public ResponseEntity<NotificationPreferenceDto> updatePreferences(
            @Valid @RequestBody NotificationPreferenceDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(notificationService.updatePreferences(dto, getRequiredEmail(authentication)));
    }

    @PostMapping("/device-token")
    public ResponseEntity<Void> registerDeviceToken(
            @Valid @RequestBody DeviceTokenDto dto,
            Authentication authentication) {
        notificationService.registerDeviceToken(dto, getRequiredEmail(authentication));
        return ResponseEntity.noContent().build();
    }
}
