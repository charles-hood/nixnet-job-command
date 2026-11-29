"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

// The app is dark only for now, matching the original UI. Drop forcedTheme to bring back light mode.
function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider attribute="class" forcedTheme="dark" disableTransitionOnChange {...props}>
      {children}
    </NextThemesProvider>
  )
}

export { ThemeProvider }
