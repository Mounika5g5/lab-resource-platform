package com.lab.platform.calibration;

public enum CalibrationState {
    VALID("Valid"),
    DUE_SOON("Due Soon"),
    EXPIRED("Expired"),
    NONE("Not Calibrated");

    private final String displayName;

    CalibrationState(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
