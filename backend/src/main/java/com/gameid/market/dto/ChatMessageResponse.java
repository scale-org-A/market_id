package com.gameid.market.dto;
import lombok.*;
import java.time.LocalDateTime;

@Data @Builder
public class ChatMessageResponse {
    private Long id;
    private String sectionId;
    private String senderUsername;
    private String content;
    private String messageType;
    private LocalDateTime sentAt;
}