export async function POST(req: Request) {
  const { question } = await req.json();
  const fullText = (globalThis as any).docText as string | undefined;

  if (!question) {
    return Response.json({ error: "Question manquante" }, { status: 400 });
  }
  if (!fullText) {
    return Response.json(
      { error: "Résume d'abord un document" },
      { status: 400 }
    );
  }

  // 1. Découper en morceaux de 4000 caractères
  const chunkSize = 4000;
  const chunks: string[] = [];
  for (let i = 0; i < fullText.length; i += chunkSize) {
    chunks.push(fullText.slice(i, i + chunkSize));
  }

  // 2. Noter chaque morceau selon les mots de la question
  const words = question
    .toLowerCase()
    .split(/[^a-zàâäéèêëîïôöùûüç0-9]+/)
    .filter((w: string) => w.length > 3);

  const scored = chunks.map((chunk, index) => {
    const lower = chunk.toLowerCase();
    let score = 0;
    for (const word of words) {
      score += lower.split(word).length - 1;
    }
    return { chunk, index, score };
  });

  // 3. Garder les 3 meilleurs morceaux
  const best = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .filter((item) => item.score > 0);

  console.log(
    `Question: ${question} | morceaux: ${chunks.length} | meilleurs scores: ${best.map((b) => b.score).join(", ")}`
  );

  if (best.length === 0) {
    return Response.json({ answer: "Ce n'est pas dans le document." });
  }

  const context = best
    .map((item) => `[Morceau ${item.index + 1}]\n${item.chunk}`)
    .join("\n\n");

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        max_completion_tokens: 1000,
        messages: [
          {
            role: "system",
            content:
              "Tu réponds uniquement à partir des morceaux de document fournis. Si la réponse n'y est pas, dis exactement : Ce n'est pas dans le document. N'invente rien. Réponds en français, simplement.",
          },
          {
            role: "user",
            content: `Morceaux du document :\n${context}\n\nQuestion : ${question}`,
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    console.error("Groq chat:", response.status, await response.text());
    return Response.json({ error: "Erreur IA" }, { status: 500 });
  }

  const data = await response.json();
  return Response.json({ answer: data.choices[0].message.content });
}
