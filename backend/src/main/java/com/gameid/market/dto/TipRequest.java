package com.gameid.market.dto;
import lombok.*;
import java.math.BigDecimal;

@Data @NoArgsConstructor @AllArgsConstructor
public class TipRequest {
    private String sectionId;
    private BigDecimal amount;
}