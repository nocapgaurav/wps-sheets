import type { Metadata } from "next";
import { readFileSync } from "fs";
import { join } from "path";
import { getDateOverrideScript } from "@/launcher/dateOverride";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "WPS 365",
  description: "rl_wps — pixel-perfect clone of docs.wps.com.",
};

const gradeScript = readFileSync(
  join(process.cwd(), "public", "grade.js"),
  "utf-8",
).replace(/<\/script>/gi, "<\\/script>");

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dateScript = getDateOverrideScript();

  return (
    <html lang="en">
      <head>
        {dateScript ? (
          <script dangerouslySetInnerHTML={{ __html: dateScript }} />
        ) : null}
      </head>
      <body
        className="font-wps bg-wps-page text-wps-text"
        suppressHydrationWarning
      >
        <script dangerouslySetInnerHTML={{ __html: gradeScript }} />
        {children}
      </body>
    </html>
  );
}
