export async function POST(req: Request) {
  const { question, text } = await req.json();

  if (!question || !text) {
    return Response.json({ error: "Question ou document manquant" }, { status: 400 });
  }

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
              "Tu réponds uniquement à partir du document fourni. Si la réponse n'est pas dans le document, dis exactement : Ce n'est pas dans le document. N'invente rien. Réponds en français, simplement.",
          },
          {
            role: "user",
            content: `Document :\n${text.slice(0, 12000)}\n\nQuestion : ${question}`,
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