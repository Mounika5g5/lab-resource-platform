package com.lab.platform.billing;

public enum ChargeType {
    INTERNAL("Internal"),
    EXTERNAL("External"),
    UNASSIGNED("Unassigned");

    private final String displayName;

    ChargeType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
