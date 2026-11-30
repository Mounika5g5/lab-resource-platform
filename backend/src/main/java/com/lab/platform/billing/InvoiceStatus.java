package com.lab.platform.billing;

public enum InvoiceStatus {
    DRAFT("Draft"),
    ISSUED("Issued"),
    PAID("Paid"),
    CANCELLED("Cancelled");

    private final String displayName;

    InvoiceStatus(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
