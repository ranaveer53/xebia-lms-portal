package com.assessmentportal.controller;

import com.assessmentportal.dto.DashboardResponse;
import com.assessmentportal.dto.DashboardResponse.ActivityData;
import com.assessmentportal.dto.DashboardResponse.CardData;
import com.assessmentportal.model.Assessment;
import com.assessmentportal.model.ClassInfo;
import com.assessmentportal.model.Material;
import com.assessmentportal.model.Submission;
import com.assessmentportal.repository.AssessmentRepository;
import com.assessmentportal.repository.ClassInfoRepository;
import com.assessmentportal.repository.EventRepository;
import com.assessmentportal.repository.MaterialRepository;
import com.assessmentportal.repository.SubmissionRepository;
import com.xebia.lms.model.Course;
import com.xebia.lms.model.CourseEnrollment;
import com.xebia.lms.model.User;
import com.xebia.lms.repository.CourseEnrollmentRepository;
import com.xebia.lms.repository.CourseRepository;
import com.xebia.lms.repository.UserRepository;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    private final AssessmentRepository assessmentRepository;
    private final SubmissionRepository submissionRepository;
    private final ClassInfoRepository classInfoRepository;
    private final MaterialRepository materialRepository;
    private final UserRepository jpaUserRepository;
    private final CourseRepository courseRepository;
    private final CourseEnrollmentRepository enrollmentRepository;
    private final EventRepository eventRepository;

    public DashboardController(
            AssessmentRepository assessmentRepository,
            SubmissionRepository submissionRepository,
            ClassInfoRepository classInfoRepository,
            MaterialRepository materialRepository,
            UserRepository jpaUserRepository,
            CourseRepository courseRepository,
            CourseEnrollmentRepository enrollmentRepository,
            EventRepository eventRepository) {
        this.assessmentRepository = assessmentRepository;
        this.submissionRepository = submissionRepository;
        this.classInfoRepository = classInfoRepository;
        this.materialRepository = materialRepository;
        this.jpaUserRepository = jpaUserRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.eventRepository = eventRepository;
    }

    @GetMapping
    public DashboardResponse getStats(
            @RequestParam(defaultValue = "learner") String role,
            @RequestParam(defaultValue = "") String userId,
            @RequestParam(defaultValue = "All") String timeFilter,
            @RequestParam(defaultValue = "") String batchFilter) {

        List<Assessment> assessments;
        if (batchFilter != null && !batchFilter.isEmpty() && !batchFilter.equals("All Batches")) {
            assessments = assessmentRepository.findByBatchOrBatchesContaining(batchFilter);
        } else {
            assessments = assessmentRepository.findAll();
        }

        if (timeFilter != null && !timeFilter.equals("All")) {
            final LocalDate today = LocalDate.now();
            assessments = assessments.stream().filter(a -> {
                try {
                    String createdAt = a.getCreatedAt();
                    if (createdAt == null || createdAt.isEmpty()) return true;
                    LocalDate createdDate = createdAt.contains("T")
                            ? OffsetDateTime.parse(createdAt).toLocalDate()
                            : LocalDate.parse(createdAt, DateTimeFormatter.ISO_LOCAL_DATE);
                    if ("Today".equals(timeFilter)) {
                        return createdDate.isEqual(today);
                    } else if ("This Week".equals(timeFilter)) {
                        return !createdDate.isBefore(today.minusDays(7));
                    } else if ("This Month".equals(timeFilter)) {
                        return !createdDate.isBefore(today.minusDays(30));
                    }
                    return true;
                } catch (Exception e) {
                    return true;
                }
            }).collect(Collectors.toList());
        }

        List<Submission> allSubmissions = submissionRepository.findAll();
        long totalClasses = classInfoRepository.count();

        List<Material> materials;
        if (batchFilter != null && !batchFilter.isEmpty() && !batchFilter.equals("All Batches")) {
            materials = materialRepository.findByBatch(batchFilter);
        } else {
            materials = materialRepository.findAll();
        }

        String normalizedRole = role == null ? "learner" : role.trim().toLowerCase();
        if ("admin".equals(normalizedRole)) {
            return buildAdminDashboard(assessments, allSubmissions, totalClasses);
        } else if ("teacher".equals(normalizedRole)) {
            return buildTeacherDashboard(assessments, allSubmissions, totalClasses, userId);
        } else {
            return buildLearnerDashboard(assessments, allSubmissions, materials, userId);
        }
    }

    private DashboardResponse buildAdminDashboard(
            List<Assessment> assessments,
            List<Submission> submissions,
            long totalClasses) {

        List<User> allUsers = jpaUserRepository.findAll();
        long totalLearners = allUsers.stream().filter(u -> "learner".equalsIgnoreCase(u.getRole())).count();
        long totalTeachers = allUsers.stream().filter(u -> "teacher".equalsIgnoreCase(u.getRole())).count();
        long totalCourses = courseRepository.count();
        long publishedAssessments = assessments.stream().filter(a -> "published".equalsIgnoreCase(a.getStatus())).count();
        long upcomingEvents = eventRepository.findAll().stream().filter(e -> "published".equalsIgnoreCase(e.getStatus())).count();

        List<CardData> cards = new ArrayList<>();
        cards.add(new CardData("Total Learners", totalLearners, totalTeachers + " Teachers", "up"));
        cards.add(new CardData("Total Courses", totalCourses, totalClasses + " Scheduled Classes", "up"));
        cards.add(new CardData("Total Assessments", assessments.size(), publishedAssessments + " Published", "neutral"));
        cards.add(new CardData("Submissions", submissions.size(), upcomingEvents + " Live Events", "up"));

        List<ActivityData> activity = buildSubmissionActivity(submissions, "submitted assessment");
        return new DashboardResponse(cards, activity);
    }

    private DashboardResponse buildTeacherDashboard(
            List<Assessment> assessments,
            List<Submission> submissions,
            long totalClasses,
            String userId) {

        List<Course> assignedCourses = (userId != null && !userId.isEmpty())
                ? courseRepository.findByTeacherId(userId)
                : courseRepository.findAll();

        long enrolledInMyCourses = 0;
        for (Course c : assignedCourses) {
            enrolledInMyCourses += enrollmentRepository.countByCourseId(c.getId());
        }
        long totalLearners = jpaUserRepository.findAll().stream()
                .filter(u -> "learner".equalsIgnoreCase(u.getRole()))
                .count();
        long activeStudents = enrolledInMyCourses > 0 ? enrolledInMyCourses : totalLearners;

        long activeAssessments = assessments.stream().filter(a -> "published".equalsIgnoreCase(a.getStatus())).count();
        long gradedCount = submissions.stream().filter(s -> "marked".equalsIgnoreCase(s.getStatus())).count();
        long pendingCount = submissions.stream().filter(s -> "submitted".equalsIgnoreCase(s.getStatus())).count();

        List<CardData> cards = new ArrayList<>();
        cards.add(new CardData("Assigned Courses", assignedCourses.size(), totalClasses + " Active Classes", "up"));
        cards.add(new CardData("Total Students", activeStudents, totalLearners + " Total Learners", "up"));
        cards.add(new CardData("Active Assessments", activeAssessments, assessments.size() + " Total", "neutral"));
        cards.add(new CardData("Submissions Graded", gradedCount + "/" + (gradedCount + pendingCount), pendingCount + " Pending", "up"));

        List<ActivityData> activity = buildSubmissionActivity(submissions, "submitted assessment");
        return new DashboardResponse(cards, activity);
    }

    private DashboardResponse buildLearnerDashboard(
            List<Assessment> assessments,
            List<Submission> allSubmissions,
            List<Material> materials,
            String userId) {

        Optional<User> learnerOpt = (userId != null && !userId.isEmpty())
                ? jpaUserRepository.findById(userId)
                : Optional.empty();
        String learnerBatch = learnerOpt.map(User::getBatch).orElse(null);

        List<Submission> mySubmissions = new ArrayList<>();
        for (Submission s : allSubmissions) {
            if (userId != null && userId.equals(s.getLearnerId())) {
                mySubmissions.add(s);
            }
        }

        List<String> submittedIds = mySubmissions.stream()
                .map(Submission::getAssessmentId)
                .collect(Collectors.toList());

        long pendingAssessments = assessments.stream()
                .filter(a -> "published".equalsIgnoreCase(a.getStatus()))
                .filter(a -> !submittedIds.contains(a.getId()))
                .filter(a -> isAssessmentAssignedToLearner(a, userId, learnerBatch))
                .count();

        long gradedCount = mySubmissions.stream()
                .filter(s -> "marked".equalsIgnoreCase(s.getStatus()))
                .count();

        List<CourseEnrollment> myEnrollments = (userId != null && !userId.isEmpty())
                ? enrollmentRepository.findByLearnerId(userId)
                : new ArrayList<>();

        long myClasses = 0;
        for (ClassInfo c : classInfoRepository.findAll()) {
            if (learnerBatch == null || learnerBatch.isEmpty() || learnerBatch.equalsIgnoreCase(c.getBatch())) {
                myClasses++;
            }
        }

        List<CardData> cards = new ArrayList<>();
        cards.add(new CardData("Enrolled Courses", myEnrollments.size(), myClasses + " Scheduled Classes", "neutral"));
        cards.add(new CardData("Pending Assessments", pendingAssessments, "Check deadlines", pendingAssessments > 0 ? "down" : "neutral"));
        cards.add(new CardData("Submitted Assessments", mySubmissions.size(), gradedCount + " Evaluated", "up"));
        cards.add(new CardData("Course Materials", materials.size(), "Reference guides", "up"));

        List<ActivityData> activity = new ArrayList<>();
        for (Submission s : mySubmissions) {
            String status = "marked".equalsIgnoreCase(s.getStatus())
                    ? "Score: " + s.getMarksObtained() + "/" + s.getTotalMarks()
                    : "Evaluation Pending";
            activity.add(new ActivityData(
                    s.getId(),
                    "You submitted assessment",
                    s.getAssessmentTitle(),
                    status,
                    formatDate(s.getSubmittedAt())
            ));
        }

        return new DashboardResponse(cards, activity);
    }

    private boolean isAssessmentAssignedToLearner(Assessment a, String userId, String learnerBatch) {
        if (a.getAssignedTo() != null && !a.getAssignedTo().isEmpty()) {
            if (userId != null && a.getAssignedTo().contains(userId)) return true;
        }
        if (learnerBatch != null && !learnerBatch.isEmpty()) {
            if (learnerBatch.equalsIgnoreCase(a.getBatch())) return true;
            if (a.getBatches() != null && a.getBatches().contains(learnerBatch)) return true;
            if ((a.getBatch() == null || a.getBatch().isEmpty())
                    && (a.getBatches() == null || a.getBatches().isEmpty())) {
                return true;
            }
            return false;
        }
        return true;
    }

    private List<ActivityData> buildSubmissionActivity(List<Submission> submissions, String verb) {
        List<ActivityData> activity = new ArrayList<>();
        for (Submission s : submissions) {
            activity.add(new ActivityData(
                    s.getId(),
                    s.getLearnerName() + " " + verb,
                    s.getAssessmentTitle(),
                    "marked".equalsIgnoreCase(s.getStatus()) ? "Graded" : "Submitted",
                    formatDate(s.getSubmittedAt())
            ));
        }
        return activity;
    }

    private String formatDate(String isoDate) {
        try {
            if (isoDate != null && isoDate.contains("T")) {
                OffsetDateTime odt = OffsetDateTime.parse(isoDate);
                return odt.toLocalDate().format(DateTimeFormatter.ofPattern("M/d/yyyy"));
            }
        } catch (Exception ignored) {
        }
        return isoDate != null ? isoDate : "";
    }
}
