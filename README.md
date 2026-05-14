# 🐾 PawLive - แพลตฟอร์มไลฟ์สดน้องหมาเพื่อการกุศล

[![Project Status: WIP](https://img.shields.io/badge/status-work--in--progress-yellow.svg)](https://github.com/yourusername/pawlive)
[![Tech Stack](https://img.shields.io/badge/stack-React%20%7C%20Node.js%20%7C%20Supabase-blue.svg)]()

**PawLive** คือแพลตฟอร์มสตรีมมิ่งที่เชื่อมต่อความรักระหว่างผู้คนและสัตว์เลี้ยงผ่านการไลฟ์สดที่เต็มไปด้วยความอบอุ่นและกิจกรรมที่น่าตื่นเต้น เพื่อระดมทุนช่วยเหลือและมอบอาหารให้แก่เพื่อนสี่ขาที่ต้องการความช่วยเหลือ

---

## ✨ คุณสมบัติเด่น (Features)

- 🎥 **Multi-Room Live Streaming:** รับชมสตรีมสดน้องหมาหลายสายพันธุ์พร้อมกันในที่เดียว
- 💬 **Real-time Chat & Interaction:** พูดคุยและส่งสติ๊กเกอร์ (Stamps) โต้ตอบกับสตรีมเมอร์และผู้ชมคนอื่นๆ
- 🥣 **Interactive Feeding Bowl:** ระบบเติมอาหารน้องหมาแบบเรียลไทม์ผ่านการโดเนทและกิจกรรมในเว็บ
- 🎮 **Mini-Games:** ร่วมสนุกกับมินิเกมเพื่อรับแต้มพิเศษนำไปแลกเป็นอาหารให้น้องหมา
- 🎁 **Daily Rewards:** ระบบเช็คอินรายวันเพื่อรับรางวัลและสะสมแต้มต่อเนื่อง
- 🏆 **Supporter Rank System:** ระบบสมาชิก (Subscription) แบ่งระดับความสำคัญเพื่อรับสิทธิพิเศษและเหรียญตรา (Badge)

---

## 🛠️ เทคโนโลยีที่ใช้ (Tech Stack)

### Frontend
- **Framework:** React + Vite
- **Styling:** Vanilla CSS (Custom UI/UX)
- **Animation:** Framer Motion
- **Icons:** Lucide React
- **Real-time:** Socket.io-client
- **Player:** hls.js (สำหรับรับชมสตรีม)

### Backend
- **Engine:** Node.js + Express
- **Real-time Engine:** Socket.io
- **Database & Auth:** Supabase
- **Media Server:** SRS (Simple Realtime Server) via Docker

---

## 🚀 วิธีการติดตั้งและรันโปรเจกต์

### 1. การเตรียมความพร้อม
- ติดตั้ง [Node.js](https://nodejs.org/) (เวอร์ชัน LTS)
- ติดตั้ง [Docker Desktop](https://www.docker.com/products/docker-desktop/) (สำหรับรัน Media Server)
- ติดตั้ง [OBS Studio](https://obsproject.com/) (สำหรับทดสอบการสตรีม)

### 2. รัน Media Server (SRS)
```bash
docker-compose up -d
```

### 3. ตั้งค่า Backend
1. เข้าไปยังโฟลเดอร์ backend: `cd backend`
2. ติดตั้ง dependencies: `npm install`
3. สร้างไฟล์ `.env` และตั้งค่า Supabase URL และ Key
4. รันเซิร์ฟเวอร์: `npm run dev`

### 4. ตั้งค่า Frontend
1. เข้าไปยังโฟลเดอร์ frontend: `cd frontend`
2. ติดตั้ง dependencies: `npm install`
3. รันโปรเจกต์: `npm run dev`

---

## ⚠️ สถานะโปรเจกต์ (Work in Progress)

โปรเจกต์นี้ยังอยู่ในขั้นตอนการพัฒนา ฟีเจอร์บางอย่างอาจยังไม่สมบูรณ์ 100%:
- [ ] ระบบจัดการโปรไฟล์ผู้ใช้ฉบับเต็ม
- [ ] ระบบสถิติการโดเนทรายเดือนแบบละเอียด
- [ ] การเชื่อมต่อระบบชำระเงินจริง (Payment Gateway)
- [ ] ระบบบันทึกวิดีโอย้อนหลัง (VOD)

---

## 🗺️ แผนการพัฒนาในอนาคต (Roadmap)

- [ ] พัฒนาระบบ AI เพื่อตรวจจับความเคลื่อนไหวและอารมณ์ของสัตว์เลี้ยง
- [ ] แอปพลิเคชันมือถือ (iOS/Android)
- [ ] ระบบการร่วมมือกับมูลนิธิและสถานสงเคราะห์สัตว์ทั่วประเทศ

---

พัฒนาด้วย ❤️ โดยทีม **PawLive Team**
