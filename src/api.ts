import { Hono } from "hono"
import { checkToken, need, type Env } from "./token"

const app = new Hono<Env>()

// Public. The web page reads this before anyone signs in.
app.get("/config", c => c.json({
  domain: c.env.TENANT, clientId: c.env.WEB_APP_ID, audience: c.env.AUDIENCE
}))

// Everything below needs a valid access token.
app.use("/me", checkToken)
app.use("/todos/*", checkToken)

app.get("/me", c => c.json(c.var.user))

app.get("/todos", need("read:todos"), async c => {
  const { results } = await c.env.DB
    .prepare("SELECT id, title, done, added_by FROM todos WHERE owner = ? ORDER BY id")
    .bind(c.var.user.id).all()
  return c.json(results)
})

app.post("/todos", need("write:todos"), async c => {
  const { title } = await c.req.json<{ title?: string }>()
  if (!title?.trim()) return c.json({ error: "A task needs a title" }, 400)
  const todo = await c.env.DB
    .prepare("INSERT INTO todos (owner, title, added_by) VALUES (?, ?, ?) RETURNING id, title, done, added_by")
    .bind(c.var.user.id, title.trim().slice(0, 200), c.var.user.app).first()
  return c.json(todo, 201)
})

app.patch("/todos/:id", need("write:todos"), async c => {
  const { done } = await c.req.json<{ done?: boolean }>()
  const todo = await c.env.DB
    .prepare("UPDATE todos SET done = ? WHERE id = ? AND owner = ? RETURNING id, title, done, added_by")
    .bind(done ? 1 : 0, c.req.param("id"), c.var.user.id).first()
  return todo ? c.json(todo) : c.json({ error: "No such task" }, 404)
})

app.delete("/todos/:id", need("write:todos"), async c => {
  await c.env.DB.prepare("DELETE FROM todos WHERE id = ? AND owner = ?")
    .bind(c.req.param("id"), c.var.user.id).run()
  return c.body(null, 204)
})

export default app
