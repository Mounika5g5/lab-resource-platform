package com.lab.platform.billing;

public enum BudgetStatus {
    OK("On Track"),
    WARNING("Near Limit"),
    EXCEEDED("Over Budget"),
    NO_BUDGET("No Budget Set");

    private final String displayName;

    BudgetStatus(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
