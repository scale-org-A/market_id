package com.gameid.market.repository;

import com.gameid.market.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findBySectionIdOrderBySentAtAsc(String sectionId);
    List<ChatMessage> findByDeleteAtBefore(LocalDateTime now);
    void deleteBySectionId(String sectionId);
}