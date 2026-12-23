import { createMiddleware } from "hono/factory"
import { createRemoteJWKSet, jwtVerify } from "jose"

export type Env = {
  Bindings: { DB: D1Database; TENANT: string; IDENTITY: string; AUDIENCE: string; WEB_APP_ID: string }
  Variables: { user: { id: string; app: string; scopes: string[]; expires: number } }
}

// Authentication: is this token real, and who is it about?
export const checkToken = createMiddleware<Env>(async (c, next) => {
  const token = c.req.header("Authorization")?.replace("Bearer ", "")
  if (!token) return c.json({ error: "Sign in first" }, 401, { "WWW-Authenticate": "Bearer" })

  const keys = createRemoteJWKSet(new URL(c.env.IDENTITY + "/.well-known/jwks.json"))
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: c.env.IDENTITY + "/",
      audience: c.env.AUDIENCE,
      algorithms: ["RS256"],
      requiredClaims: ["sub", "exp"]
    })
    c.set("user", {
      id: payload.sub!,
      app: payload.azp === c.env.WEB_APP_ID ? "web" : "agent",
      scopes: String(payload.scope ?? "").split(" "),
      expires: payload.exp!
    })
  } catch {
    return c.json({ error: "Invalid token" }, 401, { "WWW-Authenticate": 'Bearer error="invalid_token"' })
  }
  await next()
})

// Authorization: does this token allow this operation?
export const need = (permission: string) => createMiddleware<Env>(async (c, next) => {
  if (!c.var.user.scopes.includes(permission)) {
    return c.json({ error: "Missing permission", permission }, 403)
  }
  await next()
})
