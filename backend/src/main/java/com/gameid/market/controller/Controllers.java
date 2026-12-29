package com.gameid.market.controller;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.gameid.market.dto.*;
import com.gameid.market.entity.User;
import com.gameid.market.repository.*;
import com.gameid.market.service.*;

import java.util.List;

// ── Auth Controller ──────────────────────────────────────────────────────────

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@RequestBody RegisterRequest req) {
        AuthResponse resp = authService.register(req);
        return ResponseEntity.ok(ApiResponse.ok("สมัครสมาชิกสำเร็จ", resp));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@RequestBody LoginRequest req) {
        AuthResponse resp = authService.login(req);
        return ResponseEntity.ok(ApiResponse.ok("เข้าสู่ระบบสำเร็จ", resp));
    }
}

// ── Transaction Controller ───────────────────────────────────────────────────

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
class TransactionController {

    private final TransactionService txService;

    @PostMapping
    @PreAuthorize("hasRole('SELLER')")
    public ResponseEntity<ApiResponse<TransactionResponse>> create(
            @RequestBody CreateTransactionRequest req,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("สร้าง Section สำเร็จ", txService.createTransaction(req, user.getUsername())));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<TransactionResponse>>> myTransactions(
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("OK", txService.getMyTransactions(user.getUsername())));
    }

    @GetMapping("/{sectionId}")
    public ResponseEntity<ApiResponse<TransactionResponse>> getOne(
            @PathVariable String sectionId,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("OK", txService.getTransaction(sectionId, user.getUsername())));
    }

    @PostMapping("/{sectionId}/join")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<ApiResponse<TransactionResponse>> join(
            @PathVariable String sectionId,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("เข้าร่วมสำเร็จ", txService.joinAsBuyer(sectionId, user.getUsername())));
    }

    @PostMapping("/{sectionId}/pay-fee")
    public ResponseEntity<ApiResponse<TransactionResponse>> payFee(
            @PathVariable String sectionId,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("ชำระค่าบริการสำเร็จ", txService.payServiceFee(sectionId, user.getUsername())));
    }

    @PostMapping("/{sectionId}/upload-slip")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<ApiResponse<TransactionResponse>> uploadSlip(
            @PathVariable String sectionId,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserDetails user) throws Exception {
        return ResponseEntity.ok(ApiResponse.ok("อัปโหลดสลิปสำเร็จ", txService.uploadSlip(sectionId, file, user.getUsername())));
    }

    @PostMapping("/{sectionId}/seller-confirm")
    @PreAuthorize("hasRole('SELLER')")
    public ResponseEntity<ApiResponse<TransactionResponse>> sellerConfirm(
            @PathVariable String sectionId,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("ยืนยันสำเร็จ", txService.sellerConfirm(sectionId, user.getUsername())));
    }

    @PostMapping("/{sectionId}/buyer-confirm")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<ApiResponse<TransactionResponse>> buyerConfirm(
            @PathVariable String sectionId,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("ยืนยันสำเร็จ", txService.buyerConfirm(sectionId, user.getUsername())));
    }

    @PostMapping("/tip")
    public ResponseEntity<ApiResponse<TransactionResponse>> sendTip(
            @RequestBody TipRequest req,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("ส่ง Tip สำเร็จ", txService.sendTip(req, user.getUsername())));
    }
}

// ── Chat Controller ──────────────────────────────────────────────────────────

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
class ChatController {

    private final ChatService chatService;

    @GetMapping("/{sectionId}")
    public ResponseEntity<ApiResponse<List<ChatMessageResponse>>> getHistory(
            @PathVariable String sectionId,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("OK", chatService.getChatHistory(sectionId, user.getUsername())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ChatMessageResponse>> sendMessage(
            @RequestBody ChatMessageRequest req,
            @AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok(ApiResponse.ok("ส่งข้อความสำเร็จ", chatService.sendMessage(req, user.getUsername())));
    }
}

// ── Admin Controller ─────────────────────────────────────────────────────────

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
class AdminController {

    private final TransactionService txService;
    private final TransactionRepository txRepo;
    private final UserRepository userRepo;

    @GetMapping("/transactions")
    public ResponseEntity<ApiResponse<List<TransactionResponse>>> allTransactions() {
        List<TransactionResponse> list = txRepo.findAll()
                .stream().map(TransactionResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok("OK", list));
    }

    @PostMapping("/override")
    public ResponseEntity<ApiResponse<TransactionResponse>> override(
            @RequestBody AdminOverrideRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Override สำเร็จ", txService.adminOverride(req)));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<User>>> allUsers() {
        return ResponseEntity.ok(ApiResponse.ok("OK", userRepo.findAll()));
    }

    @PatchMapping("/users/{id}/toggle")
    public ResponseEntity<ApiResponse<String>> toggleUser(@PathVariable Long id) {
        User user = userRepo.findById(id).orElseThrow();
        user.setActive(!user.isActive());
        userRepo.save(user);
        return ResponseEntity.ok(ApiResponse.ok(user.isActive() ? "เปิดใช้งานแล้ว" : "ระงับแล้ว", null));
    }
}

// ── WebSocket Chat Handler ───────────────────────────────────────────────────

@org.springframework.stereotype.Controller
@RequiredArgsConstructor
class ChatWebSocketController {

    private final ChatService chatService;

    @MessageMapping("/chat.send")
    public void sendMessage(@Payload ChatMessageRequest req,
                            @Header("simpUser") java.security.Principal user) {
        if (user != null) {
            chatService.sendMessage(req, user.getName());
        }
    }
}