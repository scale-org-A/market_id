package com.gameid.market.dto;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class ChatMessageRequest {
    private String sectionId;
    private String content;
    private String messageType;
}