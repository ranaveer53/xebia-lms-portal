package com.xebia.lms.controller;

import com.xebia.lms.model.User;
import com.xebia.lms.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private UserRepository jpaUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private boolean verifyPassword(String rawPassword, User user) {
        String stored = user.getPassword();
        if (stored == null) return false;
        if (stored.startsWith("$2a$") || stored.startsWith("$2b$") || stored.startsWith("$2y$")) {
            return passwordEncoder.matches(rawPassword, stored);
        }
        // Upgrade any legacy plaintext password to BCrypt upon valid login
        if (stored.equals(rawPassword)) {
            user.setPassword(passwordEncoder.encode(rawPassword));
            jpaUserRepository.save(user);
            return true;
        }
        return false;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String emailOrUsername = credentials.get("email");
        if (emailOrUsername == null || emailOrUsername.trim().isEmpty()) {
            emailOrUsername = credentials.get("username");
        }
        String password = credentials.get("password");
        String requestedRole = credentials.get("role");

        if (emailOrUsername == null || password == null || emailOrUsername.trim().isEmpty() || password.isEmpty()) {
            Map<String, String> err = new HashMap<>();
            err.put("error", "Email/Username and Password are required");
            return ResponseEntity.badRequest().body(err);
        }

        String normalized = emailOrUsername.trim().toLowerCase();
        Optional<User> userOpt = jpaUserRepository.findByEmail(normalized);
        if (userOpt.isEmpty()) {
            userOpt = jpaUserRepository.findByUsername(normalized);
        }

        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if ("INACTIVE".equalsIgnoreCase(user.getStatus())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Account is inactive. Please contact Admin."));
            }
            if (verifyPassword(password, user)) {
                String actualRole = user.getRole() != null ? user.getRole().toLowerCase() : "learner";
                if (requestedRole != null && !requestedRole.isEmpty() && !requestedRole.equalsIgnoreCase(actualRole)) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid role for this user"));
                }

                String batchName = user.getBatch();
                if (batchName == null || batchName.trim().isEmpty()) {
                    String bId = user.getBatchId();
                    if (bId != null && bId.startsWith("batch-")) {
                        batchName = "Batch " + bId.replace("batch-", "").toUpperCase();
                    } else if ("learner".equals(actualRole)) {
                        batchName = "Batch A";
                    } else {
                        batchName = "";
                    }
                }

                Map<String, Object> response = new HashMap<>();
                response.put("id", user.getId());
                response.put("name", user.getLearnerName());
                response.put("email", user.getEmail());
                response.put("role", actualRole);
                response.put("avatar", user.getAvatar() != null ? user.getAvatar() : "");
                response.put("batch", batchName);
                response.put("rollNumber", user.getRollNumber() != null ? user.getRollNumber() : "");
                response.put("token", "jwt-token-" + user.getId() + "-" + System.currentTimeMillis());
                return ResponseEntity.ok(response);
            }
        }

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid email/username or password"));
    }
}
