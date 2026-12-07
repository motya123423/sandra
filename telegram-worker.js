export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405, headers: cors });
    }

    let data;
    try {
      data = await request.json();
    } catch {
      return new Response("Bad request", { status: 400, headers: cors });
    }

    const activityText =
      data.activity === "active"
        ? "активный"
        : data.activity === "passive"
          ? "пассивный"
          : "";

    const lines = [
      "💌 Новый ответ на приглашение",
      activityText ? `Настроение: ${activityText}` : "",
      data.place ? `Место: ${data.place}` : "",
      data.cuisine ? `Кухня: ${data.cuisine}` : "",
      data.day ? `День: ${data.day}` : "",
      data.time ? `Время: ${data.time}` : "",
    ].filter(Boolean);

    const telegram = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: lines.join("\n"),
        }),
      },
    );

    return new Response(telegram.ok ? "ok" : "error", {
      status: telegram.ok ? 200 : 502,
      headers: cors,
    });
  },
};
