package com.lab.platform.notification.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class DeviceTokenDto {
    @NotBlank(message = "Device token is required")
    private String token;

    private String deviceType = "WEB";
}
