import type { Metadata, Viewport } from "next"

import "./globals.css"
import { AppShell } from "@/components/app-shell"
import { DialogHost } from "@/components/dialogs"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

// Branding is a runtime setting: the shell reads app name and logo from /api/stats.
export const metadata: Metadata = {
  title: "NixNet Job Command",
  icons: { icon: "/favicon.svg", apple: "/logo.svg" },
  manifest: "/manifest.webmanifest",
}

export const viewport: Viewport = {
  themeColor: "#0b0f12",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark antialiased">
      <body className="font-sans">
        <ThemeProvider>
          <TooltipProvider>
            <AppShell>{children}</AppShell>
            <DialogHost />
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
