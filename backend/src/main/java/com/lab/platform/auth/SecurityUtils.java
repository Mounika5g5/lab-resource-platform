package com.lab.platform.auth;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

public final class SecurityUtils {

    private SecurityUtils() {}

    public static String resolveCurrentUserEmail(Authentication authentication) {
        if (authentication != null && authentication.isAuthenticated()) {
            Object principal = authentication.getPrincipal();
            if (principal instanceof UserPrincipal up) {
                return up.getUsername();
            } else if (principal instanceof UserDetails ud) {
                return ud.getUsername();
            } else if (principal instanceof String str && !"anonymousUser".equals(str)) {
                return str;
            }
            if (authentication.getName() != null && !"anonymousUser".equals(authentication.getName())) {
                return authentication.getName();
            }
        }
        Authentication secAuth = SecurityContextHolder.getContext().getAuthentication();
        if (secAuth != null && secAuth.isAuthenticated()) {
            Object principal = secAuth.getPrincipal();
            if (principal instanceof UserPrincipal up) {
                return up.getUsername();
            } else if (principal instanceof UserDetails ud) {
                return ud.getUsername();
            } else if (principal instanceof String str && !"anonymousUser".equals(str)) {
                return str;
            }
            if (secAuth.getName() != null && !"anonymousUser".equals(secAuth.getName())) {
                return secAuth.getName();
            }
        }
        return null;
    }
}
