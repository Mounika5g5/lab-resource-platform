package com.lab.platform.dashboard;

import com.lab.platform.auth.SecurityUtils;
import com.lab.platform.common.UnauthorizedException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    private String getRequiredEmail(Authentication authentication) {
        String email = SecurityUtils.resolveCurrentUserEmail(authentication);
        if (email == null) {
            throw new UnauthorizedException("User session expired or unauthorized. Please sign in.");
        }
        return email;
    }

    @GetMapping("/researcher")
    public ResponseEntity<ResearcherDashboardDto> getResearcherDashboard(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getResearcherDashboard(getRequiredEmail(authentication)));
    }

    @GetMapping("/manager")
    @PreAuthorize("hasAnyRole('LAB_MANAGER', 'INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<ManagerDashboardDto> getManagerDashboard(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getManagerDashboard(getRequiredEmail(authentication)));
    }

    @GetMapping("/institution")
    @PreAuthorize("hasAnyRole('INSTITUTION_ADMIN', 'SYSTEM_ADMIN')")
    public ResponseEntity<InstitutionDashboardDto> getInstitutionDashboard(Authentication authentication) {
        return ResponseEntity.ok(dashboardService.getInstitutionDashboard(getRequiredEmail(authentication)));
    }
}
