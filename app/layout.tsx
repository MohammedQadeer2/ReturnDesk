import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ReturnDesk - Returns Management System',
  description: 'Manage customer return requests efficiently',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
