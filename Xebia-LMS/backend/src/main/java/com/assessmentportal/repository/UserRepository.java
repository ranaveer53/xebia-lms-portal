package com.assessmentportal.repository;

import com.assessmentportal.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository("mongoUserRepository")
public interface UserRepository extends JpaRepository<User, String> {
    Optional<User> findByEmailAndRole(String email, String role);
    Optional<User> findByEmail(String email);
}
