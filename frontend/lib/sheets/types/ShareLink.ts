// Per-workbook Share settings — mirrors backend schemas/share_link.py 1:1.

export type ShareAccessScope = "everyone" | "specific";
export type SharePermission = "edit" | "comment" | "view";
export type ShareExpiry = "7d" | "30d" | "never";

export interface ShareLink {
  id: number;
  workbook_id: number;
  is_active: boolean;
  access_scope: ShareAccessScope;
  permission: SharePermission;
  expiry: ShareExpiry;
  allow_recent_visitors: boolean;
  allow_viewer_download: boolean;
  allow_request_edit: boolean;
  allow_add_delete_sheets: boolean;
  link_token: string;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface ShareLinkUpdate {
  is_active?: boolean;
  access_scope?: ShareAccessScope;
  permission?: SharePermission;
  expiry?: ShareExpiry;
  allow_recent_visitors?: boolean;
  allow_viewer_download?: boolean;
  allow_request_edit?: boolean;
  allow_add_delete_sheets?: boolean;
}
