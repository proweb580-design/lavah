/** DEMO_MODE включён? Терпимо к кавычкам, пробелам и регистру: в панели Vercel часто вписывают "true" с кавычками. */
export const demoEnabled = (value = process.env.DEMO_MODE) => /^\s*["']?true["']?\s*$/i.test(value ?? "")
