"use client";

import { useState } from "react";

import { ChevronUpIcon } from "@/launcher/ui/icons/AppIcons";

import { CreateFileCard } from "./CreateFileCard";
import { HeroBackground } from "./HeroBackground";

export function HeroSection() {
  const [open, setOpen] = useState(true);

  return (
    <section className="relative isolate mx-6 mt-4 overflow-hidden rounded-lg bg-wps-bg-card px-8 pb-8 pt-7">
      <HeroBackground />

      <div className="relative z-10">
        <h2 className="text-[20px] font-bold text-wps-text-primary">
          Welcome to WPS 365
        </h2>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="mt-6 flex items-center gap-1 text-[14px] font-semibold text-wps-text-primary"
          aria-expanded={open}
        >
          <span>Create File</span>
          <ChevronUpIcon
            className={`h-4 w-4 text-wps-text-secondary transition-transform ${
              open ? "" : "rotate-180"
            }`}
          />
        </button>

        {open ? (
          <div className="mt-4 flex flex-wrap gap-4">
            <CreateFileCard kind="docs" label="Docs" />
            <CreateFileCard kind="sheets" label="Sheets" />
            <CreateFileCard kind="slides" label="Slides" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
