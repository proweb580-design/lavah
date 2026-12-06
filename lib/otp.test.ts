import assert from "node:assert/strict"
import { test } from "node:test"

import { hashOtp, newOtpCode, sameHash } from "./otp"

test("код: 6 цифр, с ведущими нулями", () => {
  for (let i = 0; i < 200; i++) assert.match(newOtpCode(), /^\d{6}$/)
})

test("хеш кода привязан к секрету и номеру", () => {
  const h = hashOtp("s", "+998901234567", "012345")
  assert.ok(sameHash(h, hashOtp("s", "+998901234567", "012345")))
  assert.ok(!sameHash(h, hashOtp("s", "+998901234568", "012345")))
  assert.ok(!sameHash(h, hashOtp("other", "+998901234567", "012345")))
  assert.ok(!sameHash(h, hashOtp("s", "+998901234567", "012346")))
  assert.ok(!sameHash(h, "abcd"))
})
