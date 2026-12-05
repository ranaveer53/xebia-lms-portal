package com.xebia.lms.controller;

import com.assessmentportal.repository.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xebia.lms.model.AuditLog;
import com.xebia.lms.model.RolePermission;
import com.xebia.lms.model.SystemSetting;
import com.xebia.lms.model.User;
import com.xebia.lms.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/admin")
public class AdminDashboardController {

    @Autowired
    private com.xebia.lms.repository.UserRepository userRepository;
    @Autowired
    private CategoryRepository categoryRepository;
    @Autowired
    private CourseRepository courseRepository;
    @Autowired
    private ModuleRepository moduleRepository;
    @Autowired
    private SubmoduleRepository submoduleRepository;
    @Autowired
    private ContentRepository contentRepository;
    @Autowired
    private CourseEnrollmentRepository enrollmentRepository;
    @Autowired
    private AuditLogRepository auditLogRepository;
    @Autowired
    private SystemSettingRepository systemSettingRepository;
    @Autowired
    private RolePermissionRepository rolePermissionRepository;
    @Autowired
    private com.assessmentportal.repository.AssessmentRepository apAssessmentRepository;
    @Autowired
    private com.assessmentportal.repository.SubmissionRepository apSubmissionRepository;
    @Autowired
    private BatchRepository batchRepository;
    @Autowired
    private EventRepository eventRepository;

    private final ObjectMapper mapper = new ObjectMapper();

    @GetMapping("/overview")
    public Map<String, Object> getOverview() {
        List<User> allUsers = userRepository.findAll();
        long totalLearners = allUsers.stream().filter(u -> "learner".equalsIgnoreCase(u.getRole())).count();
        long totalTeachers = allUsers.stream().filter(u -> "teacher".equalsIgnoreCase(u.getRole())).count();
        long totalAdmins = allUsers.stream().filter(u -> "admin".equalsIgnoreCase(u.getRole())).count();

        var assessments = apAssessmentRepository.findAll();
        long publishedAssessments = assessments.stream().filter(a -> "published".equalsIgnoreCase(a.getStatus())).count();
        var submissions = apSubmissionRepository.findAll();
        long pendingSubmissions = submissions.stream().filter(s -> "submitted".equalsIgnoreCase(s.getStatus())).count();
        long gradedSubmissions = submissions.stream().filter(s -> "marked".equalsIgnoreCase(s.getStatus()) || "Auto Graded".equalsIgnoreCase(s.getStatus())).count();

        Map<String, Object> overview = new LinkedHashMap<>();
        overview.put("totalLearners", totalLearners);
        overview.put("totalTeachers", totalTeachers);
        overview.put("totalAdmins", totalAdmins);
        overview.put("categories", categoryRepository.count());
        overview.put("courses", courseRepository.count());
        overview.put("modules", moduleRepository.count());
        overview.put("submodules", submoduleRepository.count());
        overview.put("contents", contentRepository.count());
        overview.put("assessments", assessments.size());
        overview.put("publishedAssessments", publishedAssessments);
        overview.put("submissions", submissions.size());
        overview.put("pendingSubmissions", pendingSubmissions);
        overview.put("gradedSubmissions", gradedSubmissions);
        overview.put("batches", batchRepository.count());
        overview.put("events", eventRepository.count());
        overview.put("enrollments", enrollmentRepository.count());
        overview.put("recentAuditLogs", auditLogRepository.findTop50ByOrderByCreatedAtDesc());
        return overview;
    }

    @GetMapping("/settings")
    public Map<String, String> getSettings() {
        Map<String, String> result = new LinkedHashMap<>();
        for (SystemSetting s : systemSettingRepository.findAll()) {
            result.put(s.getSettingKey(), s.getSettingValue());
        }
        result.putIfAbsent("tenantName", "Xebia Academy Enterprise");
        result.putIfAbsent("themeAccent", "primary");
        result.putIfAbsent("supportEmail", "academy-support@xebia.com");
        return result;
    }

    @PutMapping("/settings")
    public ResponseEntity<?> updateSettings(@RequestBody Map<String, Object> body) {
        for (Map.Entry<String, Object> entry : body.entrySet()) {
            if (entry.getValue() != null) {
                systemSettingRepository.save(new SystemSetting(entry.getKey(), String.valueOf(entry.getValue()).trim()));
            }
        }
        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("UPDATE_SETTINGS")
                .details("Updated system portal configuration settings.")
                .actorEmail("admin@xebia.com")
                .actorRole("admin")
                .createdAt(Instant.now().toString())
                .build());
        return ResponseEntity.ok(getSettings());
    }

    @GetMapping("/permissions")
    public Map<String, List<String>> getPermissions() {
        Map<String, List<String>> matrix = new LinkedHashMap<>();
        for (RolePermission rp : rolePermissionRepository.findAll()) {
            try {
                List<String> list = mapper.readValue(rp.getPermissionsJson(), new TypeReference<List<String>>() {});
                matrix.put(rp.getRoleName(), list);
            } catch (Exception e) {
                matrix.put(rp.getRoleName(), new ArrayList<>());
            }
        }
        return matrix;
    }

    @PutMapping("/permissions")
    public ResponseEntity<?> updatePermissions(@RequestBody Map<String, List<String>> body) {
        try {
            for (Map.Entry<String, List<String>> entry : body.entrySet()) {
                String json = mapper.writeValueAsString(entry.getValue() != null ? entry.getValue() : new ArrayList<>());
                rolePermissionRepository.save(new RolePermission(entry.getKey().toUpperCase(), json));
            }
            auditLogRepository.save(AuditLog.builder()
                    .id("audit-" + System.currentTimeMillis())
                    .action("UPDATE_PERMISSIONS")
                    .details("Updated RBAC role permissions matrix.")
                    .actorEmail("admin@xebia.com")
                    .actorRole("admin")
                    .createdAt(Instant.now().toString())
                    .build());
            return ResponseEntity.ok(getPermissions());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/permissions/reset")
    public ResponseEntity<?> resetPermissions() {
        Map<String, List<String>> defaults = new LinkedHashMap<>();
        defaults.put("ADMIN", Arrays.asList("read:courses", "write:courses", "delete:courses", "manage:users", "view:analytics", "publish:content"));
        defaults.put("TEACHER", Arrays.asList("read:courses", "write:courses", "view:analytics", "publish:content"));
        defaults.put("LEARNER", Arrays.asList("read:courses"));
        return updatePermissions(defaults);
    }
}
