import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { role, nama, pengalaman, skill, history, answer } = await req.json();

    // 🔹 Inisialisasi history jika belum ada
    const currentHistory = history || [];

    // 🔹 Tambahkan jawaban terakhir jika ada
    if (answer && currentHistory.length > 0) {
      currentHistory[currentHistory.length - 1].answer = answer;
    }

    const MAX_QUESTIONS = 10; // Bisa ubah ke 15 jika ingin lebih panjang

    // 🔹 Jika sudah mencapai jumlah pertanyaan maksimum, buat summary
    if (currentHistory.length >= MAX_QUESTIONS) {
      const prompt = `
Kamu adalah seorang HR profesional.
Tugasmu: buat ringkasan interview dalam format point-by-point.

Role: ${role}

Riwayat interview:
${currentHistory
  .map((h: any, i: number) => `Q${i + 1}: ${h.question}\nA${i + 1}: ${h.answer}`)
  .join("\n")}

Buat hasil analisis:
1. Kesimpulan singkat.
2. Highlight point penting.
3. Rekomendasi (cocok/tidak, area improvement).

Tuliskan dalam bahasa Indonesia, jelas dan ringkas.
`.trim();

      const initRes = await fetch(
        `https://api.replicate.com/v1/models/${process.env.REPLICATE_MODEL}/predictions`,
        {
          method: "POST",
          headers: {
            Authorization: `Token ${process.env.REPLICATE_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ input: { prompt, max_new_tokens: 500, temperature: 0.7 } }),
        }
      );

      let prediction = await initRes.json();
      let maxTries = 15;

      while (
        prediction.status !== "succeeded" &&
        prediction.status !== "failed" &&
        prediction.status !== "canceled" &&
        maxTries > 0
      ) {
        await new Promise((r) => setTimeout(r, 2000));
        const pollRes = await fetch(prediction.urls.get, {
          headers: { Authorization: `Token ${process.env.REPLICATE_API_TOKEN}` },
        });
        prediction = await pollRes.json();
        maxTries--;
      }

      let summary = "Tidak dapat membuat ringkasan.";
      if (prediction.status === "succeeded" && prediction.output) {
        if (typeof prediction.output === "string") summary = prediction.output.trim();
        else if (Array.isArray(prediction.output))
          summary = prediction.output
            .map((o: any) => (typeof o === "string" ? o : o?.content?.[0]?.text || ""))
            .filter(Boolean)
            .join("\n")
            .trim();
        else if (typeof prediction.output === "object" && prediction.output.text)
          summary = prediction.output.text.trim();
      }

      return NextResponse.json({ summary, done: true, history: currentHistory });
    }

    // 🔹 Pertanyaan pertama
    let question = "";
    if (currentHistory.length === 0) {
      question = `Sebagai interviewer untuk posisi ${role}, saya akan menanyakan berdasarkan data berikut:
- Nama: ${nama}
- Pengalaman: ${pengalaman}
- Skill: ${skill}

Pertanyaan: Bisa ceritakan pengalaman paling relevan kamu?`;
      currentHistory.push({ question, answer: "" });
      return NextResponse.json({ question, history: currentHistory, done: false });
    }

    // 🔹 Prompt untuk pertanyaan berikutnya
    const promptNext = `
Kamu adalah seorang interviewer profesional.
Tugasmu hanya membuat pertanyaan interview singkat, satu per satu.
⚠️ Jangan menjawab panjang, jangan memberi penjelasan, cukup 1 pertanyaan baru saja.

Role: ${role}

Riwayat percakapan:
${currentHistory.map((h: any, i: number) => `Q${i + 1}: ${h.question}\nA${i + 1}: ${h.answer}`).join("\n")}

Jawaban terakhir kandidat: ${answer}

Tanyakan pertanyaan interview selanjutnya dalam **bahasa Indonesia**.
`.trim();

    const initResNext = await fetch(
      `https://api.replicate.com/v1/models/${process.env.REPLICATE_MODEL}/predictions`,
      {
        method: "POST",
        headers: {
          Authorization: `Token ${process.env.REPLICATE_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ input: { prompt: promptNext, max_new_tokens: 200, temperature: 0.7 } }),
      }
    );

    if (!initResNext.ok) throw new Error("Replicate init error");

    let predictionNext = await initResNext.json();
    let maxTriesNext = 15;

    while (
      predictionNext.status !== "succeeded" &&
      predictionNext.status !== "failed" &&
      predictionNext.status !== "canceled" &&
      maxTriesNext > 0
    ) {
      await new Promise((r) => setTimeout(r, 2000));
      const pollRes = await fetch(predictionNext.urls.get, {
        headers: { Authorization: `Token ${process.env.REPLICATE_API_TOKEN}` },
      });
      predictionNext = await pollRes.json();
      maxTriesNext--;
    }

    if (predictionNext.status === "succeeded" && predictionNext.output) {
      if (typeof predictionNext.output === "string") question = predictionNext.output.trim();
      else if (Array.isArray(predictionNext.output))
        question = predictionNext.output
          .map((o: any) => (typeof o === "string" ? o : o?.content?.[0]?.text || ""))
          .filter(Boolean)
          .join("\n")
          .trim();
      else if (typeof predictionNext.output === "object" && predictionNext.output.text)
        question = predictionNext.output.text.trim();
    }

    if (!question) question = "Apa motivasi utama kamu melamar posisi ini?";

    currentHistory.push({ question, answer: "" });

    return NextResponse.json({ question, history: currentHistory, done: false });
  } catch (err: any) {
    console.error("Interview API error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan pada server." }, { status: 500 });
  }
}
