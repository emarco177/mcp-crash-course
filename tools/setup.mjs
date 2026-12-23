// Writes one Wrangler configuration per Worker into .runtime.
import fs from "node:fs"

const placeholder = value => !value || /\s|^your-/.test(value)

// mode: "local", "hosted" or "practice". only: "app" when just the TODO List app is needed.
export function setup(mode, only) {
  const base = Number(process.env.BASE_PORT || 8787)
  const file = fs.existsSync("settings.local.json") ? "settings.local.json" : "settings.example.json"
  const cfg = mode === "practice"
    ? { prefix: "practice-" + base, audience: "https://todo-list-api", webAppId: "practice-web", mcpAppId: "practice-mcp" }
    : JSON.parse(fs.readFileSync(file, "utf8"))
  const hosted = mode === "hosted"
  const require = (...names) => names.forEach(name => {
    if (placeholder(cfg[name])) throw Error(`Fill in "${name}" in settings.local.json first.`)
  })
  if (!/^[a-z][a-z0-9-]{2,30}$/.test(cfg.prefix)) throw Error("Choose a lowercase prefix.")
  if (mode !== "practice" && only !== "app") require("tenant", "webAppId", "mcpAppId")
  if (hosted) require("tenant", "webAppId", "subdomain", "database", ...(only === "app" ? [] : ["namespace"]))

  const origin = (role, offset) => hosted
    ? `https://${cfg.prefix}-${role}.${cfg.subdomain}.workers.dev`
    : "http://localhost:" + (base + offset)
  const ISSUER = origin("auth", 0), APP = origin("app", 1), RESOURCE = origin("mcp", 2) + "/mcp"
  const TENANT = mode === "practice" ? "localhost:" + (base + 3) : cfg.tenant
  const IDENTITY = (mode === "practice" ? "http://" : "https://") + TENANT
  const dir = ".runtime/" + mode

  function write(role, main, vars, extra) {
    fs.mkdirSync(`${dir}/${role}`, { recursive: true, mode: 0o700 })
    fs.writeFileSync(`${dir}/${role}/wrangler.jsonc`, JSON.stringify({
      name: `${cfg.prefix}-${role}`,
      main: `../../../src/${main}.ts`,
      compatibility_date: "2026-12-17",
      compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"],
      workers_dev: true, preview_urls: false,
      vars, ...extra
    }, null, 2) + "\n")
  }

  write("app", "api", { TENANT, IDENTITY, AUDIENCE: cfg.audience, WEB_APP_ID: cfg.webAppId }, {
    assets: { directory: "../../../web" },
    d1_databases: [{
      binding: "DB", database_name: `${cfg.prefix}-db`,
      database_id: hosted ? cfg.database : "local", migrations_dir: "../../../migrations"
    }]
  })
  if (only !== "app") {
    write("auth", "auth", { ISSUER, RESOURCE, API: APP, IDENTITY, AUDIENCE: cfg.audience, APP_ID: cfg.mcpAppId }, {
      kv_namespaces: [{ binding: "OAUTH_KV", id: hosted ? cfg.namespace : "local" }]
    })
    write("mcp", "mcp", { ISSUER, RESOURCE, API: APP }, {
      services: [{ binding: "AUTH_SERVER", service: `${cfg.prefix}-auth` }]
    })
    if (!hosted) {
      const secret = mode === "practice" ? "APP_SECRET=practice-only\n"
        : fs.existsSync(".dev.vars") ? fs.readFileSync(".dev.vars", "utf8") : ""
      if (!/^APP_SECRET=\S+\s*$/.test(secret)) throw Error("Put APP_SECRET=... in a file named .dev.vars")
      fs.writeFileSync(`${dir}/auth/.dev.vars`, secret, { mode: 0o600 })
    }
  }
  // The sign-in library for the web page.
  fs.copyFileSync("node_modules/@auth0/auth0-spa-js/dist/auth0-spa-js.production.esm.js", "web/auth0.js")
  return { dir, base, APP, ISSUER, RESOURCE }
}

if (process.argv[1].endsWith("setup.mjs")) {
  const only = process.argv.includes("app") ? "app" : undefined
  const { dir, APP, ISSUER, RESOURCE } = setup(process.argv.includes("--hosted") ? "hosted" : "local", only)
  console.log("Wrote", dir)
  console.log("TODO app        ", APP)
  if (!only) {
    console.log("Auth0 callback  ", ISSUER + "/callback")
    console.log("MCP server      ", RESOURCE)
  }
}
