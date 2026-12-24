import { extractText, getDocumentProxy } from "unpdf";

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
  const { text } = await extractText(pdf, { mergePages: true });

  const cleanText = text.slice(0, 12000);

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
        max_completion_tokens: 2000,
        messages: [
          {
            role: "system",
            content:
              "Tu résumes des documents en français. Réponds avec : 1) Résumé en 5 points, 2) Dates importantes, 3) Montants ou chiffres importants. Si une info est absente, écris 'Non mentionné'. N'invente rien.",
          },
          { role: "user", content: cleanText },
        ],
      }),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    console.error("Groq status:", response.status);
    console.error("Groq detail:", detail);
    console.error("Texte extrait, longueur:", cleanText.length);
    return Response.json({ error: "Erreur IA" }, { status: 500 });
  }

  const data = await response.json();
  return Response.json({
    summary: data.choices[0].message.content,
    text: cleanText,
  });
}
