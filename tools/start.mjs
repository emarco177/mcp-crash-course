// Starts the Workers on this computer with Wrangler.
import { spawn, execFileSync } from "node:child_process"
import { setTimeout as pause } from "node:timers/promises"
import fs from "node:fs"
import net from "node:net"
import { resolve } from "node:path"
import { setup } from "./setup.mjs"

const wrangler = "node_modules/wrangler/bin/wrangler.js"

export async function launch(mode = "local", only) {
  const { dir, base } = setup(mode, only)
  const registry = resolve(dir, "registry-" + process.pid)
  fs.mkdirSync(registry, { recursive: true, mode: 0o700 })
  const env = { ...process.env, WRANGLER_REGISTRY_PATH: registry, WRANGLER_SEND_METRICS: "false", WRANGLER_WRITE_LOGS: "false" }
  const children = []
  const stop = () => children.forEach(c => { if (c.exitCode === null) c.kill("SIGTERM") })
  process.once("SIGINT", stop)
  process.once("SIGTERM", stop)

  try {
    // Create the todos table in the local database.
    const name = JSON.parse(fs.readFileSync(`${dir}/app/wrangler.jsonc`, "utf8")).d1_databases[0].database_name
    execFileSync(process.execPath, [wrangler, "d1", "migrations", "apply", name, "--local",
      "-c", `${dir}/app/wrangler.jsonc`, "--persist-to", `${dir}/state-app`],
      { env: { ...env, CI: "1" }, stdio: process.env.LAB_DEBUG ? "inherit" : "pipe" })

    const workers = [["app", 1, "/config", 200], ["auth", 0, "/.well-known/oauth-authorization-server", 200], ["mcp", 2, "/mcp", 401]]
    for (const [role, offset, path, expected] of only === "app" ? workers.slice(0, 1) : workers) {
      const port = base + offset
      await new Promise((yes, no) => {
        const probe = net.createServer()
        probe.once("error", () => no(Error(`Port ${port} is busy. Stop the other copy first.`)))
        probe.listen(port, "127.0.0.1", () => probe.close(yes))
      })
      const child = spawn(process.execPath, [wrangler, "dev", "-c", `${dir}/${role}/wrangler.jsonc`, "--local",
        "--port", String(port), "--inspector-port", String(port + 600), "--persist-to", `${dir}/state-${role}`, "--log-level", "error"],
        { stdio: ["ignore", "pipe", "pipe"], env })
      children.push(child)
      for (const stream of [child.stdout, child.stderr])
        stream.on("data", text => { if (process.env.LAB_DEBUG) process.stderr.write(text) })

      const deadline = Date.now() + 120_000
      let status
      while (status !== expected) {
        if (child.exitCode !== null) throw Error(`${role} stopped. Run again with LAB_DEBUG=1 to see why.`)
        if (Date.now() > deadline) throw Error(`${role} did not start. Run again with LAB_DEBUG=1 to see why.`)
        const response = await fetch(`http://localhost:${port}${path}`, { signal: AbortSignal.timeout(3000) }).catch(() => null)
        status = response?.status
        await response?.body?.cancel()
        if (status !== expected) await pause(250)
      }
      console.log({ app: "TODO app            ", auth: "Authorization server", mcp: "MCP server          " }[role],
        `http://localhost:${port}${role === "mcp" ? "/mcp" : ""}`)
    }
    return stop
  } catch (error) { stop(); throw error }
}

if (process.argv[1].endsWith("start.mjs")) {
  await launch("local", process.argv.includes("app") ? "app" : undefined)
    .catch(error => { console.error(error.message); process.exit(1) })
}
