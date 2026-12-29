package com.gameid.market.service;

import com.gameid.market.dto.*;
import com.gameid.market.entity.*;
import com.gameid.market.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepo;
    private final UserRepository userRepo;
    private final ChatMessageRepository chatRepo;
    private final SlipVerificationService slipService;
    private final SimpMessagingTemplate messaging;

    @Value("${app.service.fee}")
    private BigDecimal serviceFee;

    @Value("${app.data.retention-days}")
    private int retentionDays;

    @Value("${file.upload-dir}")
    private String uploadDir;

    // ── สร้าง Transaction ใหม่ (Seller) ─────────────────────────────────────

    @Transactional
    public TransactionResponse createTransaction(CreateTransactionRequest req, String sellerUsername) {
        User seller = userRepo.findByUsername(sellerUsername)
                .orElseThrow(() -> new RuntimeException("ไม่พบผู้ขาย"));

        if (seller.getRole() != User.Role.SELLER)
            throw new RuntimeException("เฉพาะผู้ขายเท่านั้น");

        String sectionId = generateSectionId();

        Transaction tx = Transaction.builder()
                .sectionId(sectionId)
                .seller(seller)
                .gameName(req.getGameName())
                .gameIdData(req.getGameIdData())
                .price(req.getPrice())
                .serviceFee(serviceFee)
                .status(Transaction.TransactionStatus.WAITING_FEE)
                .build();

        if (req.getBuyerId() != null) {
            User buyer = userRepo.findById(req.getBuyerId())
                    .orElseThrow(() -> new RuntimeException("ไม่พบผู้ซื้อ"));
            tx.setBuyer(buyer);
        }

        transactionRepo.save(tx);
        sendSystemMessage(sectionId, "สร้าง Section [" + sectionId + "] สำเร็จ กรุณาชำระค่าบริการ " + serviceFee + " บาทก่อนเริ่มการซื้อขาย");
        return TransactionResponse.from(tx);
    }

    // ── ชำระค่าบริการ ────────────────────────────────────────────────────────

    @Transactional
    public TransactionResponse payServiceFee(String sectionId, String payerUsername) {
        Transaction tx = getTransaction(sectionId);
        User payer = userRepo.findByUsername(payerUsername)
                .orElseThrow(() -> new RuntimeException("ไม่พบผู้ใช้"));

        if (tx.getStatus() != Transaction.TransactionStatus.WAITING_FEE)
            throw new RuntimeException("ไม่สามารถชำระค่าบริการซ้ำได้");

        if (payer.getBalance().compareTo(serviceFee) < 0)
            throw new RuntimeException("ยอดเงินในกระเป๋าไม่พอ กรุณาเติมเงินก่อน");

        payer.setBalance(payer.getBalance().subtract(serviceFee));
        userRepo.save(payer);

        String role = payer.getId().equals(tx.getSeller().getId()) ? "SELLER" : "BUYER";
        tx.setFeePaidBy(role);
        tx.setStatus(Transaction.TransactionStatus.FEE_PAID);
        transactionRepo.save(tx);

        sendSystemMessage(sectionId, "ชำระค่าบริการเรียบร้อย Section เปิดใช้งานแล้ว รอผู้ซื้อโอนเงินค่าสินค้า " + tx.getPrice() + " บาท");
        notifyTransaction(sectionId, TransactionResponse.from(tx));
        return TransactionResponse.from(tx);
    }

    // ── ผู้ซื้อ Set Buyer ────────────────────────────────────────────────────

    @Transactional
    public TransactionResponse joinAsBuyer(String sectionId, String buyerUsername) {
        Transaction tx = getTransaction(sectionId);
        User buyer = userRepo.findByUsername(buyerUsername)
                .orElseThrow(() -> new RuntimeException("ไม่พบผู้ใช้"));

        if (buyer.getRole() != User.Role.BUYER)
            throw new RuntimeException("เฉพาะผู้ซื้อเท่านั้น");
        if (tx.getBuyer() != null)
            throw new RuntimeException("มีผู้ซื้อในห้องนี้แล้ว");

        tx.setBuyer(buyer);
        transactionRepo.save(tx);
        sendSystemMessage(sectionId, buyer.getUsername() + " เข้าร่วมในฐานะผู้ซื้อ");
        notifyTransaction(sectionId, TransactionResponse.from(tx));
        return TransactionResponse.from(tx);
    }

    // ── อัปโหลดสลิป (Buyer) ─────────────────────────────────────────────────

    @Transactional
    public TransactionResponse uploadSlip(String sectionId, MultipartFile file, String buyerUsername) throws Exception {
        Transaction tx = getTransaction(sectionId);

        if (tx.getStatus() != Transaction.TransactionStatus.FEE_PAID)
            throw new RuntimeException("ยังไม่เปิดรับสลิป Section ต้องชำระค่าบริการก่อน");

        // บันทึกไฟล์
        Path uploadPath = Paths.get(uploadDir, sectionId);
        Files.createDirectories(uploadPath);
        String filename = UUID.randomUUID() + "_" + file.getOriginalFilename();
        Path filePath = uploadPath.resolve(filename);
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        tx.setSlipImagePath(filePath.toString());
        tx.setSlipStatus(Transaction.SlipStatus.PENDING);
        tx.setStatus(Transaction.TransactionStatus.SLIP_UPLOADED);
        transactionRepo.save(tx);

        sendSystemMessage(sectionId, "ผู้ซื้ออัปโหลดสลิปแล้ว กำลังตรวจสอบ...");
        notifyTransaction(sectionId, TransactionResponse.from(tx));

        // ตรวจสลิป async
        boolean isReal = slipService.verifySlip(filePath.toString(), tx.getPrice());
        return processSlipResult(sectionId, isReal);
    }

    // ── ประมวลผลสลิป ─────────────────────────────────────────────────────────

    @Transactional
    public TransactionResponse processSlipResult(String sectionId, boolean isReal) {
        Transaction tx = getTransaction(sectionId);

        if (isReal) {
            tx.setSlipStatus(Transaction.SlipStatus.REAL);
            tx.setStatus(Transaction.TransactionStatus.SLIP_VERIFIED);
            transactionRepo.save(tx);
            sendSystemMessage(sectionId, "✅ สลิปผ่านการตรวจสอบ! กรุณารอผู้ขายกดยืนยันรับเงิน");
        } else {
            tx.setSlipStatus(Transaction.SlipStatus.FAKE);
            tx.setStatus(Transaction.TransactionStatus.SLIP_REJECTED);
            transactionRepo.save(tx);
            sendSystemMessage(sectionId, "❌ ตรวจพบสลิปปลอม! กรุณาติดต่อ Admin หรืออัปโหลดสลิปใหม่");
        }

        notifyTransaction(sectionId, TransactionResponse.from(tx));
        return TransactionResponse.from(tx);
    }

    // ── ผู้ขายยืนยันรับเงิน ─────────────────────────────────────────────────

    @Transactional
    public TransactionResponse sellerConfirm(String sectionId, String sellerUsername) {
        Transaction tx = getTransaction(sectionId);

        if (tx.getStatus() != Transaction.TransactionStatus.SLIP_VERIFIED)
            throw new RuntimeException("สลิปยังไม่ผ่านการตรวจสอบ");

        tx.setSellerConfirmed(true);
        tx.setStatus(Transaction.TransactionStatus.SELLER_CONFIRMED);
        transactionRepo.save(tx);

        sendSystemMessage(sectionId, "✅ ผู้ขายยืนยันรับเงินแล้ว รอผู้ซื้อกดยืนยันรับ Game ID");
        notifyTransaction(sectionId, TransactionResponse.from(tx));

        if (tx.isBuyerConfirmed()) checkAndComplete(sectionId);
        return TransactionResponse.from(tx);
    }

    // ── ผู้ซื้อยืนยันรับของ ─────────────────────────────────────────────────

    @Transactional
    public TransactionResponse buyerConfirm(String sectionId, String buyerUsername) {
        Transaction tx = getTransaction(sectionId);

        tx.setBuyerConfirmed(true);
        if (tx.isSellerConfirmed()) {
            tx.setStatus(Transaction.TransactionStatus.BOTH_CONFIRMED);
        }
        transactionRepo.save(tx);

        sendSystemMessage(sectionId, "✅ ผู้ซื้อยืนยันแล้ว");
        notifyTransaction(sectionId, TransactionResponse.from(tx));

        if (tx.isSellerConfirmed()) checkAndComplete(sectionId);
        return TransactionResponse.from(tx);
    }

    // ── Complete: โอนเงิน + ส่ง GameID ──────────────────────────────────────

    @Transactional
    public void checkAndComplete(String sectionId) {
        Transaction tx = getTransaction(sectionId);

        if (!tx.isBuyerConfirmed() || !tx.isSellerConfirmed()) return;

        // โอนเงินให้ผู้ขาย
        User seller = tx.getSeller();
        seller.setBalance(seller.getBalance().add(tx.getPrice()));
        userRepo.save(seller);

        tx.setStatus(Transaction.TransactionStatus.COMPLETED);
        tx.setCompletedAt(LocalDateTime.now());
        tx.setDeleteAt(LocalDateTime.now().plusDays(retentionDays));
        transactionRepo.save(tx);

        // ตั้งเวลาลบ message ด้วย
        chatRepo.findBySectionIdOrderBySentAtAsc(sectionId).forEach(msg -> {
            msg.setDeleteAt(tx.getDeleteAt());
            chatRepo.save(msg);
        });

        sendSystemMessage(sectionId,
                "🎉 การซื้อขายเสร็จสมบูรณ์!\n" +
                "💰 โอนเงิน " + tx.getPrice() + " บาท ให้ผู้ขายแล้ว\n" +
                "🎮 Game ID ส่งให้ผู้ซื้อแล้ว: " + tx.getGameIdData() + "\n" +
                "⏰ ข้อมูลนี้จะถูกลบใน 3 วัน");

        notifyTransaction(sectionId, TransactionResponse.from(tx));
    }

    // ── Tip ──────────────────────────────────────────────────────────────────

    @Transactional
    public TransactionResponse sendTip(TipRequest req, String tipperUsername) {
        Transaction tx = getTransaction(req.getSectionId());
        User tipper = userRepo.findByUsername(tipperUsername)
                .orElseThrow(() -> new RuntimeException("ไม่พบผู้ใช้"));

        if (tx.getStatus() != Transaction.TransactionStatus.COMPLETED)
            throw new RuntimeException("ส่ง Tip ได้หลังการซื้อขายเสร็จเท่านั้น");

        if (tipper.getBalance().compareTo(req.getAmount()) < 0)
            throw new RuntimeException("ยอดเงินไม่พอ");

        tipper.setBalance(tipper.getBalance().subtract(req.getAmount()));
        tx.getSeller().setBalance(tx.getSeller().getBalance().add(req.getAmount()));
        tx.setTipAmount(tx.getTipAmount().add(req.getAmount()));
        userRepo.save(tipper);
        userRepo.save(tx.getSeller());
        transactionRepo.save(tx);

        sendSystemMessage(req.getSectionId(), "💝 " + tipper.getUsername() + " ส่ง Tip " + req.getAmount() + " บาท ให้ผู้ขาย!");
        notifyTransaction(req.getSectionId(), TransactionResponse.from(tx));
        return TransactionResponse.from(tx);
    }

    // ── Admin Override ────────────────────────────────────────────────────────

    @Transactional
    public TransactionResponse adminOverride(AdminOverrideRequest req) {
        Transaction tx = getTransaction(req.getSectionId());
        tx.setAdminOverride(true);
        tx.setAdminNote(req.getNote());
        if (tx.getStatus() == Transaction.TransactionStatus.WAITING_FEE) {
            tx.setStatus(Transaction.TransactionStatus.FEE_PAID);
        }
        transactionRepo.save(tx);
        sendSystemMessage(req.getSectionId(), "🔧 Admin Override: " + req.getNote());
        notifyTransaction(req.getSectionId(), TransactionResponse.from(tx));
        return TransactionResponse.from(tx);
    }

    // ── Scheduled: ลบข้อมูลหมดอายุ ──────────────────────────────────────────

    @Scheduled(cron = "0 0 2 * * *") // ทุกวันตี 2
    @Transactional
    public void cleanupExpiredData() {
        LocalDateTime now = LocalDateTime.now();
        List<Transaction> expired = transactionRepo.findByDeleteAtBefore(now);
        for (Transaction tx : expired) {
            chatRepo.deleteBySectionId(tx.getSectionId());
            transactionRepo.delete(tx);
            log.info("Deleted expired transaction: {}", tx.getSectionId());
        }
        // ลบ chat message หมดอายุแบบตรง
        List<ChatMessage> expiredChats = chatRepo.findByDeleteAtBefore(now);
        chatRepo.deleteAll(expiredChats);
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Transaction getTransaction(String sectionId) {
        return transactionRepo.findBySectionId(sectionId)
                .orElseThrow(() -> new RuntimeException("ไม่พบ Section: " + sectionId));
    }

    private String generateSectionId() {
        return "SEC-" + System.currentTimeMillis() + "-" + (int)(Math.random() * 9000 + 1000);
    }

    private void sendSystemMessage(String sectionId, String content) {
        ChatMessage msg = ChatMessage.builder()
                .sectionId(sectionId)
                .content(content)
                .messageType(ChatMessage.MessageType.SYSTEM)
                .build();
        // ไม่ set sender (system)
        chatRepo.save(msg);
        messaging.convertAndSend("/topic/chat/" + sectionId,
                ChatMessageResponse.builder()
                        .sectionId(sectionId)
                        .senderUsername("SYSTEM")
                        .content(content)
                        .messageType("SYSTEM")
                        .sentAt(msg.getSentAt())
                        .build());
    }

    private void notifyTransaction(String sectionId, TransactionResponse resp) {
        messaging.convertAndSend("/topic/transaction/" + sectionId, resp);
    }

    public List<TransactionResponse> getMyTransactions(String username) {
        User user = userRepo.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("ไม่พบผู้ใช้"));
        return transactionRepo.findAllByUserId(user.getId())
                .stream().map(TransactionResponse::from).toList();
    }

    public TransactionResponse getTransaction(String sectionId, String username) {
        Transaction tx = getTransaction(sectionId);
        return TransactionResponse.from(tx);
    }
}