import createMiddleware from "next-intl/middleware"

import { routing } from "./i18n/routing"

export default createMiddleware(routing)

export const config = {
  // Админка и API без префикса языка.
  matcher: "/((?!api|admin|_next|_vercel|.*\\..*).*)",
}
