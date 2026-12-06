package com.agrilink.connaissance.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.agrilink.connaissance.entity.Moderation;

public interface ModerationRepository extends JpaRepository<Moderation, Long> {
}
