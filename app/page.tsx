"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState("");
  const [docText, setDocText] = useState("");
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (selected.type !== "application/pdf") {
      alert("Choisis un fichier PDF uniquement");
      return;
    }
    setFile(selected);
    setSummary("");
    setDocText("");
    setAnswer("");
  }

  async function handleSummarize() {
    if (!file) return;
    setLoading(true);
    setSummary("");
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch("/api/summarize", { method: "POST", body: formData });
    const data = await res.json();
    setSummary(data.summary ?? data.error ?? "Erreur inconnue");
    setDocText(data.text ?? "");
    setLoading(false);
  }

  async function handleAsk() {
    if (!question.trim() || !docText) return;
    setAsking(true);
    setAnswer("");
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, text: docText }),
    });
    const data = await res.json();
    setAnswer(data.answer ?? data.error ?? "Erreur inconnue");
    setAsking(false);
  }

  return (
    <main className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow p-8">
        <h1 className="text-3xl font-bold">DocuMind</h1>
        <p className="text-zinc-600 mt-2">
          Dépose un PDF, l'IA le résume et répond à tes questions.
        </p>

        <label className="mt-8 flex flex-col items-center justify-center border-2 border-dashed border-zinc-300 rounded-xl p-10 cursor-pointer hover:bg-zinc-50">
          <span className="text-lg font-medium">
            {file ? file.name : "Clique pour choisir un PDF"}
          </span>
          <span className="text-sm text-zinc-500 mt-1">
            PDF uniquement, 50 Mo maximum
          </span>
          <input type="file" accept="application/pdf" className="hidden" onChange={handleFile} />
        </label>

        <button
          onClick={handleSummarize}
          disabled={!file || loading}
          className="mt-6 w-full bg-black text-white py-3 rounded-xl font-medium disabled:opacity-40"
        >
          {loading ? "Analyse en cours..." : "Résumer avec l'IA"}
        </button>

        {summary && (
          <div className="mt-6 bg-zinc-100 rounded-xl p-5">
            <h2 className="font-bold mb-2">Résumé</h2>
            <div className="space-y-2 [&_strong]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
              <ReactMarkdown>{summary}</ReactMarkdown>
            </div>
          </div>
        )}

        {docText && (
          <div className="mt-6">
            <h2 className="font-bold mb-2">Pose une question au document</h2>
            <div className="flex gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAsk()}
                placeholder="Ex : Quels chapitres parlent de ARM ?"
                className="flex-1 border border-zinc-300 rounded-xl px-4 py-3"
              />
              <button
                onClick={handleAsk}
                disabled={asking || !question.trim()}
                className="bg-black text-white px-5 rounded-xl font-medium disabled:opacity-40"
              >
                {asking ? "..." : "Demander"}
              </button>
            </div>
            {answer && (
              <div className="mt-4 bg-blue-50 rounded-xl p-5">
                <div className="space-y-2 [&_strong]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                  <ReactMarkdown>{answer}</ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}