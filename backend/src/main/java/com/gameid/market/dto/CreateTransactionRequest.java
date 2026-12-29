package com.gameid.market.dto;
import lombok.*;
import java.math.BigDecimal;

@Data @NoArgsConstructor @AllArgsConstructor
public class CreateTransactionRequest {
    private String gameName;
    private String gameIdData;
    private BigDecimal price;
    private Long buyerId;
}