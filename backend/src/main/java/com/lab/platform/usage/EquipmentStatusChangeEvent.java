package com.lab.platform.usage;

/**
 * Domain application event fired when an equipment operational state changes.
 * Consumed by TransactionalEventListener strictly after transaction commit.
 */
public class EquipmentStatusChangeEvent {

    private final EquipmentStatusUpdateMessage message;

    public EquipmentStatusChangeEvent(EquipmentStatusUpdateMessage message) {
        this.message = message;
    }

    public EquipmentStatusUpdateMessage getMessage() {
        return message;
    }
}
