package com.lab.platform.calibration;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.calibration.dto.CalibrationCreateDto;
import com.lab.platform.calibration.dto.CalibrationOverviewDto;
import com.lab.platform.calibration.dto.CalibrationRecordDto;
import com.lab.platform.common.UnauthorizedException;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/calibration")
public class CalibrationController {

    private final CalibrationService calibrationService;

    public CalibrationController(CalibrationService calibrationService) {
        this.calibrationService = calibrationService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @GetMapping("/overview")
    public ResponseEntity<CalibrationOverviewDto> getOverview(Authentication authentication) {
        return ResponseEntity.ok(calibrationService.getOverview(getRequiredEmail(authentication)));
    }

    @GetMapping("/records")
    public ResponseEntity<Page<CalibrationRecordDto>> getRecords(
            @RequestParam(required = false) Long equipmentId,
            @PageableDefault(size = 20, sort = "calibrationDate", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {
        return ResponseEntity.ok(calibrationService.getRecords(getRequiredEmail(authentication), equipmentId, pageable));
    }

    @PostMapping("/records")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'LAB_TECHNICIAN', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<CalibrationRecordDto> recordCalibration(
            @Valid @RequestBody CalibrationCreateDto dto,
            Authentication authentication) {
        CalibrationRecordDto created = calibrationService.recordCalibration(dto, getRequiredEmail(authentication));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
