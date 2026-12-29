package com.gameid.market.dto;
import lombok.*;
import java.math.BigDecimal;

@Data @Builder
public class AuthResponse {
    private String token;
    private String username;
    private String role;
    private BigDecimal balance;
}