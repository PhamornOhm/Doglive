# 🐾 PawLive - แพลตฟอร์มไลฟ์สดหมากินข้าว

## โครงสร้างโปรเจค

```
pawlive/
├── docker-compose.yml     ← รัน Media Server (SRS)
├── srs.conf               ← config ของ Media Server
├── backend/
│   ├── package.json
│   └── server.js          ← API + Realtime Chat (Socket.io)
└── frontend/
    ├── index.html         ← หน้าดูไลฟ์ (สำหรับผู้ชม)
    └── stream.html        ← หน้า Dashboard (สำหรับคนสตรีม)
```

## วิธีติดตั้งและรัน

### 1. ติดตั้ง Docker Desktop
- ดาวน์โหลดที่ https://www.docker.com/products/docker-desktop/

### 2. ติดตั้ง Node.js
- ดาวน์โหลดที่ https://nodejs.org (เลือก LTS)

### 3. ติดตั้ง OBS Studio
- ดาวน์โหลดที่ https://obsproject.com

### 4. รัน Media Server
```bash
docker-compose up -d
```

### 5. รัน Backend
```bash
cd backend
npm install
node server.js
```

### 6. เปิดเว็บ
- หน้าดูไลฟ์: เปิดไฟล์ `frontend/index.html` ใน browser
- หน้า Stream: เปิดไฟล์ `frontend/stream.html` ใน browser

### 7. ตั้งค่า OBS
- Settings → Stream → Service: Custom
- Server: `rtmp://localhost/live`
- Stream Key: `dogs` (หรืออะไรก็ได้)
- กด Start Streaming!

### URL ดูไลฟ์
```
http://localhost:8080/hls/live/dogs.m3u8
```
