import type { ChangeEvent } from "react";

import { HeroTile } from "./HeroTile";
import type { VariantTheme } from "./types";

interface HeroSectionProps {
  theme: VariantTheme;
  onCreateBlank?: () => void;
  onUpload?: (file: File) => void;
}

export function HeroSection({ theme, onCreateBlank, onUpload }: HeroSectionProps) {
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onUpload) onUpload(file);
  };

  return (
    <div className="mb-7 bg-[#fafafa] px-12 pb-4 pt-[30px]">
      <div className="flex">
        <HeroTile
          label="Blank"
          accent={theme.accent}
          accentBorder={theme.accentBorder}
          onClick={onCreateBlank}
          icon={<PlusIcon color={theme.accent} />}
        />
        <HeroTile
          as="label"
          label="Upload"
          accent={theme.accent}
          accentBorder={theme.accentBorder}
          icon={<FolderIcon color={theme.accent} />}
        >
          <input
            type="file"
            className="absolute -left-[9999px] h-7 w-72"
            onChange={handleFileChange}
          />
        </HeroTile>
      </div>
    </div>
  );
}

function PlusIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 5v14M5 12h14"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FolderIcon({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        d="M3.5 7.5a1.5 1.5 0 011.5-1.5h4l2 2h8a1.5 1.5 0 011.5 1.5v8a1.5 1.5 0 01-1.5 1.5H5a1.5 1.5 0 01-1.5-1.5v-10z"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
