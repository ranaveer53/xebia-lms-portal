package com.xebia.lms.controller;

import com.xebia.lms.model.*;
import com.xebia.lms.model.Module;
import com.xebia.lms.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/courses")
public class CourseController {

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private CourseEnrollmentRepository enrollmentRepository;

    @Autowired
    private LessonProgressRepository lessonProgressRepository;

    @Autowired
    private ModuleRepository moduleRepository;

    @Autowired
    private SubmoduleRepository submoduleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    private int countCourseLessons(String courseId) {
        List<Module> modules = moduleRepository.findByCourseIdOrderByOrderAsc(courseId);
        int total = 0;
        for (Module m : modules) {
            total += submoduleRepository.countByModuleId(m.getId());
        }
        return total;
    }

    @GetMapping
    public List<Course> getCourses(
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "categoryId", required = false) String categoryId,
            @RequestParam(value = "level", required = false) String level,
            @RequestParam(value = "teacherId", required = false) String teacherId,
            @RequestParam(value = "learnerId", required = false) String learnerId) {
        List<Course> base = courseRepository.findCoursesWithFilters(search, categoryId, level);

        if (teacherId != null && !teacherId.trim().isEmpty()) {
            base = base.stream()
                    .filter(c -> teacherId.equals(c.getTeacherId()))
                    .collect(Collectors.toList());
        }

        if (learnerId != null && !learnerId.trim().isEmpty()) {
            Set<String> enrolledCourseIds = enrollmentRepository.findByLearnerId(learnerId).stream()
                    .map(CourseEnrollment::getCourseId)
                    .collect(Collectors.toSet());
            base = base.stream()
                    .filter(c -> enrolledCourseIds.contains(c.getId()))
                    .collect(Collectors.toList());
        }

        return base;
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<Course> getCourseBySlug(@PathVariable String slug) {
        return courseRepository.findBySlug(slug)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/enrollments")
    public List<CourseEnrollment> getAllEnrollments(@RequestParam(required = false) String learnerId) {
        if (learnerId != null && !learnerId.trim().isEmpty()) {
            return enrollmentRepository.findByLearnerId(learnerId);
        }
        return enrollmentRepository.findAll();
    }

    @PostMapping
    public Course createCourse(@RequestBody Course course) {
        if (course.getId() == null || course.getId().isEmpty()) {
            course.setId("course-" + System.currentTimeMillis());
        }
        if (course.getSlug() == null || course.getSlug().isEmpty()) {
            course.setSlug(course.getTitle().toLowerCase().replaceAll("[^a-z0-9]+", "-"));
        }
        if (course.getEnrolledCount() == null) {
            course.setEnrolledCount(0);
        }
        if (course.getTeacherId() != null && !course.getTeacherId().isEmpty() && (course.getTeacherName() == null || course.getTeacherName().isEmpty())) {
            userRepository.findById(course.getTeacherId()).ifPresent(t -> course.setTeacherName(t.getLearnerName()));
        }

        Course savedCourse = courseRepository.save(course);

        if (course.getCategoryId() != null) {
            categoryRepository.findById(course.getCategoryId()).ifPresent(category -> {
                category.setCoursesCount(category.getCoursesCount() + 1);
                categoryRepository.save(category);
            });
        }

        if (savedCourse.getTeacherId() != null && !savedCourse.getTeacherId().isEmpty()) {
            notificationRepository.save(Notification.builder()
                    .id("notif-" + System.currentTimeMillis() + "-t")
                    .recipientId(savedCourse.getTeacherId())
                    .recipientRole("teacher")
                    .title("Assigned to New Course")
                    .message("You have been assigned as instructor for '" + savedCourse.getTitle() + "'.")
                    .type("course")
                    .relatedId(savedCourse.getId())
                    .link("/courses/" + savedCourse.getSlug())
                    .isRead(false)
                    .createdAt(Instant.now().toString())
                    .build());
        }

        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("CREATE_COURSE")
                .details("Course '" + savedCourse.getTitle() + "' created.")
                .actorEmail("admin@xebia.com")
                .actorRole("admin")
                .createdAt(Instant.now().toString())
                .build());

        return savedCourse;
    }

    @PutMapping("/{id}")
    public ResponseEntity<Course> updateCourse(@PathVariable String id, @RequestBody Course details) {
        return courseRepository.findById(id)
                .map(existing -> {
                    String oldCategoryId = existing.getCategoryId();

                    if (details.getTitle() != null) existing.setTitle(details.getTitle());
                    if (details.getDescription() != null) existing.setDescription(details.getDescription());
                    if (details.getLevel() != null) existing.setLevel(details.getLevel());
                    if (details.getDuration() != null) existing.setDuration(details.getDuration());
                    if (details.getLanguage() != null) existing.setLanguage(details.getLanguage());
                    if (details.getThumbnail() != null) existing.setThumbnail(details.getThumbnail());
                    if (details.getBanner() != null) existing.setBanner(details.getBanner());
                    if (details.getSeoTitle() != null) existing.setSeoTitle(details.getSeoTitle());
                    if (details.getSeoDescription() != null) existing.setSeoDescription(details.getSeoDescription());
                    if (details.getCategoryId() != null) existing.setCategoryId(details.getCategoryId());
                    if (details.getPdfUrl() != null) existing.setPdfUrl(details.getPdfUrl());
                    if (details.getSlug() != null && !details.getSlug().isEmpty()) {
                        existing.setSlug(details.getSlug());
                    }
                    if (details.getStatus() != null) {
                        existing.setStatus(details.getStatus());
                    }
                    if (details.getTeacherId() != null) {
                        existing.setTeacherId(details.getTeacherId());
                        userRepository.findById(details.getTeacherId())
                                .ifPresent(t -> existing.setTeacherName(t.getLearnerName()));
                    }
                    if (details.getTeacherName() != null) {
                        existing.setTeacherName(details.getTeacherName());
                    }

                    Course updatedCourse = courseRepository.save(existing);

                    if (details.getCategoryId() != null && !details.getCategoryId().equals(oldCategoryId)) {
                        if (oldCategoryId != null) {
                            categoryRepository.findById(oldCategoryId).ifPresent(cat -> {
                                cat.setCoursesCount(Math.max(0, cat.getCoursesCount() - 1));
                                categoryRepository.save(cat);
                            });
                        }
                        categoryRepository.findById(details.getCategoryId()).ifPresent(cat -> {
                            cat.setCoursesCount(cat.getCoursesCount() + 1);
                            categoryRepository.save(cat);
                        });
                    }

                    return ResponseEntity.ok(updatedCourse);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteCourse(@PathVariable String id) {
        return courseRepository.findById(id)
                .map(course -> {
                    enrollmentRepository.findByCourseId(id).forEach(enrollmentRepository::delete);
                    courseRepository.delete(course);

                    if (course.getCategoryId() != null) {
                        categoryRepository.findById(course.getCategoryId()).ifPresent(category -> {
                            category.setCoursesCount(Math.max(0, category.getCoursesCount() - 1));
                            categoryRepository.save(category);
                        });
                    }

                    auditLogRepository.save(AuditLog.builder()
                            .id("audit-" + System.currentTimeMillis())
                            .action("DELETE_COURSE")
                            .details("Deleted course '" + course.getTitle() + "'.")
                            .actorEmail("admin@xebia.com")
                            .actorRole("admin")
                            .createdAt(Instant.now().toString())
                            .build());

                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @RequestMapping(value = "/{id}/assign-teacher", method = {RequestMethod.POST, RequestMethod.PUT})
    public ResponseEntity<?> assignTeacher(@PathVariable String id, @RequestBody Map<String, String> body) {
        String teacherId = body.get("teacherId");
        if (teacherId == null || teacherId.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "teacherId is required"));
        }

        Optional<Course> courseOpt = courseRepository.findById(id);
        if (courseOpt.isEmpty()) return ResponseEntity.notFound().build();

        Optional<User> teacherOpt = userRepository.findById(teacherId);
        if (teacherOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Teacher account not found"));
        }

        User teacher = teacherOpt.get();
        Course course = courseOpt.get();
        course.setTeacherId(teacher.getId());
        course.setTeacherName(teacher.getLearnerName());
        Course saved = courseRepository.save(course);

        notificationRepository.save(Notification.builder()
                .id("notif-" + System.currentTimeMillis())
                .recipientId(teacher.getId())
                .recipientRole("teacher")
                .title("Course Assignment Updated")
                .message("You have been assigned to teach '" + saved.getTitle() + "'.")
                .type("course")
                .relatedId(saved.getId())
                .link("/courses/" + saved.getSlug())
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());

        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("ASSIGN_TEACHER")
                .details("Assigned teacher '" + teacher.getLearnerName() + "' to '" + saved.getTitle() + "'.")
                .actorEmail("admin@xebia.com")
                .actorRole("admin")
                .createdAt(Instant.now().toString())
                .build());

        return ResponseEntity.ok(saved);
    }

    @GetMapping("/{id}/enrollments")
    public List<CourseEnrollment> getCourseEnrollments(@PathVariable String id) {
        return enrollmentRepository.findByCourseId(id);
    }

    @PostMapping("/{id}/enroll")
    public ResponseEntity<?> enrollLearner(@PathVariable String id, @RequestBody Map<String, String> body) {
        String learnerId = body.get("learnerId");
        String learnerEmail = body.get("learnerEmail");

        Optional<Course> courseOpt = courseRepository.findById(id);
        if (courseOpt.isEmpty()) return ResponseEntity.notFound().build();
        Course course = courseOpt.get();

        Optional<User> userOpt = (learnerId != null && !learnerId.isEmpty())
                ? userRepository.findById(learnerId)
                : (learnerEmail != null ? userRepository.findByEmail(learnerEmail.trim().toLowerCase()) : Optional.empty());

        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Learner account not found"));
        }
        User learner = userOpt.get();

        Optional<CourseEnrollment> existing = enrollmentRepository.findByCourseIdAndLearnerId(id, learner.getId());
        if (existing.isPresent()) {
            return ResponseEntity.ok(existing.get());
        }

        int totalLessons = Math.max(1, countCourseLessons(id));
        CourseEnrollment enrollment = CourseEnrollment.builder()
                .id("enr-" + id + "-" + learner.getId())
                .courseId(id)
                .learnerId(learner.getId())
                .learnerEmail(learner.getEmail())
                .learnerName(learner.getLearnerName())
                .enrolledAt(Instant.now().toString())
                .progressPercentage(0)
                .completedLessons(0)
                .totalLessons(totalLessons)
                .build();

        CourseEnrollment saved = enrollmentRepository.save(enrollment);
        course.setEnrolledCount((int) enrollmentRepository.countByCourseId(id));
        courseRepository.save(course);

        notificationRepository.save(Notification.builder()
                .id("notif-" + System.currentTimeMillis())
                .recipientId(learner.getId())
                .recipientRole("learner")
                .title("Enrolled in Course")
                .message("You have been enrolled in '" + course.getTitle() + "'.")
                .type("course")
                .relatedId(course.getId())
                .link("/courses/" + course.getSlug())
                .isRead(false)
                .createdAt(Instant.now().toString())
                .build());

        auditLogRepository.save(AuditLog.builder()
                .id("audit-" + System.currentTimeMillis())
                .action("ENROLL_LEARNER")
                .details("Enrolled '" + learner.getEmail() + "' into '" + course.getTitle() + "'.")
                .actorEmail("admin@xebia.com")
                .actorRole("admin")
                .createdAt(Instant.now().toString())
                .build());

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}/enroll/{learnerId}")
    @Transactional
    public ResponseEntity<?> unenrollLearner(@PathVariable String id, @PathVariable String learnerId) {
        Optional<Course> courseOpt = courseRepository.findById(id);
        if (courseOpt.isEmpty()) return ResponseEntity.notFound().build();

        enrollmentRepository.deleteByCourseIdAndLearnerId(id, learnerId);
        Course course = courseOpt.get();
        course.setEnrolledCount((int) enrollmentRepository.countByCourseId(id));
        courseRepository.save(course);

        return ResponseEntity.ok(Map.of("success", true));
    }

    @GetMapping({"/{id}/progress", "/{id}/progress/{pathLearnerId}"})
    public ResponseEntity<?> getCourseProgress(
            @PathVariable String id,
            @PathVariable(required = false) String pathLearnerId,
            @RequestParam(required = false) String learnerId,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId) {
        String effectiveLearnerId = (pathLearnerId != null && !pathLearnerId.isEmpty())
                ? pathLearnerId
                : (learnerId != null && !learnerId.isEmpty() ? learnerId : (headerUserId != null ? headerUserId : ""));
        if (effectiveLearnerId.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "learnerId is required"));
        }
        List<LessonProgress> items = lessonProgressRepository.findByLearnerIdAndCourseId(effectiveLearnerId, id);
        int totalLessons = Math.max(1, countCourseLessons(id));
        int completedCount = (int) items.stream().filter(p -> Boolean.TRUE.equals(p.getCompleted())).count();
        int pct = Math.min(100, (int) Math.round((completedCount * 100.0) / totalLessons));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("courseId", id);
        res.put("learnerId", effectiveLearnerId);
        res.put("completedLessons", completedCount);
        res.put("totalLessons", totalLessons);
        res.put("progressPercentage", pct);
        res.put("completedSubmoduleIds", items.stream()
                .filter(p -> Boolean.TRUE.equals(p.getCompleted()))
                .map(LessonProgress::getSubmoduleId)
                .collect(Collectors.toList()));
        return ResponseEntity.ok(res);
    }

    @PostMapping("/{id}/progress")
    public ResponseEntity<?> markLessonProgress(
            @PathVariable String id,
            @RequestBody Map<String, Object> body,
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId) {
        String learnerId = body.get("learnerId") != null ? String.valueOf(body.get("learnerId")).trim() : "";
        if (learnerId.isEmpty() && headerUserId != null) {
            learnerId = headerUserId.trim();
        }
        String submoduleId = body.get("submoduleId") != null ? String.valueOf(body.get("submoduleId")).trim() : "";
        boolean completed = body.get("completed") == null || Boolean.parseBoolean(String.valueOf(body.get("completed")));

        if (learnerId.isEmpty() || submoduleId.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "learnerId and submoduleId are required"));
        }

        Optional<LessonProgress> existing = lessonProgressRepository.findByLearnerIdAndSubmoduleId(learnerId, submoduleId);
        LessonProgress lp = existing.orElse(LessonProgress.builder()
                .id("lp-" + learnerId + "-" + submoduleId)
                .learnerId(learnerId)
                .courseId(id)
                .submoduleId(submoduleId)
                .build());
        lp.setCompleted(completed);
        lp.setCompletedAt(Instant.now().toString());
        lessonProgressRepository.save(lp);

        List<LessonProgress> items = lessonProgressRepository.findByLearnerIdAndCourseId(learnerId, id);
        int totalLessons = Math.max(1, countCourseLessons(id));
        int completedCount = (int) items.stream().filter(p -> Boolean.TRUE.equals(p.getCompleted())).count();
        int pct = Math.min(100, (int) Math.round((completedCount * 100.0) / totalLessons));

        enrollmentRepository.findByCourseIdAndLearnerId(id, learnerId).ifPresent(enr -> {
            enr.setCompletedLessons(completedCount);
            enr.setTotalLessons(totalLessons);
            enr.setProgressPercentage(pct);
            enrollmentRepository.save(enr);
        });

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("courseId", id);
        res.put("learnerId", learnerId);
        res.put("submoduleId", submoduleId);
        res.put("completedLessons", completedCount);
        res.put("totalLessons", totalLessons);
        res.put("progressPercentage", pct);
        res.put("completedSubmoduleIds", items.stream()
                .filter(p -> Boolean.TRUE.equals(p.getCompleted()))
                .map(LessonProgress::getSubmoduleId)
                .collect(Collectors.toList()));
        return ResponseEntity.ok(res);
    }
}
