import { createServer } from "node:http"

// Отвечает как Eskiz на вход и отправку, SMS никуда не уходят.
createServer((req, res) => {
  req.resume()
  const json = (body: object) =>
    res
      .writeHead(200, { "content-type": "application/json" })
      .end(JSON.stringify(body))
  if (req.url === "/api/health") return json({ ok: true })
  if (req.method === "POST" && req.url === "/api/auth/login")
    return json({ data: { token: "e2e-token" } })
  if (req.method === "POST" && req.url === "/api/message/sms/send")
    return json({ status: "waiting" })
  res.writeHead(404).end()
}).listen(3101, "127.0.0.1")
