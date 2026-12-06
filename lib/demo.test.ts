import assert from "node:assert/strict"
import { test } from "node:test"

import { demoEnabled } from "./demo"

test("DEMO_MODE: true в любом написании включает, остальное нет", () => {
  for (const v of ["true", '"true"', "'true'", " TRUE ", "True"]) assert.equal(demoEnabled(v), true, v)
  for (const v of [undefined, "", "false", "1", "yes", '"false"']) assert.equal(demoEnabled(v), false, String(v))
})
