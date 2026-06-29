# ถอดเสียง MP3 เป็นข้อความ

เว็บแอปถอดเสียง (speech-to-text) ภาษาไทย/อังกฤษ ใช้ Groq Whisper API (`whisper-large-v3-turbo`) ฟรี 100%

## เริ่มต้นใช้งาน

1. สมัครฟรีที่ https://console.groq.com แล้วสร้าง API Key
2. คัดลอก `.env.local.example` เป็น `.env.local` แล้วใส่ค่า:
   ```
   GROQ_API_KEY=gsk_xxx
   ```
3. ติดตั้ง dependencies และรัน dev server:
   ```
   npm install
   npm run dev
   ```
4. เปิด http://localhost:3000

## Deploy บน Vercel

1. Push โปรเจกต์ขึ้น GitHub
2. Import โปรเจกต์ใน Vercel
3. ตั้ง Environment Variable `GROQ_API_KEY`
4. Deploy

## ข้อจำกัด

- ไฟล์เสียงสูงสุด 25MB (โควตาฟรีของ Groq)
- Vercel Hobby plan เหมาะกับใช้ส่วนตัว/ไม่เชิงพาณิชย์
- Groq free tier: 2,000 req/วัน, 7,200 วินาทีเสียง/ชม.
