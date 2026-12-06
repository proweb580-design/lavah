import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"

import { clickAmountToTiyin, clickPayUrl, clickSign, clickSignValid, paymeAuthorized, paymeCheckoutUrl } from "./payments"

test("Payme: ссылка как в документации (base64 от m;ac.order_id;a)", () => {
  const url = paymeCheckoutUrl({ merchantId: "587f72c72cac0d162c722ae2", orderId: "197", amount: 500, returnUrl: "https://x.uz/o", lang: "ru", test: false })
  const decoded = Buffer.from(url.replace("https://checkout.paycom.uz/", ""), "base64").toString()
  assert.equal(decoded, "m=587f72c72cac0d162c722ae2;ac.order_id=197;a=500;c=https://x.uz/o;l=ru")
  assert.ok(paymeCheckoutUrl({ merchantId: "m", orderId: "1", amount: 1, returnUrl: "r", lang: "uz", test: true }).startsWith("https://test.paycom.uz/"))
})

test("Payme: авторизация только с логином Paycom и верным ключом", () => {
  const ok = `Basic ${Buffer.from("Paycom:secret").toString("base64")}`
  assert.ok(paymeAuthorized(ok, "secret"))
  assert.ok(!paymeAuthorized(ok, "other"))
  assert.ok(!paymeAuthorized(`Basic ${Buffer.from("Login:secret").toString("base64")}`, "secret"))
  assert.ok(!paymeAuthorized(null, "secret"))
  assert.ok(!paymeAuthorized("Bearer x", "secret"))
})

test("Click: подпись prepare и complete по формулам из документации", () => {
  const base = { click_trans_id: "111", service_id: "22", merchant_trans_id: "1001", amount: "76000.00", sign_time: "2026-12-04 10:00:00" }
  const prepare = { ...base, action: "0" }
  assert.equal(clickSign(prepare, "KEY"), createHash("md5").update("11122KEY100176000.0002026-12-04 10:00:00").digest("hex"))
  const complete = { ...base, action: "1", merchant_prepare_id: "5" }
  assert.equal(clickSign(complete, "KEY"), createHash("md5").update("11122KEY1001576000.0012026-12-04 10:00:00").digest("hex"))
  assert.ok(clickSignValid({ ...prepare, sign_string: clickSign(prepare, "KEY") }, "KEY"))
  assert.ok(!clickSignValid({ ...prepare, amount: "1.00", sign_string: clickSign(prepare, "KEY") }, "KEY"))
  assert.ok(!clickSignValid({ ...prepare, sign_string: "" }, "KEY"))
})

test("Click: сумма в сумах переводится в тийины, мусор отклоняется", () => {
  assert.equal(clickAmountToTiyin("76000"), 7_600_000)
  assert.equal(clickAmountToTiyin("76000.50"), 7_600_050)
  assert.equal(clickAmountToTiyin("1e5"), null)
  assert.equal(clickAmountToTiyin("-1"), null)
  assert.ok(clickPayUrl({ serviceId: "1", merchantId: "2", orderId: "1001", amount: 7_600_000, returnUrl: "https://x.uz" }).includes("amount=76000.00"))
})
