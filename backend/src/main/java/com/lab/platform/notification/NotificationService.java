package com.lab.platform.notification;

import com.lab.platform.auth.User;
import com.lab.platform.auth.UserRepository;
import com.lab.platform.common.ResourceNotFoundException;
import com.lab.platform.common.UnauthorizedException;
import com.lab.platform.notification.dto.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final NotificationDeliveryRepository deliveryRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final PushDeviceTokenRepository deviceTokenRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    public NotificationService(NotificationRepository notificationRepository,
                               NotificationDeliveryRepository deliveryRepository,
                               NotificationPreferenceRepository preferenceRepository,
                               PushDeviceTokenRepository deviceTokenRepository,
                               UserRepository userRepository,
                               SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.deliveryRepository = deliveryRepository;
        this.preferenceRepository = preferenceRepository;
        this.deviceTokenRepository = deviceTokenRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public NotificationDto sendNotification(User recipient, String title, String message, String type, String linkUrl) {
        NotificationPreference pref = getOrCreatePreference(recipient);

        // Filter based on preference
        if ("BOOKING_REMINDER".equalsIgnoreCase(type) && !pref.isBookingReminders()) {
            log.info("User {} opted out of booking reminders, skipping.", recipient.getEmail());
            return null;
        }
        if (("MAINTENANCE_ALERT".equalsIgnoreCase(type) || "WORK_ORDER_UPDATE".equalsIgnoreCase(type)) && !pref.isMaintenanceAlerts()) {
            log.info("User {} opted out of maintenance alerts, skipping.", recipient.getEmail());
            return null;
        }
        if ("BILLING_ALERT".equalsIgnoreCase(type) && !pref.isBillingAlerts()) {
            log.info("User {} opted out of billing alerts, skipping.", recipient.getEmail());
            return null;
        }

        Notification notification = Notification.builder()
                .user(recipient)
                .title(title)
                .message(message)
                .type(type)
                .read(false)
                .linkUrl(linkUrl)
                .createdAt(LocalDateTime.now())
                .build();

        Notification saved = notificationRepository.save(notification);

        // 1. In-App Delivery
        deliveryRepository.save(NotificationDelivery.builder()
                .notification(saved)
                .channel(DeliveryChannel.IN_APP)
                .status(DeliveryStatus.SENT)
                .deliveredAt(LocalDateTime.now())
                .build());

        // 2. Email Delivery
        if (pref.isEmailNotifications() && recipient.getEmail() != null) {
            sendEmailDelivery(saved, recipient);
        }

        // 3. Push Delivery
        if (pref.isPushNotifications()) {
            List<PushDeviceToken> tokens = deviceTokenRepository.findByUserId(recipient.getId());
            if (!tokens.isEmpty()) {
                deliveryRepository.save(NotificationDelivery.builder()
                        .notification(saved)
                        .channel(DeliveryChannel.PUSH)
                        .status(DeliveryStatus.SENT)
                        .deliveredAt(LocalDateTime.now())
                        .build());
            }
        }

        // 4. Real-time WebSocket Push: /topic/notifications/{userId}
        long unreadCount = notificationRepository.countByUserIdAndReadFalse(recipient.getId());
        NotificationDto dto = toDto(saved);
        try {
            NotificationPayloadDto payload = NotificationPayloadDto.builder()
                    .unreadCount(unreadCount)
                    .latestNotification(dto)
                    .build();
            messagingTemplate.convertAndSend("/topic/notifications/" + recipient.getId(), payload);
        } catch (Exception e) {
            log.warn("Failed to send WebSocket notification to user {}: {}", recipient.getId(), e.getMessage());
        }

        return dto;
    }

    private void sendEmailDelivery(Notification notification, User recipient) {
        try {
            if (mailSender != null) {
                SimpleMailMessage mailMessage = new SimpleMailMessage();
                mailMessage.setTo(recipient.getEmail());
                mailMessage.setSubject("[LabPlatform] " + notification.getTitle());
                mailMessage.setText(notification.getMessage() + (notification.getLinkUrl() != null ? "\n\nView details: " + notification.getLinkUrl() : ""));
                mailSender.send(mailMessage);
            }
            deliveryRepository.save(NotificationDelivery.builder()
                    .notification(notification)
                    .channel(DeliveryChannel.EMAIL)
                    .status(DeliveryStatus.SENT)
                    .deliveredAt(LocalDateTime.now())
                    .build());
        } catch (Exception e) {
            log.warn("Failed to dispatch email to {}: {}", recipient.getEmail(), e.getMessage());
            deliveryRepository.save(NotificationDelivery.builder()
                    .notification(notification)
                    .channel(DeliveryChannel.EMAIL)
                    .status(DeliveryStatus.FAILED)
                    .errorMessage(e.getMessage())
                    .build());
        }
    }

    @Transactional(readOnly = true)
    public Page<NotificationDto> getNotifications(String userEmail, Pageable pageable) {
        User user = getUserByEmail(userEmail);
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId(), pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(String userEmail) {
        User user = getUserByEmail(userEmail);
        return notificationRepository.countByUserIdAndReadFalse(user.getId());
    }

    @Transactional
    public void markAsRead(Long id, String userEmail) {
        User user = getUserByEmail(userEmail);
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with ID: " + id));

        if (!notification.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("Cannot mark another user's notification as read.");
        }

        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(String userEmail) {
        User user = getUserByEmail(userEmail);
        notificationRepository.markAllAsReadForUser(user.getId());
    }

    @Transactional
    public NotificationPreferenceDto getPreferences(String userEmail) {
        User user = getUserByEmail(userEmail);
        NotificationPreference pref = getOrCreatePreference(user);
        return toPrefDto(pref);
    }

    @Transactional
    public NotificationPreferenceDto updatePreferences(NotificationPreferenceDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        NotificationPreference pref = getOrCreatePreference(user);

        pref.setEmailNotifications(dto.isEmailNotifications());
        pref.setPushNotifications(dto.isPushNotifications());
        pref.setBookingReminders(dto.isBookingReminders());
        pref.setMaintenanceAlerts(dto.isMaintenanceAlerts());
        pref.setBillingAlerts(dto.isBillingAlerts());
        pref.setUpdatedAt(LocalDateTime.now());

        NotificationPreference saved = preferenceRepository.save(pref);
        return toPrefDto(saved);
    }

    @Transactional
    public void registerDeviceToken(DeviceTokenDto dto, String userEmail) {
        User user = getUserByEmail(userEmail);
        PushDeviceToken token = deviceTokenRepository.findByUserIdAndToken(user.getId(), dto.getToken())
                .orElse(PushDeviceToken.builder()
                        .user(user)
                        .token(dto.getToken())
                        .deviceType(dto.getDeviceType())
                        .build());

        token.setLastUsedAt(LocalDateTime.now());
        deviceTokenRepository.save(token);
    }

    private NotificationPreference getOrCreatePreference(User user) {
        return preferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> preferenceRepository.save(NotificationPreference.builder()
                        .user(user)
                        .emailNotifications(true)
                        .pushNotifications(true)
                        .bookingReminders(true)
                        .maintenanceAlerts(true)
                        .billingAlerts(true)
                        .updatedAt(LocalDateTime.now())
                        .build()));
    }

    public NotificationDto toDto(Notification n) {
        return NotificationDto.builder()
                .id(n.getId())
                .userId(n.getUser() != null ? n.getUser().getId() : null)
                .title(n.getTitle())
                .message(n.getMessage())
                .type(n.getType())
                .read(n.isRead())
                .linkUrl(n.getLinkUrl())
                .createdAt(n.getCreatedAt())
                .build();
    }

    private NotificationPreferenceDto toPrefDto(NotificationPreference p) {
        return NotificationPreferenceDto.builder()
                .emailNotifications(p.isEmailNotifications())
                .pushNotifications(p.isPushNotifications())
                .bookingReminders(p.isBookingReminders())
                .maintenanceAlerts(p.isMaintenanceAlerts())
                .billingAlerts(p.isBillingAlerts())
                .build();
    }

    private User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }
}
