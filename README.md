# 🎮 GameID Market - ระบบซื้อขาย ID เกมผ่านคนกลาง

## โครงสร้างโปรเจกต์
```
C:\spring_project\market_id\
├── backend/                  ← Spring Boot
├── frontend/                 ← Angular
├── docker-compose.yml
└── README.md
```

## วิธีติดตั้งและรัน

### 1. สร้างโฟลเดอร์โปรเจกต์
```bash
mkdir -p C:\spring_project\market_id
cd C:\spring_project\market_id
```

### 2. รัน Docker (MySQL)
```bash
docker-compose up -d
```

### 3. รัน Backend
```bash
cd backend
mvn spring-boot:run
```

### 4. รัน Frontend
```bash
cd frontend
npm install
ng serve
```

## Roles
- **BUYER** - ผู้ซื้อ
- **SELLER** - ผู้ขาย  
- **ADMIN** - ผู้ดูแลระบบ

## Flow การซื้อขาย
1. ผู้ขายสร้าง Transaction + ฝาก Game ID
2. ฝ่ายใดฝ่ายหนึ่งจ่ายค่าบริการ 1 บาท → Section เปิดใช้งาน
3. ผู้ซื้อโอนเงินค่าสินค้าพร้อมแนบสลิป
4. Server ตรวจสอบสลิป (AI/Mock)
5. ถ้าสลิปจริง → แจ้งผู้ขายกดยืนยัน
6. ทั้ง 2 ฝ่ายกดยืนยัน → Server โอนเงินให้ผู้ขาย + ส่ง Game ID ให้ผู้ซื้อ
7. หลังเสร็จแสดงกล่อง Tip
8. ข้อมูลลบอัตโนมัติใน 3 วัน