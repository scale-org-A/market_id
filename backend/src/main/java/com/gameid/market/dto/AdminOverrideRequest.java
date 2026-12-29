package com.gameid.market.dto;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor
public class AdminOverrideRequest {
    private String sectionId;
    private String note;
}