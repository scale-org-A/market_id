package com.gameid.market.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.nio.file.*;

/**
 * บริการตรวจสอบสลิป
 * Production: ควรเชื่อมต่อ API ธนาคาร หรือ OCR Service
 * Development: Mock ตรวจสอบขนาดไฟล์และ metadata เบื้องต้น
 */
@Slf4j
@Service
public class SlipVerificationService {

    /**
     * ตรวจสอบสลิป
     * @return true = สลิปจริง, false = สลิปปลอม/น่าสงสัย
     */
    public boolean verifySlip(String filePath, BigDecimal expectedAmount) {
        try {
            Path path = Paths.get(filePath);
            if (!Files.exists(path)) {
                log.warn("Slip file not found: {}", filePath);
                return false;
            }

            long fileSize = Files.size(path);
            log.info("Verifying slip: {} size={}bytes amount={}", filePath, fileSize, expectedAmount);

            // ── Basic checks ──────────────────────────────────────────────
            // 1. ไฟล์เล็กเกินไป (< 5KB) น่าสงสัย
            if (fileSize < 5_000) {
                log.warn("Slip too small: {}bytes", fileSize);
                return false;
            }

            // 2. ไฟล์ใหญ่เกิน 8MB น่าสงสัย (สลิปปกติไม่ใหญ่มาก)
            if (fileSize > 8_000_000) {
                log.warn("Slip too large: {}bytes", fileSize);
                return false;
            }

            // 3. ตรวจ magic bytes (PNG/JPEG)
            byte[] header = Files.readAllBytes(path);
            if (!isPngOrJpeg(header)) {
                log.warn("Slip is not a valid image format");
                return false;
            }

            // ── TODO: Production Integration ──────────────────────────────
            // Option A: PromptPay Slip Verify API (ธนาคารไทย)
            // Option B: Google Vision API / Tesseract OCR อ่านยอดเงิน
            // Option C: EasySlip API (https://easyslip.com)
            //
            // ตัวอย่าง EasySlip:
            // HttpClient client = HttpClient.newHttpClient();
            // MultipartData body = new MultipartData(path);
            // HttpResponse<String> resp = client.send(
            //   HttpRequest.newBuilder()
            //     .uri(URI.create("https://api.easyslip.com/api/v1/verify"))
            //     .header("Authorization", "Bearer " + apiKey)
            //     .POST(body)
            //     .build(), HttpResponse.BodyHandlers.ofString());
            // SlipResult result = parseResponse(resp.body());
            // return result.isValid() && result.getAmount().compareTo(expectedAmount) == 0;

            // Mock: ผ่านทุกอย่างที่ format ถูกต้อง (สำหรับ dev)
            log.info("Slip verification PASSED (mock mode)");
            return true;

        } catch (Exception e) {
            log.error("Slip verification error", e);
            return false;
        }
    }

    private boolean isPngOrJpeg(byte[] bytes) {
        if (bytes.length < 4) return false;
        // PNG: 89 50 4E 47
        boolean isPng = bytes[0] == (byte)0x89 && bytes[1] == 0x50
                && bytes[2] == 0x4E && bytes[3] == 0x47;
        // JPEG: FF D8 FF
        boolean isJpeg = bytes[0] == (byte)0xFF && bytes[1] == (byte)0xD8
                && bytes[2] == (byte)0xFF;
        return isPng || isJpeg;
    }
}