package com.gameid.market.dto;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import com.gameid.market.entity.Transaction;

@Data @Builder
public class TransactionResponse {
    private Long id;
    private String sectionId;
    private String sellerUsername;
    private String buyerUsername;
    private String gameName;
    private BigDecimal price;
    private BigDecimal serviceFee;
    private BigDecimal tipAmount;
    private String status;
    private String slipStatus;
    private boolean buyerConfirmed;
    private boolean sellerConfirmed;
    private boolean adminOverride;
    private String adminNote;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;
    private LocalDateTime deleteAt;

    public static TransactionResponse from(Transaction t) {
        return TransactionResponse.builder()
                .id(t.getId())
                .sectionId(t.getSectionId())
                .sellerUsername(t.getSeller() != null ? t.getSeller().getUsername() : null)
                .buyerUsername(t.getBuyer() != null ? t.getBuyer().getUsername() : null)
                .gameName(t.getGameName())
                .price(t.getPrice())
                .serviceFee(t.getServiceFee())
                .tipAmount(t.getTipAmount())
                .status(t.getStatus().name())
                .slipStatus(t.getSlipStatus() != null ? t.getSlipStatus().name() : null)
                .buyerConfirmed(t.isBuyerConfirmed())
                .sellerConfirmed(t.isSellerConfirmed())
                .adminOverride(t.isAdminOverride())
                .adminNote(t.getAdminNote())
                .createdAt(t.getCreatedAt())
                .completedAt(t.getCompletedAt())
                .deleteAt(t.getDeleteAt())
                .build();
    }
}