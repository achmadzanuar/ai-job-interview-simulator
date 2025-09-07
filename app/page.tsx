"use client";
import { useState, useRef, useEffect } from "react";
import { jsPDF } from "jspdf";
import { motion } from "framer-motion";

type HistoryItem = { question: string; answer: string };

export default function Page() {
  const [role, setRole] = useState("");
  const [nama, setNama] = useState("");
  const [pengalaman, setPengalaman] = useState("");
  const [skill, setSkill] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0); // index pertanyaan aktif

  const MAX_QUESTIONS = 10;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) textareaRef.current.focus();
  }, [question]);

  const sendRequest = async (answerText = "") => {
    // 🔒 stop jika sudah 10 pertanyaan
    if (currentIndex >= MAX_QUESTIONS) return;

    setLoading(true);
    const res = await fetch("/api/interview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role,
        nama,
        pengalaman,
        skill,
        history,
        answer: answerText,
      }),
    });
    const data = await res.json();
    setLoading(false);

    if (data.done && data.summary) {
      setSummary(data.summary);
      setQuestion("");
      setHistory(data.history || []);
      return;
    }

    if (data.question) setQuestion(data.question);
    if (data.history) setHistory(data.history);
    setAnswer("");
    setCurrentIndex((prev) => prev + 1);
  };

  const startInterview = () => sendRequest();
  const sendAnswer = () => {
    if (!answer.trim()) return;
    sendRequest(answer);
  };
  const skipQuestion = () => {
    sendRequest(""); // skip tanpa jawaban
  };
  const goPrevious = () => {
    if (currentIndex > 0) {
      const prev = history[currentIndex - 1];
      setQuestion(prev.question);
      setAnswer(prev.answer || "");
      setCurrentIndex((prevIdx) => prevIdx - 1);
    }
  };

  const resetSession = () => {
    setRole("");
    setNama("");
    setPengalaman("");
    setSkill("");
    setHistory([]);
    setQuestion("");
    setAnswer("");
    setSummary("");
    setCurrentIndex(0);
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFont("Helvetica", "normal");

    doc.setFontSize(18);
    doc.text("Laporan Hasil Interview", 10, 15);

    doc.setFontSize(12);
    let yPos = 30;
    doc.text(`Nama        : ${nama}`, 10, yPos);
    yPos += 7;
    doc.text(`Role        : ${role}`, 10, yPos);
    yPos += 7;
    doc.text(`Pengalaman  : ${pengalaman}`, 10, yPos);
    yPos += 7;
    doc.text(`Skill       : ${skill}`, 10, yPos);
    yPos += 15;

    doc.setFontSize(14);
    doc.text("Hasil Ringkasan Interview", 10, yPos);
    yPos += 10;

    doc.setFontSize(11);
    const splitSummary = doc.splitTextToSize(summary, 180);
    doc.text(splitSummary, 10, yPos);
    yPos += splitSummary.length * 7 + 10;

    doc.setDrawColor(150);
    doc.line(10, yPos, 200, yPos);
    yPos += 15;

    doc.setFontSize(14);
    doc.text("Riwayat Interview", 10, yPos);
    yPos += 10;
    doc.setFontSize(11);

    history.forEach((h, i) => {
      const q = `Q${i + 1}: ${h.question}`;
      const a = `A${i + 1}: ${h.answer || "-"}`;

      const splitQ = doc.splitTextToSize(q, 180);
      const splitA = doc.splitTextToSize(a, 175);

      doc.text(splitQ, 10, yPos);
      yPos += splitQ.length * 7;
      doc.text(splitA, 15, yPos);
      yPos += splitA.length * 7 + 5;

      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
    });

    doc.save("interview-summary.pdf");
  };

  return (
    <main className="max-w-3xl mx-auto p-6 space-y-6 font-sans">
      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-3xl font-extrabold text-center bg-gradient-to-r from-blue-600 to-green-500 bg-clip-text text-transparent"
      >
        AI Job Interview Simulator
      </motion.h1>

      {/* Branding */}
      <p className="text-center text-gray-500 dark:text-gray-400 text-sm">
        by <span className="font-semibold text-green-500">Z3nLAB</span>
      </p>

      {/* Summary */}
      {summary && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="p-6 border rounded-2xl shadow-lg bg-white dark:bg-gray-900"
        >
          <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100 mb-4">
            Hasil Ringkasan Interview
          </h3>
          <pre className="whitespace-pre-wrap text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border">
            {summary}
          </pre>
          <div className="flex gap-3 mt-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={resetSession}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-700 text-white font-medium rounded-lg shadow-md transition"
            >
              Mulai Session Baru
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleDownloadPDF}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-700 text-white font-medium rounded-lg shadow-md transition"
            >
              Download PDF
            </motion.button>
          </div>
        </motion.div>
      )}

      {/* Form kandidat */}
      {history.length === 0 && !summary && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="p-6 bg-white dark:bg-gray-900 border rounded-2xl shadow-lg space-y-3"
        >
          <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-100">
            Isi Data Kandidat
          </h2>
          <input
            type="text"
            placeholder="Role"
            className="w-full border dark:border-gray-700 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white bg-white dark:bg-gray-800 placeholder-gray-500 dark:placeholder-gray-400"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
          <input
            type="text"
            placeholder="Nama"
            className="w-full border dark:border-gray-700 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white bg-white dark:bg-gray-800 placeholder-gray-500 dark:placeholder-gray-400"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
          />
          <input
            type="text"
            placeholder="Pengalaman"
            className="w-full border dark:border-gray-700 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white bg-white dark:bg-gray-800 placeholder-gray-500 dark:placeholder-gray-400"
            value={pengalaman}
            onChange={(e) => setPengalaman(e.target.value)}
          />
          <input
            type="text"
            placeholder="Skill"
            className="w-full border dark:border-gray-700 p-2 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white bg-white dark:bg-gray-800 placeholder-gray-500 dark:placeholder-gray-400"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
          />
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={startInterview}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-green-600 text-white px-4 py-2 rounded-lg shadow font-medium transition"
          >
            {loading ? "Memulai..." : "Mulai Interview"}
          </motion.button>
        </motion.div>
      )}

      {/* Pertanyaan aktif */}
      {question && (
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="p-6 bg-white dark:bg-gray-900 border rounded-2xl shadow-md"
        >
          <h2 className="font-semibold text-lg text-gray-800 dark:text-gray-100">
            Pertanyaan {currentIndex + 1} dari {MAX_QUESTIONS}:
          </h2>
          <p className="mt-2 text-gray-700 dark:text-gray-200">{question}</p>
        </motion.div>
      )}

      {/* Input jawaban + Navigasi */}
      {question && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="p-6 bg-white dark:bg-gray-900 border rounded-2xl shadow-md space-y-3"
        >
          <textarea
            ref={textareaRef}
            className="w-full border dark:border-gray-700 p-3 rounded-lg focus:ring-2 focus:ring-green-500 text-gray-900 dark:text-white bg-white dark:bg-gray-800 placeholder-gray-500 dark:placeholder-gray-400"
            placeholder="Ketik jawaban kamu..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <div className="flex flex-col md:flex-row gap-3">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={goPrevious}
              disabled={currentIndex === 0}
              className="w-full md:w-1/3 bg-gradient-to-r from-gray-400 to-gray-600 text-white px-4 py-2 rounded-lg shadow font-medium transition disabled:opacity-50"
            >
              Pertanyaan Sebelumnya
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={sendAnswer}
              disabled={loading || currentIndex >= MAX_QUESTIONS}
              className="w-full md:w-1/3 bg-gradient-to-r from-green-500 to-blue-600 text-white px-4 py-2 rounded-lg shadow font-medium transition disabled:opacity-50"
            >
              {loading ? "Mengirim..." : "Kirim Jawaban"}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={skipQuestion}
              disabled={loading || currentIndex >= MAX_QUESTIONS}
              className="w-full md:w-1/3 bg-gradient-to-r from-yellow-500 to-orange-600 text-white px-4 py-2 rounded-lg shadow font-medium transition disabled:opacity-50"
            >
              Pertanyaan Selanjutnya
            </motion.button>
          </div>
        </motion.div>
      )}

      {/* Riwayat interview */}
      {history.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="p-6 bg-white dark:bg-gray-900 border rounded-2xl shadow-md"
        >
          <h2 className="font-semibold text-lg text-gray-800 dark:text-gray-100 mb-3">
            Riwayat Interview
          </h2>
          <ol className="list-decimal list-inside space-y-3 text-gray-700 dark:text-gray-200">
            {history.map((h, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.1 }}
                className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border"
              >
                <p className="font-semibold">
                  Q{i + 1}: {h.question}
                </p>
                {h.answer && <p className="mt-1">A{i + 1}: {h.answer}</p>}
              </motion.li>
            ))}
          </ol>
        </motion.div>
      )}

      {/* Footer */}
      <footer className="text-center text-sm text-gray-500 dark:text-gray-400 mt-10 border-t border-gray-200 dark:border-gray-700 pt-4">
        © {new Date().getFullYear()} Z3nLAB. All rights reserved.
      </footer>
    </main>
  );
}
