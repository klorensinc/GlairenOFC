import { SmartModelRouter } from './router.js';
import { ToolEngine } from './tools.js';
import { VoiceMediaStudio } from './voice_media.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonResponse = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });

    try {
      if (path === "/api/chat" && request.method === "POST") {
        const { message, model_id, skill_id, history = [] } = await request.json();
        const router = new SmartModelRouter(env.DB, env);
        const toolEngine = new ToolEngine(env.DB);

        let systemPrompt = "San Glairen ekosisteminin agilli komakcisisasan.";
        let allowedTools = null;

        if (skill_id) {
          const skill = await env.DB.prepare("SELECT * FROM skills WHERE id = ?").bind(skill_id).first();
          if (skill) {
            systemPrompt = skill.system_prompt;
            allowedTools = JSON.parse(skill.allowed_tools || "[]");
          }
        }

        const tools = await toolEngine.getActiveTools(allowedTools);
        const fullMessages = [
          { role: "system", content: systemPrompt },
          ...history,
          { role: "user", content: message }
        ];

        let result = await router.routeChat(fullMessages, model_id, tools);

        if (result.tool_calls && result.tool_calls.length > 0) {
          fullMessages.push({ role: "assistant", content: result.content, tool_calls: result.tool_calls });
          
          for (const call of result.tool_calls) {
            const args = JSON.parse(call.function.arguments || "{}");
            const toolOutput = await toolEngine.executeTool(call.function.name, args);
            fullMessages.push({
              role: "tool",
              tool_call_id: call.id,
              content: toolOutput
            });
          }
          result = await router.routeChat(fullMessages, model_id);
        }

        return jsonResponse(result);
      }

      if (path === "/api/providers" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT id, name, base_url, provider_type, is_active, priority FROM api_providers").all();
        return jsonResponse(results);
      }

      if (path === "/api/providers" && request.method === "POST") {
        const { name, base_url, api_key, provider_type = "llm", model_slug, display_name } = await request.json();
        const providerId = crypto.randomUUID();
        
        await env.DB.prepare(
          "INSERT INTO api_providers (id, name, base_url, api_key, provider_type) VALUES (?, ?, ?, ?, ?)"
        ).bind(providerId, name, base_url, api_key || "", provider_type).run();

        if (model_slug && provider_type === "llm") {
          await env.DB.prepare(
            "INSERT INTO models (id, provider_id, model_slug, display_name) VALUES (?, ?, ?, ?)"
          ).bind(crypto.randomUUID(), providerId, model_slug, display_name || model_slug).run();
        }

        return jsonResponse({ success: true, providerId });
      }

      if (path === "/api/models" && request.method === "GET") {
        const { results } = await env.DB.prepare(`
          SELECT m.id, m.display_name, m.model_slug, m.status, p.name as provider_name 
          FROM models m JOIN api_providers p ON m.provider_id = p.id
        `).all();
        return jsonResponse(results);
      }

      if (path === "/api/studio" && request.method === "POST") {
        const { type, payload } = await request.json();
        const studio = new VoiceMediaStudio(env.DB);
        const output = await studio.processRequest(type, payload);
        return jsonResponse(output);
      }

      if (path === "/api/skills" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM skills WHERE is_active = 1").all();
        return jsonResponse(results);
      }

      return new Response("Not Found", { status: 404 });
    } catch (error) {
      return jsonResponse({ error: error.message }, 500);
    }
  }
};
