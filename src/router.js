
export class SmartModelRouter {
  constructor(db, env) {
    this.db = db;
    this.env = env;
  }

  async routeChat(messages, requestedModelId = null, tools = []) {
    const query = `
      SELECT m.*, p.base_url, p.api_key, p.name as provider_name
      FROM models m
      JOIN api_providers p ON m.provider_id = p.id
      WHERE p.is_active = 1 AND m.status != 'offline'
      ORDER BY p.priority ASC
    `;

    const { results: availableModels } =
      await this.db.prepare(query).all();

    if (!availableModels || availableModels.length === 0) {
      throw new Error(
        "Aktiv model və ya API provayderi tapılmadı."
      );
    }

    let queue = [...availableModels];

    if (requestedModelId) {
      const targetIndex = queue.findIndex(
        m => m.id === requestedModelId
      );

      if (targetIndex > -1) {
        const [target] = queue.splice(targetIndex, 1);
        queue.unshift(target);
      }
    }

    let lastError = null;

    for (const model of queue) {
      try {
        const response = await this.callProvider(
          model,
          messages,
          tools
        );

        await this.db.prepare(
          "UPDATE models SET status = 'healthy', last_checked = CURRENT_TIMESTAMP WHERE id = ?"
        ).bind(model.id).run();

        return {
          ...response,
          model_used: `${model.provider_name}/${model.model_slug}`
        };

      } catch (err) {
        lastError = err;

        const newStatus = err.message.includes("429")
          ? "rate_limited"
          : "offline";

        await this.db.prepare(
          "UPDATE models SET status = ?, last_checked = CURRENT_TIMESTAMP WHERE id = ?"
        ).bind(newStatus, model.id).run();

        console.warn(
          `[Router Fallback] ${model.model_slug} uğursuz oldu: ${err.message}`
        );
      }
    }

    throw new Error(
      `Bütün ehtiyat modellər uğursuz oldu. Son xəta: ${lastError?.message}`
    );
  }

  async callProvider(model, messages, tools) {
    const endpoint =
      `${model.base_url.replace(/\/$/, '')}/chat/completions`;

    const headers = {
      "Content-Type": "application/json"
    };

    const apiKey = model.provider_id === "groq"
      ? this.env.GROQ_API_KEY
      : model.api_key;

    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    const payload = {
      model: model.model_slug,
      messages: messages,
      temperature: 0.7
    };

    if (tools && tools.length > 0) {
      payload.tools = tools;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`HTTP ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const choice = data.choices?.[0];

    return {
      content: choice?.message?.content || "",
      tool_calls: choice?.message?.tool_calls || null,
      tokens: data.usage?.total_tokens || 0
    };
  }
}
