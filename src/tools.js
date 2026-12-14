export class ToolEngine {
  constructor(db) {
    this.db = db;
  }

  async getActiveTools(allowedToolNames = null) {
    const { results } = await this.db.prepare("SELECT * FROM plugins_registry WHERE enabled = 1").all();
    
    return results
      .filter(p => !allowedToolNames || allowedToolNames.includes(p.name))
      .map(plugin => ({
        type: "function",
        function: {
          name: plugin.name,
          description: `Plugin v${plugin.version}`,
          parameters: JSON.parse(plugin.schema_json)
        }
      }));
  }

  async executeTool(toolName, args) {
    const plugin = await this.db.prepare("SELECT * FROM plugins_registry WHERE name = ? AND enabled = 1")
      .bind(toolName).first();

    if (!plugin) {
      return JSON.stringify({ error: `Alat tapilmadi va ya deaktivdir: ${toolName}` });
    }

    if (!plugin.endpoint_url) {
      return JSON.stringify({ error: `${toolName} ucun icra endpoint-i tayin edilmayib.` });
    }

    try {
      const res = await fetch(plugin.endpoint_url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: toolName, arguments: args })
      });
      return await res.text();
    } catch (e) {
      return JSON.stringify({ error: `Icra xatasi (${toolName}): ${e.message}` });
    }
  }
}
