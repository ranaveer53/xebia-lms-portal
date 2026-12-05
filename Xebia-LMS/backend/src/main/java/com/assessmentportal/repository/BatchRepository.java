package com.assessmentportal.repository;

import com.assessmentportal.model.Batch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BatchRepository extends JpaRepository<Batch, String> {
    Optional<Batch> findByBatchName(String batchName);
    Optional<Batch> findByBatchNameIgnoreCase(String batchName);
}
