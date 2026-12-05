package com.xebia.lms.controller;

import com.xebia.lms.model.AuditLog;
import com.xebia.lms.model.User;
import com.xebia.lms.repository.AuditLogRepository;
import com.xebia.lms.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/iam")
public class IamController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.assessmentportal.repository.UserRepository apUserRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Map<String, Object> toSafeUserMap(User u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("learnerName", u.getLearnerName());
        m.put("name", u.getLearnerName());
        m.put("email", u.getEmail());
        m.put("username", u.getUsername());
        m.put("role", u.getRole() != null ? u.getRole().toLowerCase() : "learner");
        m.put("status", u.getStatus() != null ? u.getStatus() : "ACTIVE");
        m.put("tenantId", u.getTenantId());
        m.put("batchId", u.getBatchId());
        m.put("batch", u.getBatch() != null && !u.getBatch().isEmpty() ? u.getBatch() : resolveBatchName(u.getBatchId()));
        m.put("rollNumber", u.getRollNumber() != null ? u.getRollNumber() : "");
        m.put("avatar", u.getAvatar() != null ? u.getAvatar() : "");
        m.put("forcePasswordReset", Boolean.TRUE.equals(u.getForcePasswordReset()));
        m.put("createdAt", u.getCreatedAt());
        return m;
    }

    private String resolveBatchName(String batchId) {
        if (batchId == null || batchId.isEmpty() || "default-batch".equals(batchId)) return "Batch A";
        if (batchId.startsWith("batch-")) return "Batch " + batchId.replace("batch-", "").toUpperCase();
        return batchId;
    }

    @GetMapping({"/learner-credentials", "/users"})
    public List<Map<String, Object>> getUsers(@RequestParam(required = false) String role) {
        List<User> all = userRepository.findAll();
        List<Map<String, Object>> out = new ArrayList<>();
        for (User u : all) {
            if (role == null || role.isEmpty() || "all".equalsIgnoreCase(role)) {
                // On /iam/learner-credentials without role filter, return learners and teachers? Wait: keep learners when path is learner-credentials
                out.add(toSafeUserMap(u));
            } else if (u.getRole() != null && u.getRole().equalsIgnoreCase(role)) {
                out.add(toSafeUserMap(u));
            }
        }
        return out;
    }

    @PostMapping({"/learner-credentials", "/users"})
    public ResponseEntity<?> createUser(@RequestBody Map<String, Object> payload) {
        String rawEmail = payload.get("email") != null ? String.valueOf(payload.get("email")).trim().toLowerCase() : "";
        String rawName = payload.get("learnerName") != null ? String.valueOf(payload.get("learnerName")).trim()
                : (payload.get("name") != null ? String.valueOf(payload.get("name")).trim() : "");

        if (rawEmail.isEmpty() || rawName.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Name and email are required."));
        }

        String username = payload.get("username") != null ? String.valueOf(payload.get("username")).trim().toLowerCase() : "";
        if (username.isEmpty()) {
            username = rawEmail.split("@")[0];
        }

        if (userRepository.existsByEmailOrUsername(rawEmail, username)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "A user account already exists for this email or username."));
        }

        String rawPassword = payload.get("password") != null ? String.valueOf(payload.get("password")).trim() : "";
        String passwordToReturn = rawPassword.isEmpty() ? generateTemporaryPassword() : rawPassword;
        String hashedPassword = passwordEncoder.encode(passwordToReturn);

        String role = payload.get("role") != null ? String.valueOf(payload.get("role")).trim().toLowerCase() : "learner";
        if (!role.equals("admin") && !role.equals("teacher") && !role.equals("learner")) {
            role = "learner";
        }

        String tenantId = payload.get("tenantId") != null && !String.valueOf(payload.get("tenantId")).trim().isEmpty()
                ? String.valueOf(payload.get("tenantId")).trim() : "xebia-enterprise";
        String batchId = payload.get("batchId") != null && !String.valueOf(payload.get("batchId")).trim().isEmpty()
                ? String.valueOf(payload.get("batchId")).trim() : "batch-a";
        String batchName = payload.get("batchName") != null && !String.valueOf(payload.get("batchName")).trim().isEmpty()
                ? String.valueOf(payload.get("batchName")).trim()
                : (payload.get("batch") != null && !String.valueOf(payload.get("batch")).trim().isEmpty()
                ? String.valueOf(payload.get("batch")).trim() : resolveBatchName(batchId));
        String rollNumber = payload.get("rollNumber") != null ? String.valueOf(payload.get("rollNumber")).trim()
                : ("learner".equals(role) ? "XEB" + String.format("%03d", (int) (userRepository.count() + 10)) : "");
        Boolean forcePasswordReset = payload.get("forcePasswordReset") instanceof Boolean
                ? (Boolean) payload.get("forcePasswordReset") : true;

        String id = ("teacher".equals(role) ? "teacher-" : "admin".equals(role) ? "admin-" : "learner-") + System.currentTimeMillis();
        String now = LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);

        User user = User.builder()
                .id(id)
                .learnerName(rawName)
                .email(rawEmail)
                .username(username)
                .password(hashedPassword)
                .role(role)
                .status("ACTIVE")
                .tenantId(tenantId)
                .batchId(batchId)
                .batch("learner".equals(role) ? batchName : "")
                .rollNumber(rollNumber)
                .avatar("")
                .forcePasswordReset(forcePasswordReset)
                .createdAt(now)
                .build();

        User saved = userRepository.save(user);
        apUserRepository.save(new com.assessmentportal.model.User(
                saved.getId(), saved.getLearnerName(), saved.getEmail(), role, "",
                hashedPassword, saved.getBatch(), saved.getRollNumber()
        ));

        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("CREATE_IAM_USER")
                .details("Provisioned " + role + " account for '" + saved.getEmail() + "'")
                .actorEmail("admin@xebia.com")
                .actorRole("admin")
                .createdAt(Instant.now().toString())
                .build());

        Map<String, Object> response = toSafeUserMap(saved);
        response.put("temporaryPassword", passwordToReturn);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping({"/learner-credentials/{id}", "/users/{id}"})
    public ResponseEntity<?> updateUser(@PathVariable String id, @RequestBody Map<String, Object> payload) {
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        User user = opt.get();
        if (payload.get("learnerName") != null || payload.get("name") != null) {
            String newName = payload.get("learnerName") != null ? String.valueOf(payload.get("learnerName")).trim()
                    : String.valueOf(payload.get("name")).trim();
            if (!newName.isEmpty()) user.setLearnerName(newName);
        }
        if (payload.get("role") != null) {
            String r = String.valueOf(payload.get("role")).trim().toLowerCase();
            if (r.equals("admin") || r.equals("teacher") || r.equals("learner")) {
                user.setRole(r);
            }
        }
        if (payload.get("status") != null) {
            user.setStatus(String.valueOf(payload.get("status")).trim().toUpperCase());
        }
        if (payload.get("batchId") != null) {
            user.setBatchId(String.valueOf(payload.get("batchId")).trim());
            user.setBatch(resolveBatchName(user.getBatchId()));
        }
        if (payload.get("batch") != null) {
            user.setBatch(String.valueOf(payload.get("batch")).trim());
        }
        if (payload.get("password") != null && !String.valueOf(payload.get("password")).trim().isEmpty()) {
            user.setPassword(passwordEncoder.encode(String.valueOf(payload.get("password")).trim()));
        }
        User saved = userRepository.save(user);
        apUserRepository.save(new com.assessmentportal.model.User(
                saved.getId(), saved.getLearnerName(), saved.getEmail(), saved.getRole(),
                saved.getAvatar() != null ? saved.getAvatar() : "", saved.getPassword(),
                saved.getBatch() != null ? saved.getBatch() : "", saved.getRollNumber() != null ? saved.getRollNumber() : ""
        ));
        return ResponseEntity.ok(toSafeUserMap(saved));
    }

    @DeleteMapping({"/learner-credentials/{id}", "/users/{id}"})
    public ResponseEntity<?> deleteUser(@PathVariable String id) {
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        User user = userOpt.get();
        if ("u-admin".equals(user.getId())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Primary admin account cannot be deleted."));
        }
        userRepository.delete(user);
        if (apUserRepository.existsById(id)) {
            apUserRepository.deleteById(id);
        }
        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("DELETE_IAM_USER")
                .details("Removed user account '" + user.getEmail() + "'")
                .actorEmail("admin@xebia.com")
                .actorRole("admin")
                .createdAt(Instant.now().toString())
                .build());
        return ResponseEntity.ok().build();
    }

    private String generateTemporaryPassword() {
        String chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$";
        Random random = new Random();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 12; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return sb.toString();
    }
}
