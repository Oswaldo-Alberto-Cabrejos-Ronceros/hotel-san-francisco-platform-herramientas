package com.hotelsanfrancisco.repository;

import com.hotelsanfrancisco.entity.EjecucionRpaLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EjecucionRpaLogRepository extends JpaRepository<EjecucionRpaLog, Long> {
    List<EjecucionRpaLog> findTop50ByOrderByEjecutadoEnDesc();
}
