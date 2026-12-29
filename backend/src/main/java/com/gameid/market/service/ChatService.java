package com.gameid.market.service;

import com.gameid.market.dto.*;
import com.gameid.market.entity.*;
import com.gameid.market.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatMessageRepository chatRepo;
    private final UserRepository userRepo;
    private final TransactionRepository txRepo;
    private final SimpMessagingTemplate messaging;

    @Transactional
    public ChatMessageResponse sendMessage(ChatMessageRequest req, String senderUsername) {
        User sender = userRepo.findByUsername(senderUsername)
                .orElseThrow(() -> new RuntimeException("ไม่พบผู้ใช้"));

        // ตรวจสอบว่า user อยู่ใน section นี้จริง
        Transaction tx = txRepo.findBySectionId(req.getSectionId())
                .orElseThrow(() -> new RuntimeException("ไม่พบ Section"));

        boolean isBuyer = tx.getBuyer() != null && tx.getBuyer().getId().equals(sender.getId());
        boolean isSeller = tx.getSeller().getId().equals(sender.getId());
        if (!isBuyer && !isSeller && sender.getRole() != User.Role.ADMIN)
            throw new RuntimeException("คุณไม่ได้อยู่ใน Section นี้");

        ChatMessage.MessageType type;
        try {
            type = ChatMessage.MessageType.valueOf(req.getMessageType() != null ? req.getMessageType() : "TEXT");
        } catch (Exception e) {
            type = ChatMessage.MessageType.TEXT;
        }

        ChatMessage msg = ChatMessage.builder()
                .sectionId(req.getSectionId())
                .sender(sender)
                .content(req.getContent())
                .messageType(type)
                .build();
        chatRepo.save(msg);

        ChatMessageResponse resp = ChatMessageResponse.builder()
                .id(msg.getId())
                .sectionId(msg.getSectionId())
                .senderUsername(sender.getUsername())
                .content(msg.getContent())
                .messageType(msg.getMessageType().name())
                .sentAt(msg.getSentAt())
                .build();

        // Broadcast ไป WebSocket
        messaging.convertAndSend("/topic/chat/" + req.getSectionId(), resp);
        return resp;
    }

    public List<ChatMessageResponse> getChatHistory(String sectionId, String username) {
        return chatRepo.findBySectionIdOrderBySentAtAsc(sectionId)
                .stream()
                .map(msg -> ChatMessageResponse.builder()
                        .id(msg.getId())
                        .sectionId(msg.getSectionId())
                        .senderUsername(msg.getSender() != null ? msg.getSender().getUsername() : "SYSTEM")
                        .content(msg.getContent())
                        .messageType(msg.getMessageType().name())
                        .sentAt(msg.getSentAt())
                        .build())
                .toList();
    }
}