// Page size configurations at 96 DPI.
// Formula: inches * 96 = pixels.

export interface PageSize {
  id: string;
  name: string;
  width: number;
  height: number;
  displayWidth: string;
  displayHeight: string;
}

export const PAGE_SIZES: Record<string, PageSize> = {
  LETTER: {
    id: "letter",
    name: "Letter",
    width: 816,
    height: 1056,
    displayWidth: '8.5"',
    displayHeight: '11"',
  },
  LEGAL: {
    id: "legal",
    name: "Legal",
    width: 816,
    height: 1344,
    displayWidth: '8.5"',
    displayHeight: '14"',
  },
  EXECUTIVE: {
    id: "executive",
    name: "Executive",
    width: 696,
    height: 1008,
    displayWidth: '7.25"',
    displayHeight: '10.5"',
  },
  A4: {
    id: "a4",
    name: "A4",
    width: 794,
    height: 1123,
    displayWidth: '8.269"',
    displayHeight: '11.694"',
  },
  A5: {
    id: "a5",
    name: "A5",
    width: 559,
    height: 794,
    displayWidth: '5.827"',
    displayHeight: '8.269"',
  },
};

export const DEFAULT_PAGE_SIZE: PageSize = PAGE_SIZES.A4;
export const PAGE_MARGIN = 96;

export interface PageMargins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const DEFAULT_MARGINS: PageMargins = {
  top: PAGE_MARGIN,
  right: PAGE_MARGIN,
  bottom: PAGE_MARGIN,
  left: PAGE_MARGIN,
};

export function getContentHeight(pageSize: PageSize, margins: PageMargins = DEFAULT_MARGINS): number {
  return pageSize.height - margins.top - margins.bottom;
}

export function getContentWidth(pageSize: PageSize, margins: PageMargins = DEFAULT_MARGINS): number {
  return pageSize.width - margins.left - margins.right;
}

export interface CustomPageSize extends PageSize {
  isCustom: true;
}

export function createCustomPageSize(
  widthInches: number,
  heightInches: number,
): CustomPageSize {
  return {
    id: "custom",
    name: "Custom",
    width: Math.round(widthInches * 96),
    height: Math.round(heightInches * 96),
    displayWidth: `${widthInches}"`,
    displayHeight: `${heightInches}"`,
    isCustom: true,
  };
}
