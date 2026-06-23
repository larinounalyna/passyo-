import { getAccessToken } from "@/lib/auth-constants";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/chatbot`;

export async function createChatSession(title: string) {
  const token = getAccessToken();

  const res = await fetch(`${API_URL}/sessions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ title }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  return res.json();
}

export async function sendChatMessage(sessionId: number, message: string) {
  const token = getAccessToken();

  const res = await fetch(`${API_URL}/sessions/${sessionId}/message`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      content: message,
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  return res.json();
}
