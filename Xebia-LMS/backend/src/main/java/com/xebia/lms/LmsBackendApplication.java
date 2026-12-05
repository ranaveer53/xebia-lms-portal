package com.xebia.lms;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication(scanBasePackages = {"com.xebia.lms", "com.assessmentportal"})
@EnableJpaRepositories(basePackages = {"com.xebia.lms.repository", "com.assessmentportal.repository"})
@EntityScan(basePackages = {"com.xebia.lms.model", "com.assessmentportal.model"})
public class LmsBackendApplication {
    public static void main(String[] args) {
        SpringApplication.run(LmsBackendApplication.class, args);
    }
}
