import { extractText, getDocumentProxy } from "unpdf";

async function callGroq(system: string, user: string) {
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
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    }
  );

  if (!response.ok) {
    console.error("Groq:", response.status, await response.text());
    throw new Error("Erreur IA");
  }

  const data = await response.json();
  return data.choices[0].message.content as string;
}

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return Response.json({ error: "Aucun fichier" }, { status: 400 });
  }
  if (file.type !== "application/pdf") {
    return Response.json({ error: "PDF uniquement" }, { status: 400 });
  }
  if (file.size > 50 * 1024 * 1024) {
    return Response.json({ error: "Fichier trop gros" }, { status: 400 });
  }

  const buffer = await file.arrayBuffer();
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text, totalPages } = await extractText(pdf, { mergePages: true });

  // 1. Découper en morceaux de 12000 caractères
  const chunkSize = 6000;
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize));
  }

  // 2. Choisir maximum 6 morceaux répartis dans tout le document
  const maxChunks = 4;
  let selected = chunks;
  if (chunks.length > maxChunks) {
    selected = [];
    for (let i = 0; i < maxChunks; i++) {
      const index = Math.floor((i * chunks.length) / maxChunks);
      selected.push(chunks[index]);
    }
  }

  console.log(
    `Pages: ${totalPages}, caractères: ${text.length}, morceaux: ${chunks.length}, utilisés: ${selected.length}`
  );

  try {
    // 3. MAP : mini-résumé de chaque morceau, un par un
    const miniSummaries: string[] = [];
    for (let i = 0; i < selected.length; i++) {
      const mini = await callGroq(
        "Résume ce morceau de document en français, en 5 phrases maximum. Garde les noms, dates et chiffres importants. N'invente rien.",
        selected[i]
      );
      miniSummaries.push(`Morceau ${i + 1} : ${mini}`);
      console.log(`Morceau ${i + 1}/${selected.length} résumé`); await new Promise((r) => setTimeout(r, 15000));
    }

    // 4. REDUCE : résumé final à partir des mini-résumés
    const summary = await callGroq(
      "Tu résumes des documents en français. À partir des résumés de morceaux fournis, réponds avec : 1) Résumé en 5 points, 2) Dates importantes, 3) Montants ou chiffres importants. Si une info est absente, écris 'Non mentionné'. N'invente rien.",
      miniSummaries.join("\n\n")
    );

    (globalThis as any).docText = text;
    return Response.json({
      summary,
      text: "ok",
      pages: totalPages,
      characters: text.length,
    });
  } catch {
    return Response.json({ error: "Erreur IA" }, { status: 500 });
  }
}
