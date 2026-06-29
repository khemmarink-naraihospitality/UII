import { NextRequest, NextResponse } from "next/server";

// Vercel Hobby: ตั้ง maxDuration ไม่เกิน 60 (หรือ 300 ถ้าเปิด Fluid Compute)
export const maxDuration = 60;
export const runtime = "nodejs";

// แปลงวินาที -> รูปแบบ SRT timecode: HH:MM:SS,mmm
function fmtTimestamp(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds * 1000) % 1000);
  const pad = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

export async function POST(req: NextRequest) {
  try {
    const inForm = await req.formData();
    const file = inForm.get("audio") as File | null;
    const language = (inForm.get("language") as string) || "th";

    if (!file) {
      return NextResponse.json({ error: "ไม่พบไฟล์เสียง" }, { status: 400 });
    }
    // Groq free tier จำกัดไฟล์ 25MB
    if (file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: "ไฟล์ใหญ่เกิน 25MB (โควตาฟรีของ Groq) กรุณาบีบอัดหรือตัดให้สั้นลง" },
        { status: 413 }
      );
    }

    // ส่งต่อไป Groq Whisper
    const groqForm = new FormData();
    groqForm.append("file", file, file.name);
    groqForm.append("model", "whisper-large-v3-turbo");
    groqForm.append("response_format", "verbose_json");
    groqForm.append("timestamp_granularities[]", "segment");
    if (language && language !== "auto") {
      groqForm.append("language", language);
    }

    const groqRes = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: groqForm,
      }
    );

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return NextResponse.json(
        { error: `Groq error: ${errText}` },
        { status: groqRes.status }
      );
    }

    const data = await groqRes.json();
    const segments = (data.segments || []) as Array<{
      start: number;
      end: number;
      text: string;
    }>;

    // สร้างไฟล์ SRT
    const srt = segments
      .map(
        (seg, i) =>
          `${i + 1}\n${fmtTimestamp(seg.start)} --> ${fmtTimestamp(
            seg.end
          )}\n${seg.text.trim()}\n`
      )
      .join("\n");

    return NextResponse.json({
      language: data.language,
      duration: data.duration,
      text: (data.text || "").trim(),
      srt,
      segments: segments.map((s, i) => ({
        index: i + 1,
        start: s.start,
        end: s.end,
        text: s.text.trim(),
      })),
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: `ถอดเสียงล้มเหลว: ${e?.message || e}` },
      { status: 500 }
    );
  }
}
