package com.xebia.lms.loader;

import com.xebia.lms.model.*;
import com.xebia.lms.model.Module;
import com.xebia.lms.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Arrays;

@Component
@Order(1)
public class DataLoader implements CommandLineRunner {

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
    private UserRepository userRepository;

    @Autowired
    private CourseEnrollmentRepository enrollmentRepository;

    @Autowired
    private SystemSettingRepository systemSettingRepository;

    @Autowired
    private RolePermissionRepository rolePermissionRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private com.assessmentportal.repository.UserRepository apUserRepository;

    @Override
    public void run(String... args) throws Exception {
        seedUsers();
        if (categoryRepository.count() == 0) {
            seedDatabase();
        }
        seedSettingsAndPermissions();
    }

    private void ensureUser(String id, String name, String email, String username, String rawPassword, String role, String batch, String rollNumber, String avatar) {
        if (userRepository.findByEmail(email).isEmpty()) {
            User user = User.builder()
                    .id(id)
                    .learnerName(name)
                    .email(email)
                    .username(username)
                    .password(passwordEncoder.encode(rawPassword))
                    .role(role)
                    .status("ACTIVE")
                    .tenantId("xebia-enterprise")
                    .batchId(batch != null && !batch.isEmpty() ? "batch-" + batch.replace("Batch ", "").toLowerCase() : "default-batch")
                    .batch(batch != null ? batch : "")
                    .rollNumber(rollNumber != null ? rollNumber : "")
                    .avatar(avatar != null ? avatar : "")
                    .forcePasswordReset(false)
                    .createdAt(Instant.now().toString())
                    .build();
            userRepository.save(user);
        }

        if (!apUserRepository.existsById(id)) {
            apUserRepository.save(new com.assessmentportal.model.User(
                    id, name, email, role, avatar != null ? avatar : "",
                    passwordEncoder.encode(rawPassword), batch != null ? batch : "", rollNumber != null ? rollNumber : ""
            ));
        }
    }

    private void seedUsers() {
        ensureUser("u-admin", "Enterprise Admin", "admin@xebia.com", "admin", "admin123", "admin", "", "", "");
        ensureUser("u-teacher", "Xebia Instructor", "teacher@xebia.com", "teacher", "teacher123", "teacher", "Batch A", "", "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face");
        ensureUser("u-learner", "Xebia Consultant", "learner@xebia.com", "learner", "learner123", "learner", "Batch A", "XEB001", "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=face");
    }

    private void seedSettingsAndPermissions() {
        if (systemSettingRepository.count() == 0) {
            systemSettingRepository.saveAll(Arrays.asList(
                    new SystemSetting("tenantName", "Xebia Academy Enterprise"),
                    new SystemSetting("themeAccent", "primary"),
                    new SystemSetting("supportEmail", "academy-support@xebia.com")
            ));
        }

        if (rolePermissionRepository.count() == 0) {
            rolePermissionRepository.saveAll(Arrays.asList(
                    new RolePermission("ADMIN", "[\"read:courses\",\"write:courses\",\"delete:courses\",\"manage:users\",\"view:analytics\",\"publish:content\"]"),
                    new RolePermission("TEACHER", "[\"read:courses\",\"write:courses\",\"view:analytics\",\"publish:content\"]"),
                    new RolePermission("LEARNER", "[\"read:courses\"]")
            ));
        }
    }

    private void seedDatabase() {
        System.out.println("Seeding initial data into LMS H2 database...");

        Category catCloud = Category.builder()
                .id("cat-cloud")
                .name("Cloud Engineering & DevOps")
                .slug("cloud-engineering-devops")
                .description("Master modern cloud infrastructures, continuous integration, Docker, Kubernetes, and AWS deployment strategies.")
                .icon("Cloud")
                .coursesCount(1)
                .build();

        Category catFrontend = Category.builder()
                .id("cat-frontend")
                .name("Frontend Architecture")
                .slug("frontend-architecture")
                .description("Build scalable, accessible, and performant web applications using modern technologies like Next.js, React, and CSS architectures.")
                .icon("Layout")
                .coursesCount(1)
                .build();

        Category catBackend = Category.builder()
                .id("cat-backend")
                .name("Backend & Systems")
                .slug("backend-systems")
                .description("Architect secure and high-throughput backend services using Spring Boot, Java, microservices, and databases.")
                .icon("Database")
                .coursesCount(1)
                .build();

        categoryRepository.saveAll(Arrays.asList(catCloud, catFrontend, catBackend));

        Course courseNext = Course.builder()
                .id("course-nextjs")
                .categoryId("cat-frontend")
                .title("Next.js Production Architecture")
                .slug("nextjs-production-architecture")
                .description("Build robust frontend web portals using App Router, Server Components, advanced state management, and optimized caching layouts.")
                .level("Advanced")
                .duration("14 hours")
                .language("English")
                .thumbnail("https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3")
                .banner("https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1600&auto=format&fit=crop&q=80")
                .seoTitle("Learn Next.js 16 App Router & Core Architecture | Xebia Academy")
                .seoDescription("An enterprise-grade training guide to React Server Components, server actions, route handlers, and deployment architectures with Next.js.")
                .teacherId("u-teacher")
                .teacherName("Xebia Instructor")
                .enrolledCount(1)
                .status("PUBLISHED")
                .build();

        Course courseSpring = Course.builder()
                .id("course-springboot")
                .categoryId("cat-backend")
                .title("Enterprise Backend Architecture with Spring Boot")
                .slug("enterprise-backend-springboot")
                .description("Design reactive REST interfaces, security filters, data persistence layers, and cloud integrations with Java and Spring.")
                .level("Intermediate")
                .duration("18 hours")
                .language("English")
                .thumbnail("https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3")
                .banner("https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1600&auto=format&fit=crop&q=80")
                .seoTitle("Advanced Spring Boot Microservices Training | Xebia")
                .seoDescription("Master spring boot REST API design, JPA caching strategies, security configurations, and dockerized microservice orchestration.")
                .teacherId("u-teacher")
                .teacherName("Xebia Instructor")
                .enrolledCount(1)
                .status("PUBLISHED")
                .build();

        Course courseK8s = Course.builder()
                .id("course-k8s")
                .categoryId("cat-cloud")
                .title("Kubernetes in Production")
                .slug("kubernetes-production")
                .description("Deploy, manage, and scale production-ready microservices workloads using Kubernetes pods, ingress controllers, services, and helm charts.")
                .level("Advanced")
                .duration("20 hours")
                .language("English")
                .thumbnail("https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3")
                .banner("https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=1600&auto=format&fit=crop&q=80")
                .seoTitle("Production Kubernetes & Service Mesh Deployments | Xebia")
                .seoDescription("Complete pipeline orchestration setup using helm, deployment controllers, network security rules, and Prometheus telemetry.")
                .teacherId("u-teacher")
                .teacherName("Xebia Instructor")
                .enrolledCount(0)
                .status("PUBLISHED")
                .build();

        courseRepository.saveAll(Arrays.asList(courseNext, courseSpring, courseK8s));

        if (enrollmentRepository.count() == 0) {
            enrollmentRepository.saveAll(Arrays.asList(
                    CourseEnrollment.builder()
                            .id("enr-next-u-learner")
                            .courseId("course-nextjs")
                            .learnerId("u-learner")
                            .learnerEmail("learner@xebia.com")
                            .learnerName("Xebia Consultant")
                            .enrolledAt(Instant.now().toString())
                            .progressPercentage(0)
                            .completedLessons(0)
                            .totalLessons(3)
                            .build(),
                    CourseEnrollment.builder()
                            .id("enr-spring-u-learner")
                            .courseId("course-springboot")
                            .learnerId("u-learner")
                            .learnerEmail("learner@xebia.com")
                            .learnerName("Xebia Consultant")
                            .enrolledAt(Instant.now().toString())
                            .progressPercentage(0)
                            .completedLessons(0)
                            .totalLessons(1)
                            .build()
            ));
        }

        Module modNext1 = Module.builder().id("mod-next-1").courseId("course-nextjs").title("Introduction & File-Based Routing").order(1).build();
        Module modNext2 = Module.builder().id("mod-next-2").courseId("course-nextjs").title("RSC (React Server Components) & Data Fetching").order(2).build();
        Module modSpring1 = Module.builder().id("mod-spring-1").courseId("course-springboot").title("Spring Ecosystem & Dependency Injection").order(1).build();
        Module modSpring2 = Module.builder().id("mod-spring-2").courseId("course-springboot").title("Persistence, JPA, and Database Connections").order(2).build();
        Module modK8s1 = Module.builder().id("mod-k8s-1").courseId("course-k8s").title("Container Orchestration & Core Concepts").order(1).build();

        moduleRepository.saveAll(Arrays.asList(modNext1, modNext2, modSpring1, modSpring2, modK8s1));

        Submodule subNext11 = Submodule.builder().id("submod-next-1-1").moduleId("mod-next-1").title("App Router Directory Structure").slug("app-router-directory").order(1).duration("25 min").build();
        Submodule subNext12 = Submodule.builder().id("submod-next-1-2").moduleId("mod-next-1").title("Dynamic Routing & Nested Layouts").slug("dynamic-routing-layouts").order(2).duration("30 min").build();
        Submodule subNext21 = Submodule.builder().id("submod-next-2-1").moduleId("mod-next-2").title("Server vs. Client Components").slug("server-client-components").order(1).duration("45 min").build();
        Submodule subSpring11 = Submodule.builder().id("submod-spring-1-1").moduleId("mod-spring-1").title("Spring Core & ApplicationContext Setup").slug("spring-context-setup").order(1).duration("35 min").build();
        Submodule subK8s11 = Submodule.builder().id("submod-k8s-1-1").moduleId("mod-k8s-1").title("Pods, ReplicaSets, and Deployments").slug("pods-replicasets-deployments").order(1).duration("40 min").build();

        submoduleRepository.saveAll(Arrays.asList(subNext11, subNext12, subNext21, subSpring11, subK8s11));

        Content contN11 = Content.builder()
                .id("cont-n1-1")
                .submoduleId("submod-next-1-1")
                .title("Understanding Next.js App Router Structure")
                .type("heading")
                .body("{\"text\":\"Introduction to Next.js Folders\",\"level\":2}")
                .order(1)
                .build();

        Content contN12 = Content.builder()
                .id("cont-n1-2")
                .submoduleId("submod-next-1-1")
                .title("Intro Text Block")
                .type("text")
                .body("{\"text\":\"Next.js App Router uses a file-system based router where folders are used to define routes.\\n\\nEach folder represents a route segment that maps to a URL segment. To create a public route, you must include a `page.js` file inside the segment folder.\"}")
                .order(2)
                .build();

        Content contN13 = Content.builder()
                .id("cont-n1-3")
                .submoduleId("submod-next-1-1")
                .title("Architecture Visual Callout")
                .type("callout")
                .body("{\"title\":\"Architecture Tip\",\"text\":\"Keep page.js files lean. Extract complex business logic and state hooks to dedicated subfolders like `/components` or hooks to maintain modularity.\",\"variant\":\"tip\"}")
                .order(3)
                .build();

        Content contN14 = Content.builder()
                .id("cont-n1-4")
                .submoduleId("submod-next-1-1")
                .title("Basic Page Boilerplate")
                .type("code")
                .body("{\"code\":\"// src/app/dashboard/page.js\\nexport default function DashboardPage() {\\n  return (\\n    <div className=\\\"p-6 bg-white rounded-lg shadow-sm border border-border\\\">\\n      <h1 className=\\\"text-2xl font-bold text-primary\\\">Dashboard</h1>\\n      <p className=\\\"mt-2 text-foreground\\\">Welcome to the LMS Learner dashboard!</p>\\n    </div>\\n  );\\n}\",\"language\":\"javascript\"}")
                .order(4)
                .build();

        Content contN15 = Content.builder()
                .id("cont-n1-5")
                .submoduleId("submod-next-1-1")
                .title("Next.js Routing File Roles")
                .type("table")
                .body("{\"headers\":[\"File name\",\"Purpose\",\"Component Type\"],\"rows\":[[\"page.js\",\"Unique UI of a route and makes path publicly accessible\",\"Server/Client\"],[\"layout.js\",\"Shared UI for a segment and its children. Persists state on navigation\",\"Server Only by default\"],[\"loading.js\",\"Shared Loading UI built on Suspense boundaries\",\"Server Component\"],[\"error.js\",\"Shared Error boundary UI catches client/server exceptions\",\"Client Component\"]]}")
                .order(5)
                .build();

        Content contN16 = Content.builder()
                .id("cont-n1-6")
                .submoduleId("submod-next-1-1")
                .title("Course Overview Video")
                .type("video")
                .body("{\"url\":\"https://www.w3schools.com/html/mov_bbb.mp4\",\"caption\":\"Introduction to routing and component trees.\"}")
                .order(6)
                .build();

        Content contN17 = Content.builder()
                .id("cont-n1-7")
                .submoduleId("submod-next-1-1")
                .title("Visual Component Structure")
                .type("image")
                .body("{\"url\":\"https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=60\",\"caption\":\"Fig 1: Dynamic nested route layouts nested inside the root App layout.\"}")
                .order(7)
                .build();

        Content contN21 = Content.builder()
                .id("cont-n2-1")
                .submoduleId("submod-next-1-2")
                .title("Dynamic Segments Setup")
                .type("heading")
                .body("{\"text\":\"Handling Dynamic Segments\",\"level\":2}")
                .order(1)
                .build();

        Content contN22 = Content.builder()
                .id("cont-n2-2")
                .submoduleId("submod-next-1-2")
                .title("Dynamic Segment Explainer")
                .type("text")
                .body("{\"text\":\"When you do not know the exact segment names ahead of time and want to create routes from dynamic data (like courses slugs), you can use Dynamic Segments. Wrap a folder's name in square brackets: `[slug]` or `[id]`.\"}")
                .order(2)
                .build();

        Content contN23 = Content.builder()
                .id("cont-n2-3")
                .submoduleId("submod-next-1-2")
                .title("Dynamic Route Code Example")
                .type("code")
                .body("{\"code\":\"// src/app/courses/[slug]/page.js\\nexport default async function CourseDetailPage({ params }) {\\n  const { slug } = await params;\\n  return (\\n    <div className=\\\"p-8\\\">\\n      <h1 className=\\\"text-xl font-bold\\\">Course slug: {slug}</h1>\\n    </div>\\n  );\\n}\",\"language\":\"javascript\"}")
                .order(3)
                .build();

        Content contN31 = Content.builder()
                .id("cont-n3-1")
                .submoduleId("submod-next-2-1")
                .title("Server vs Client Components")
                .type("heading")
                .body("{\"text\":\"React Server Components (RSC) vs Client Components\",\"level\":2}")
                .order(1)
                .build();

        Content contN32 = Content.builder()
                .id("cont-n3-2")
                .submoduleId("submod-next-2-1")
                .title("Comp Types Detail")
                .type("text")
                .body("{\"text\":\"By default, Next.js uses React Server Components. This allows components to render on the server, resulting in faster initial page loads and reduced client bundle sizes.\\n\\nTo opt-in to Client Components, add the `'use client'` directive at the very top of your file, before any imports.\"}")
                .order(2)
                .build();

        Content contN33 = Content.builder()
                .id("cont-n3-3")
                .submoduleId("submod-next-2-1")
                .title("RSC Warning Callout")
                .type("callout")
                .body("{\"title\":\"RSC Restriction\",\"text\":\"You cannot import React hooks like useState, useEffect, or useContext inside Server Components. Always place stateful interactions inside Client Components.\",\"variant\":\"warning\"}")
                .order(3)
                .build();

        Content contS11 = Content.builder()
                .id("cont-s1-1")
                .submoduleId("submod-spring-1-1")
                .title("Spring Core & ApplicationContext")
                .type("heading")
                .body("{\"text\":\"Inversion of Control & Spring Beans\",\"level\":2}")
                .order(1)
                .build();

        Content contS12 = Content.builder()
                .id("cont-s1-2")
                .submoduleId("submod-spring-1-1")
                .title("Spring Bean Lifecycle")
                .type("text")
                .body("{\"text\":\"Spring Boot manages bean lifecycles through the ApplicationContext container, resolving dependencies via constructor injection.\"}")
                .order(2)
                .build();

        Content contK11 = Content.builder()
                .id("cont-k1-1")
                .submoduleId("submod-k8s-1-1")
                .title("Pods, ReplicaSets & Deployments")
                .type("heading")
                .body("{\"text\":\"Kubernetes Workload Primitives\",\"level\":2}")
                .order(1)
                .build();

        contentRepository.saveAll(Arrays.asList(
                contN11, contN12, contN13, contN14, contN15, contN16, contN17,
                contN21, contN22, contN23,
                contN31, contN32, contN33,
                contS11, contS12, contK11
        ));

        auditLogRepository.save(AuditLog.builder()
                .id("audit-init-1")
                .action("SYSTEM_INIT")
                .details("Initialized Xebia Enterprise LMS database with courses, modules, users, and permissions.")
                .actorEmail("admin@xebia.com")
                .actorRole("admin")
                .createdAt(Instant.now().toString())
                .build());

        System.out.println("LMS database seeding completed successfully!");
    }
}
