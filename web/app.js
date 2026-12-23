import { createAuth0Client } from "/auth0.js"

const $ = id => document.getElementById(id)
const { domain, clientId, audience } = await (await fetch("/config")).json()

const auth0 = await createAuth0Client({
  domain, clientId,
  authorizationParams: {
    audience, scope: "openid profile read:todos write:todos",
    connection: "google-oauth2", redirect_uri: location.origin
  }
})

// Back from Google: finish the sign-in and clean the address bar.
if (location.search.includes("code=") && location.search.includes("state=")) {
  await auth0.handleRedirectCallback()
  history.replaceState({}, "", "/")
}

// Every call to the API carries the access token.
async function api(path, options = {}) {
  const token = await auth0.getTokenSilently()
  const response = await fetch(path, {
    ...options,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }
  })
  const body = response.status === 204 ? null : await response.json()
  if (!response.ok) throw Error(response.status + "  " + (body.permission ? body.error + ": " + body.permission : body.error))
  return body
}

const known = new Set()
function draw(todos, first) {
  $("count").textContent = todos.filter(t => !t.done).length + " open"
  $("list").replaceChildren(...todos.map(todo => {
    const row = document.createElement("li")
    row.className = (todo.done ? "done " : "") + (!first && !known.has(todo.id) ? "new" : "")
    known.add(todo.id)
    const check = Object.assign(document.createElement("input"), { type: "checkbox", checked: !!todo.done })
    check.setAttribute("aria-label", todo.title)
    check.onchange = () => run(() => api("/todos/" + todo.id, { method: "PATCH", body: JSON.stringify({ done: check.checked }) }))
    const title = Object.assign(document.createElement("span"), { className: "title", textContent: todo.title })
    const by = Object.assign(document.createElement("span"), {
      className: "by " + todo.added_by, textContent: todo.added_by === "agent" ? "Added by my agent" : "Added by me"
    })
    const remove = Object.assign(document.createElement("button"), { className: "quiet", textContent: "✕", title: "Delete" })
    remove.onclick = () => run(() => api("/todos/" + todo.id, { method: "DELETE" }))
    row.append(check, title, by, remove)
    return row
  }))
}

let last = ""
async function refresh() {
  const todos = await api("/todos")
  const now = JSON.stringify(todos)
  if (now !== last) draw(todos, !last)
  last = now
}
async function run(action) {
  try { await action(); $("message").textContent = ""; await refresh() }
  catch (error) { $("message").textContent = error.message; last = ""; }
}

if (await auth0.isAuthenticated()) {
  const user = await auth0.getUser()
  $("name").textContent = user.given_name || user.name
  $("photo").src = user.picture
  $("account").hidden = $("app").hidden = false

  const claims = JSON.parse(atob((await auth0.getTokenSilently()).split(".")[1].replaceAll("-", "+").replaceAll("_", "/")))
  for (const key of ["iss", "sub", "azp", "aud", "exp", "scope"]) {
    const value = Array.isArray(claims[key]) ? claims[key][0] : claims[key]
    $("claims").append(
      Object.assign(document.createElement("dt"), { textContent: key }),
      Object.assign(document.createElement("dd"), { textContent: value })
    )
  }
  await run(async () => {})
  setInterval(() => refresh().catch(() => {}), 2000)
} else {
  $("welcome").hidden = false
}

$("login").onclick = () => auth0.loginWithRedirect()
$("logout").onclick = () => auth0.logout({ logoutParams: { returnTo: location.origin } })
$("add").onsubmit = event => {
  event.preventDefault()
  const title = $("title").value.trim()
  if (title) run(async () => {
    await api("/todos", { method: "POST", body: JSON.stringify({ title }) })
    $("title").value = ""
  })
}
