package com.lab.platform.usage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Service
public class EquipmentStatusPublisher {

    private static final Logger logger = LoggerFactory.getLogger(EquipmentStatusPublisher.class);
    private final SimpMessagingTemplate messagingTemplate;
    private final ApplicationEventPublisher eventPublisher;

    public EquipmentStatusPublisher(SimpMessagingTemplate messagingTemplate,
                                    ApplicationEventPublisher eventPublisher) {
        this.messagingTemplate = messagingTemplate;
        this.eventPublisher = eventPublisher;
    }

    /**
     * Publishes an equipment status update strictly AFTER the database transaction commits.
     * Prevents phantom WebSocket events if the transaction rolls back.
     */
    public void publishAfterCommit(EquipmentStatusUpdateMessage message) {
        eventPublisher.publishEvent(new EquipmentStatusChangeEvent(message));
    }

    /**
     * Transactional listener executed strictly after the current transaction successfully commits.
     */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void handleStatusChangeEvent(EquipmentStatusChangeEvent event) {
        publishStatusUpdate(event.getMessage());
    }

    /**
     * Direct broadcast to WebSocket subscribers on /topic/equipment-status.
     */
    public void publishStatusUpdate(EquipmentStatusUpdateMessage message) {
        try {
            messagingTemplate.convertAndSend("/topic/equipment-status", message);
            logger.info("Broadcasted live equipment status update for '{}' (ID: {}): changeType={}, status={}",
                    message.getEquipmentName(), message.getEquipmentId(), message.getChangeType(), message.getStatus());
        } catch (Exception e) {
            logger.error("Failed to broadcast WebSocket status update for equipment {}: {}",
                    message.getEquipmentId(), e.getMessage());
        }
    }
}
