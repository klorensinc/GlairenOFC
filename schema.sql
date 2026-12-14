-- 1. API Provayderlari va Acarlarin Idaraedilmasi (API Management)
CREATE TABLE IF NOT EXISTS api_providers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    base_url TEXT NOT NULL,
    api_key TEXT,
    provider_type TEXT DEFAULT 'llm',
    is_active INTEGER DEFAULT 1,
    priority INTEGER DEFAULT 10,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Modallar va Smart Router Konfiqurasiyasi
CREATE TABLE IF NOT EXISTS models (
    id TEXT PRIMARY KEY,
    provider_id TEXT NOT NULL,
    model_slug TEXT NOT NULL,
    display_name TEXT NOT NULL,
    capabilities TEXT DEFAULT 'chat',
    context_window INTEGER DEFAULT 8192,
    is_free INTEGER DEFAULT 1,
    fallback_model_id TEXT,
    status TEXT DEFAULT 'healthy',
    last_checked DATETIME,
    FOREIGN KEY (provider_id) REFERENCES api_providers(id) ON DELETE CASCADE
);

-- 3. Sohbat Sessiyalari va Mesajlar (Command Center)
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    title TEXT DEFAULT 'Yeni Sohbat',
    active_model_id TEXT,
    active_skill_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    model_used TEXT,
    tokens_used INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
);

-- 4. Bacariqlar, Alatlar va Plaginlar (Skills, Tools & Registry)
CREATE TABLE IF NOT EXISTS skills (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    system_prompt TEXT NOT NULL,
    allowed_tools TEXT DEFAULT '[]',
    is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS plugins_registry (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    version TEXT DEFAULT '1.0.0',
    endpoint_url TEXT,
    schema_json TEXT NOT NULL,
    enabled INTEGER DEFAULT 1
);

-- 5. Prompt Kitabxanasi (Prompt Library)
CREATE TABLE IF NOT EXISTS prompt_library (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'Umumi',
    content TEXT NOT NULL,
    variables TEXT DEFAULT '[]',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
