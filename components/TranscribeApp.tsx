"use client";

import { useCallback, useRef, useState } from "react";

type Segment = {
  index: number;
  start: number;
  end: number;
  text: string;
};

type TranscribeResult = {
  language?: string;
  duration?: number;
  text: string;
  srt: string;
  segments: Segment[];
};

type Status = "idle" | "uploading" | "done" | "error";

const ACCEPTED_EXT = [".mp3", ".wav", ".m4a", ".mp4"];

function fmtClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TranscribeApp() {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("th");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranscribeResult | null>(null);
  const [activeTab, setActiveTab] = useState<"text" | "srt">("text");
  const [isDragOver, setIsDragOver] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const isValidFile = (f: File) =>
    ACCEPTED_EXT.some((ext) => f.name.toLowerCase().endsWith(ext));

  const handleFileSelect = (f: File) => {
    if (!isValidFile(f)) {
      setError("รองรับเฉพาะไฟล์ .mp3 .wav .m4a .mp4 เท่านั้น");
      return;
    }
    setError(null);
    setFile(f);
    setResult(null);
    setStatus("idle");
  };

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFileSelect(f);
  }, []);

  const onTranscribe = async () => {
    if (!file) return;
    setStatus("uploading");
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("audio", file);
      formData.append("language", language);

      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "ถอดเสียงล้มเหลว");
      }

      setResult(data);
      setStatus("done");
      setActiveTab("text");
    } catch (e: any) {
      setError(e?.message || "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ");
      setStatus("error");
    }
  };

  const copyText = async () => {
    if (!result) return;
    const content = activeTab === "text" ? result.text : result.srt;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const downloadFile = (content: string, ext: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcript_${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-2xl flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">ถอดเสียง MP3 เป็นข้อความ</h1>
        <button
          onClick={toggleDarkMode}
          className="text-sm px-3 py-1.5 rounded-full border border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
        >
          {darkMode ? "☀️ สว่าง" : "🌙 มืด"}
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition ${
          isDragOver
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
            : "border-gray-300 dark:border-zinc-700 hover:border-gray-400 dark:hover:border-zinc-500"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,.m4a,.mp4,audio/*,video/mp4"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileSelect(f);
          }}
        />
        {file ? (
          <div>
            <p className="font-medium">{file.name}</p>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
              {(file.size / (1024 * 1024)).toFixed(2)} MB · คลิกเพื่อเลือกไฟล์ใหม่
            </p>
          </div>
        ) : (
          <div>
            <p className="font-medium">ลากไฟล์เสียงมาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์</p>
            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
              รองรับ mp3, wav, m4a, mp4 (สูงสุด 25MB)
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium">ภาษา:</label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
        >
          <option value="th">ไทย</option>
          <option value="en">อังกฤษ</option>
          <option value="auto">ตรวจจับอัตโนมัติ</option>
        </select>

        <button
          onClick={onTranscribe}
          disabled={!file || status === "uploading"}
          className="ml-auto rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {status === "uploading" ? "กำลังถอดเสียง..." : "ถอดเสียง"}
        </button>
      </div>

      {status === "uploading" && (
        <div className="flex items-center justify-center gap-3 py-6 text-gray-600 dark:text-zinc-300">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
          <span>กำลังถอดเสียง...</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-3">
          <div className="flex gap-2 border-b border-gray-200 dark:border-zinc-800">
            <button
              onClick={() => setActiveTab("text")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                activeTab === "text"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 dark:text-zinc-400"
              }`}
            >
              ข้อความ
            </button>
            <button
              onClick={() => setActiveTab("srt")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                activeTab === "srt"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 dark:text-zinc-400"
              }`}
            >
              Timecode (SRT)
            </button>
          </div>

          <div className="rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 max-h-96 overflow-y-auto">
            {activeTab === "text" ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{result.text}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {result.segments.map((seg) => (
                  <li key={seg.index} className="text-sm">
                    <span className="font-mono text-blue-600 dark:text-blue-400">
                      [{fmtClock(seg.start)} - {fmtClock(seg.end)}]
                    </span>{" "}
                    {seg.text}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={copyText}
              className="rounded-lg border border-gray-300 dark:border-zinc-700 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
            >
              {copied ? "คัดลอกแล้ว ✓" : "คัดลอกข้อความ"}
            </button>
            <button
              onClick={() => downloadFile(result.text, "txt")}
              className="rounded-lg border border-gray-300 dark:border-zinc-700 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
            >
              ดาวน์โหลด .txt
            </button>
            <button
              onClick={() => downloadFile(result.srt, "srt")}
              className="rounded-lg border border-gray-300 dark:border-zinc-700 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
            >
              ดาวน์โหลด .srt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
