export class VoiceMediaStudio {
  constructor(db) {
    this.db = db;
  }

  async processRequest(type, payload) {
    const provider = await this.db.prepare(
      "SELECT * FROM api_providers WHERE provider_type = ? AND is_active = 1 ORDER BY priority ASC LIMIT 1"
    ).bind(type).first();

    if (!provider) {
      throw new Error(`Aktiv '${type}' provayderi tapilmadi. Zahmat olmasa API Management-dan qosun.`);
    }

    const headers = { "Content-Type": "application/json" };
    if (provider.api_key) {
      headers["Authorization"] = `Bearer ${provider.api_key}`;
    }

    const res = await fetch(provider.base_url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      throw new Error(`Voice/Media Server Xatasi: ${res.status}`);
    }

    return await res.json();
  }
}
