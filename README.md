# New Year Lucky Gachapon — Public Free Edition

[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Database](https://img.shields.io/badge/Database-Zero%20DB%20(JSON)-FF3558)](#โครงสร้างสถาปัตยกรรมไฟล์-project-architecture)
[![Mode](https://img.shields.io/badge/Access-Public%20Free%20Edition-10B981)](#วิธีติดตั้งและเริ่มใช้งาน-quick-start)
[![License: MIT](https://img.shields.io/badge/License-MIT-B28DFF.svg)](LICENSE)

> **ระบบตู้กาชาปองสุ่มของขวัญปีใหม่อัจฉริยะ (ฉบับแจกฟรีสำหรับโรงพยาบาล หน่วยงาน และองค์กรทั่วไป)**  
> ทำงานแบบ **Standalone ไม่ต้องติดตั้งฐานข้อมูล (Zero Database)** ปลดล็อกทุกฟังก์ชันเป็น **Public Mode** พร้อมชุดข้อมูลจำลองสุดสนุก (พนักงานสมมติ 60 คน + รางวัลหรูอลังการ 15 รายการ) สามารถดาวน์โหลดไปรันใช้งานในงานเลี้ยงปีใหม่ หรือต่อยอดพัฒนาได้ทันที 100%

---

## จุดเด่นและความสามารถหลัก (Key Features)

| หมวดหมู่ | รายละเอียดความสามารถ |
| :--- | :--- |
| **22 สไตล์ตู้ × 22 สไตล์ลูกกาชาปอง** | ผสมผสานได้ **484 รูปแบบ** ประกอบด้วย **10 ธีมทันสมัย** (ชมพู, มิ้นต์, ลาเวนเดอร์มงกุฎ, พีช, ฟ้าดิจิทัล, เพชรคริสตัล, Cyber Security, การเงิน บัญชี, ดิจิทัล AI, เบอร์รี่) และ **12 นักษัตรไทยสไตล์ Kawaii Chibi** (`ปีชวด (หนู)` ถึง `ปีกุน (หมู)`) |
| **ระบบสุ่มยุติธรรม CSPRNG** | ใช้ `secrets.SystemRandom` ของ Python พร้อมสร้างรหัสตรวจสอบย้อนหลัง (`VERIFY #HASH`) และบันทึกเวลาตามมาตรฐานไทย (`D MMMM YYYY HH:mm น.`) |
| **เอฟเฟกต์และเสียง 4 ระดับ** | ไล่ระดับความลุ้นระทึกตามประเภทของขวัญ: **`ขวัญถุง` → `รางวัลทั่วไป` → `รางวัลพิเศษ` → `รางวัลใหญ่`** พร้อมสังเคราะห์เสียงหมุนคันโยก, กลอง Drumroll และเพลง Fanfare ผ่าน **Web Audio API** (ไม่ต้องใช้ไฟล์เสียงภายนอก) |
| **Modal ประกาศผลสอดคล้องตามธีม** | ปรับสีแถบหัวข้อ, กรอบ, ตราสัญลักษณ์, สัญลักษณ์กลางลูกกาชาปอง (หรือน้องสัตว์ 12 นักษัตรเด้งโผล่กลางลูก), แสงประกายดาววิบวับ (12 / 8 / 5 / 3 ดวง) และสีกระดาษโปรยให้สอดคล้องกับธีมที่เลือก |
| **โหมดจอเวที & TV Monitor 2 หน้าจอ** | รองรับทั้ง **Full Screen** และ **เปิดจอเวทีแยก (`/?stage=1`)** แบบเลย์เอาต์ 3 โซน (ตู้กาชาปองใหญ่เต็มจอ `95dvh` + แผงซ้ายเลือกธีม/ประเภทรางวัล + แผงขวารางวัลก่อนหน้านี้ ยุบ/ขยายได้อิสระ) ซิงก์เรียลไทม์ผ่าน `BroadcastChannel` + `SSE` |
| **จัดการของขวัญและรายชื่อครบวงจร** | เพิ่ม/แก้ไข/ลบของขวัญ, ปรับสต็อก, เลือกรายชื่อจากไฟล์ `demo_staff.json` หรือวางรายชื่อกำหนดเอง/สร้างหมายเลขหางบัตรอัตโนมัติ, สลับสิทธิ์งดลุ้นรายคน, ย้อนกลับ/สละสิทธิ์, ล้างประวัติ, ส่งออก **CSV (UTF-8 BOM)** และ **พิมพ์สรุปผล** |
| **รองรับมือถือและโหมดสว่าง/มืด** | ออกแบบ **Flat Gradient** ไร้เงาฟุ้ง สบายตาทั้ง Light/Dark Mode พร้อม Responsive Drawer อัตโนมัติบนมือถือและแท็บเล็ต (`< 1024px`) |

---

## วิธีติดตั้งและเริ่มใช้งาน (Quick Start)

ใช้เวลาติดตั้งไม่เกิน **1 นาที** (รองรับ Windows, macOS และ Linux)

### สิ่งที่ต้องมีล่วงหน้า (Prerequisites)
- **Python 3.9 ขึ้นไป** — ตรวจสอบด้วยคำสั่ง `python --version` (ดาวน์โหลดได้ที่ [python.org](https://www.python.org/downloads/) โดยติ๊กเลือก *Add Python to PATH* ตอนติดตั้งบน Windows)

---

### ขั้นตอนที่ 1: ดาวน์โหลดโปรเจกต์
```bash
git clone https://github.com/witsanu-dev/public-hospital-gachapon.git
cd public-hospital-gachapon
```
*(หรือกดปุ่ม **Code → Download ZIP** บน GitHub แล้วแตกไฟล์)*

### ขั้นตอนที่ 2: ติดตั้งไลบรารีที่จำเป็น
**วิธีปกติ (รวดเร็วที่สุด):**
```bash
pip install -r requirements.txt
```

<details>
<summary>แนะนำสำหรับนักพัฒนา: ติดตั้งผ่าน Virtual Environment (venv)</summary>

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```
</details>

### ขั้นตอนที่ 3: เริ่มรันเซิร์ฟเวอร์
```bash
python server.py
```

เมื่อเห็นข้อความ `Starting New Year Lucky Gachapon (Public Demo) at http://localhost:8000` ให้เปิดเบราว์เซอร์ไปที่:

| หน้าจอ | URL สำหรับเข้าใช้งาน | การใช้งาน |
| :--- | :--- | :--- |
| **หน้าควบคุมหลัก** | `http://localhost:8000` | กดสุ่มรางวัล (x1 / x3 / x5 / x10), เปลี่ยนธีม, จัดการของขวัญและรายชื่อ |
| **โหมดจอเวทีแยก (TV Monitor)** | `http://localhost:8000/?stage=1` | ลากขึ้นจอโปรเจกเตอร์/ทีวี ซิงก์ผลสุ่มและเอฟเฟกต์อัตโนมัติจากหน้าควบคุม |

---

## การตั้งค่าเพิ่มเติม (Configuration & LAN Access)

### 1. เปลี่ยนพอร์ตการทำงาน (กรณีพอร์ต 8000 ถูกใช้งานอยู่)
**Windows (PowerShell):**
```powershell
$env:GACHAPON_PORT = "8080"
python server.py
```
**macOS / Linux:**
```bash
GACHAPON_PORT=8080 python3 server.py
```

### 2. เปิดให้เครื่องอื่นหรือมือถือในวง Wi-Fi / LAN เดียวกันร่วมดูผลได้
เซิร์ฟเวอร์เปิดรับทุก Network Interface (`0.0.0.0`) ไว้ให้เรียบร้อยแล้ว เพียงหา IP ของเครื่องที่รัน (เช่น `ipconfig` บน Windows → `192.168.1.50`) แล้วเข้าจากมือถือผ่าน:
- `http://192.168.1.50:8000/?stage=1`

### 3. คีย์ลัดสำหรับโหมดจอเวที (Full Screen / TV Monitor)
- **`Space`** หรือ **`Enter`**: หมุนสุ่ม 1 รางวัล (หรือปิดหน้าต่างประกาศผลเมื่อเปิดอยู่)
- **`Esc`**: ปิดหน้าต่างประกาศผล หรือออกจากโหมดเต็มจอ

---

## การปรับแต่งข้อมูลสำหรับใช้งานจริงในองค์กร (Customization Guide)

### 1. เปลี่ยนรายชื่อพนักงาน/บุคลากรเริ่มต้น
แก้ไขไฟล์ **[demo_staff.json](demo_staff.json)** โดยคงโครงสร้าง JSON ดังนี้:
```json
[
  {
    "id": 1001,
    "code": "EMP-001",
    "pname": "นาย",
    "fullname": "สมชาย ใจดี",
    "position": "นักวิชาการคอมพิวเตอร์",
    "department": "กลุ่มงานสุขภาพดิจิทัล",
    "workgroup_name": "ฝ่ายเทคโนโลยีสารสนเทศ",
    "work_status_id": 1
  }
]
```
> **หมายเหตุ:** ผู้ใช้งานสามารถนำเข้ารายชื่อแบบ **วางข้อความหลายบรรทัด** หรือ **สร้างหมายเลขหางบัตรอัตโนมัติ** (เช่น `VIP-001` ถึง `VIP-500`) ได้โดยตรงจากแท็บ **"รายชื่อผู้มีสิทธิ์ลุ้นรางวัล"** บนหน้าเว็บโดยไม่ต้องแก้โค้ด

### 2. เปลี่ยนรายการของขวัญเริ่มต้น
- **ผ่านหน้าเว็บ (แนะนำ):** ไปที่แท็บ **"คลังของขวัญปีใหม่"** แล้วกดเพิ่ม/แก้ไข/ลบได้ทันที (บันทึกอัตโนมัติลง `gachapon_state.json`)
- **ผ่านโค้ดเริ่มต้น:** แก้ไขฟังก์ชัน `_default_gifts()` ในไฟล์ **[gachapon_service.py](gachapon_service.py)**

### 3. รีเซ็ตข้อมูลกลับเป็นค่า Demo เริ่มต้น
- กดปุ่ม **"รีเซ็ตกิจกรรม"** ในแท็บคลังของขวัญปีใหม่ หรือลบไฟล์ `gachapon_state.json` แล้วรีเฟรชหน้าเว็บ

---

## ชุดข้อมูล Mockup Demo ที่ติดตั้งมาให้พร้อมทดสอบ
เพื่อความสนุกสนานในการทดสอบและนำเสนอ ระบบมาพร้อมชุดข้อมูลจำลอง:
- **รายชื่อพนักงานสมมติ 60 คน** กระจาย 6 ฝ่าย 12 ทีม (ไฟล์ `demo_staff.json`)
- **ของขวัญ Demo สุดหรู 15 รายการ (รวม 100 ชิ้น)** ครบทั้ง 4 ระดับ:
  - **รางวัลใหญ่:** Tesla Cybertruck รุ่นบินได้ (Flying Edition 2027), Porsche 911 GT3 RS สีชมพูพาสเทล, ทองคำแท่ง 99.99% หนัก 100 บาท, ตั๋วทัวร์ดวงจันทร์ SpaceX VIP
  - **รางวัลพิเศษ:** Rolex Daytona Platinum ฝังเพชรแท้, Hermès Birkin 30 สีชมพูพาสเทล, iPhone 18 Pro Max Ultra 10TB เคลือบทองคำแท้ 24K, MacBook Pro M6 Max 256GB RAM
  - **รางวัลทั่วไป:** ซองแดงเงินสด 1,000,000 บาท, บัตรกำนัล Louis Vuitton 250,000 บาท, ตั๋วเครื่องบิน First Class รอบโลก 1 ปี, สร้อยคอทองคำแท้ 5 บาท
  - **ขวัญถุง:** หุ้น NVIDIA / Apple 100 หุ้น, บัตรดื่มกาแฟ Starbucks ฟรีตลอดชีพ, คูปองลาพักร้อนพิเศษ 30 วัน

---

## โครงสร้างสถาปัตยกรรมไฟล์ (Project Architecture)

```text
public-hospital-gachapon/
├── server.py                      # Standalone FastAPI Server & Static Mounts
├── gachapon_service.py            # CSPRNG Engine, REST API, SSE Stream & JSON Storage (Public Mode)
├── demo_staff.json                # ข้อมูลพนักงานจำลอง 60 คน (6 ฝ่าย)
├── requirements.txt               # ไลบรารี Python (fastapi, uvicorn)
├── LICENSE                        # สัญญาอนุญาต MIT (ใช้งานและพัฒนาต่อได้ฟรี)
├── README.md                      # คู่มือติดตั้งและใช้งาน
└── static/
    ├── gachapon.html              # หน้าเว็บหลัก (Semantic HTML5 + Tailwind CDN + Lucide + SweetAlert2)
    ├── favicon.*                  # ไอคอนเว็บไซต์
    ├── css/
    │   ├── pink-theme.css         # จานสีชมพู Flat Gradient & Dark Mode Tokens
    │   ├── custom.css             # Custom Searchable Dropdown & SweetAlert2 Overrides
    │   └── gachapon.css           # แอนิเมชันตู้กาชาปอง, ประกายดาว, 3-Zone TV Stage & Responsive
    ├── img/zodiac/
    │   └── zodiac_*.png           # ภาพสัตว์ 12 นักษัตรไทย Kawaii พื้นใส (256x256 px)
    └── js/
        ├── gachapon-themes.js     # แค็ตตาล็อก 22 ตู้ × 22 ลูกกาชาปอง & ธีมสี Modal
        ├── gachapon-svg.js        # เอนจินวาด SVG ตู้/ลูก/มงกุฎ/เพชร & Web Audio Synthesizer
        ├── gachapon-api.js        # REST Client, BroadcastChannel & SSE Listener
        └── gachapon-app.js        # Application Controller & 4-Tier Choreography Engine
```

---

## REST API & Real-Time Stream Endpoints

| Method | Endpoint | คำอธิบาย |
| :--- | :--- | :--- |
| `GET` | `/api/gachapon/state` | ดึงสถานะล่าสุด (สรุปยอด, คลังของขวัญ, ประวัติ, รายชื่อผู้มีสิทธิ์ และธีม) |
| `POST` | `/api/gachapon/draw` | สุ่มรางวัลด้วย CSPRNG (`mode`, `count`, `gift_id`, `workgroup_filter`, `no_duplicate`, `deduct_stock`) |
| `POST` | `/api/gachapon/draw/undo` | ยกเลิกหรือสละสิทธิ์ผลรางวัลพร้อมคืนของขวัญกลับเข้าตู้ |
| `POST` | `/api/gachapon/gifts/save` | เพิ่มหรือแก้ไขรายการของขวัญในตู้ |
| `POST` | `/api/gachapon/gifts/delete` | ลบรายการของขวัญออกจากตู้ |
| `POST` | `/api/gachapon/participants/source` | สลับแหล่งรายชื่อ, นำเข้า/เพิ่ม/แก้/ลบรายชื่อกำหนดเอง, สร้างหางบัตร, สลับสิทธิ์ผู้เข้าร่วม |
| `POST` | `/api/gachapon/theme` | บันทึกและซิงก์สไตล์ตู้กาชาปอง (22 แบบ) และลูกกาชาปอง (22 แบบ) |
| `POST` | `/api/gachapon/reset` | ล้างประวัติการสุ่ม หรือรีเซ็ตกิจกรรมกลับเป็นค่าเริ่มต้น |
| `GET` | `/api/gachapon/stream` | Server-Sent Events (SSE) สำหรับซิงก์จอเวทีแยกแบบเรียลไทม์ |

---

## ผู้พัฒนาและสัญญาอนุญาต (Credits & License)

- **ออกแบบและพัฒนาโดย:** **wITsaNU _&lt;** (วิษณุ ศรีโยธา — นักวิชาการคอมพิวเตอร์ กลุ่มงานสุขภาพดิจิทัล โรงพยาบาลกมลาไสย จังหวัดกาฬสินธุ์)
- **สัญญาอนุญาต:** เผยแพร่ภายใต้สัญญาอนุญาต **[MIT License](LICENSE)** — สามารถนำไปใช้งานในโรงพยาบาล หน่วยงาน องค์กร และต่อยอดพัฒนาได้ฟรีโดยไม่มีค่าใช้จ่าย
