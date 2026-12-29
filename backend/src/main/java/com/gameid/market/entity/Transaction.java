package com.gameid.market.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Section ID ที่ใช้ระบุการซื้อขายแต่ละครั้ง (UUID-like)
    @Column(name = "section_id", unique = true, nullable = false, length = 20)
    private String sectionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buyer_id")
    private User buyer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @Column(name = "game_name", nullable = false, length = 100)
    private String gameName;

    // Game ID ที่ผู้ขายส่งมา (เข้ารหัสไว้)
    @Column(name = "game_id_data", nullable = false, columnDefinition = "TEXT")
    private String gameIdData;

    @Column(name = "price", nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(name = "service_fee", precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal serviceFee = BigDecimal.ONE;

    @Column(name = "tip_amount", precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal tipAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    @Builder.Default
    private TransactionStatus status = TransactionStatus.WAITING_FEE;

    // ใครจ่ายค่าบริการ
    @Column(name = "fee_paid_by", length = 20)
    private String feePaidBy; // BUYER / SELLER

    // สลิปที่ผู้ซื้ออัปโหลด
    @Column(name = "slip_image_path", columnDefinition = "TEXT")
    private String slipImagePath;

    @Enumerated(EnumType.STRING)
    @Column(name = "slip_status", length = 20)
    private SlipStatus slipStatus;

    // ยืนยันของทั้ง 2 ฝ่าย
    @Column(name = "buyer_confirmed")
    @Builder.Default
    private boolean buyerConfirmed = false;

    @Column(name = "seller_confirmed")
    @Builder.Default
    private boolean sellerConfirmed = false;

    // Admin override
    @Column(name = "admin_override")
    @Builder.Default
    private boolean adminOverride = false;

    @Column(name = "admin_note", columnDefinition = "TEXT")
    private String adminNote;

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    // วันที่จะลบ (3 วันหลังเสร็จ)
    @Column(name = "delete_at")
    private LocalDateTime deleteAt;

    public enum TransactionStatus {
        WAITING_FEE,        // รอจ่ายค่าบริการ
        FEE_PAID,           // จ่ายค่าบริการแล้ว รอผู้ซื้อโอนเงิน
        SLIP_UPLOADED,      // ผู้ซื้ออัปโหลดสลิปแล้ว
        SLIP_VERIFIED,      // สลิปผ่านการตรวจ
        SLIP_REJECTED,      // สลิปปลอม
        SELLER_CONFIRMED,   // ผู้ขายกดยืนยันรับเงิน
        BOTH_CONFIRMED,     // ทั้งสองฝ่ายยืนยัน
        COMPLETED,          // เสร็จสิ้น โอนเงิน+ของแล้ว
        DISPUTED,           // มีปัญหา
        CANCELLED           // ยกเลิก
    }

    public enum SlipStatus {
        PENDING, REAL, FAKE
    }
}