package com.lab.platform.technician;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.common.UnauthorizedException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/technicians")
public class TechnicianController {

    private final TechnicianTaskService technicianTaskService;

    public TechnicianController(TechnicianTaskService technicianTaskService) {
        this.technicianTaskService = technicianTaskService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @GetMapping("/my-tasks")
    public ResponseEntity<TechnicianTaskGroupDto> getMyTasks(Authentication authentication) {
        return ResponseEntity.ok(technicianTaskService.getMyTasks(getRequiredEmail(authentication)));
    }

    @GetMapping("/workload")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<List<TechnicianWorkloadDto>> getWorkload(Authentication authentication) {
        return ResponseEntity.ok(technicianTaskService.getWorkload(getRequiredEmail(authentication)));
    }
}
