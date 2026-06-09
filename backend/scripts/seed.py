"""Master database seeder - orchestrates all seeding operations.

Run with: uv run python scripts/seed.py
Options:
  --reset    Clear existing data before seeding
"""

import argparse
import sys
from pathlib import Path

# Add backend to Python path
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.common.db.session import SessionLocal


def clear_database(db):
    """Clear all data from seed-tracked tables. Skips tables that do not exist (e.g. migrations not run)."""
    from sqlalchemy.exc import OperationalError

    from app.launcher.models import DummyRlEnvMockTable, File
    from app.sheets.models import (
        Cell,
        CellFormat,
        MergedRange,
        Sheet,
        Workbook,
    )
    from app.sheets.models.checkbox import Checkbox as Checkbox
    from app.sheets.models.dashboard import Dashboard as Dashboard
    from app.sheets.models.dashboard_chart import DashboardChart as DashboardChart
    from app.sheets.models.document_watermark import DocumentWatermark as DocumentWatermark
    from app.sheets.models.local_file_embed import LocalFileEmbed as LocalFileEmbed
    from app.sheets.models.hyperlink import Hyperlink as Hyperlink
    from app.sheets.models.image import Image as Image
    from app.sheets.models.symbol_insert_history import SymbolInsertHistory as SymbolInsertHistory

    print("⚠️  Clearing existing data...")

    tables_to_clear = [
        SymbolInsertHistory,
        LocalFileEmbed,
        Image,
        Hyperlink,
        Checkbox,
        DocumentWatermark,
        DashboardChart,
        Dashboard,
        Cell,
        MergedRange,
        Sheet,
        CellFormat,
        Workbook,
        DummyRlEnvMockTable,
        File,
    ]
    for model in tables_to_clear:
        try:
            db.query(model).delete()
        except OperationalError as e:
            if "no such table" in str(e).lower():
                print(f"    ⚠ Skipping {model.__tablename__} (table does not exist; run migrations first)")
            else:
                raise

    db.commit()
    print("    ✓ Database cleared")


def seed_files(db) -> None:
    """Seed the `files` table from `app/launcher/seed_data/files.py`."""
    from sqlalchemy import select

    from app.launcher.models import File
    from app.launcher.seed_data.files import SEED_FILES

    # User identity stays in sync with wps_service.
    OWNER_ID = 747887098
    OWNER_NAME = "Kushal Talati"

    inserted = 0
    skipped = 0
    for fx in SEED_FILES:
        existing = db.execute(
            select(File).where(File.fileid == fx["fileid"])
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        db.add(
            File(
                fileid=fx["fileid"],
                name=fx["name"],
                app_type=fx["app_type"],
                ext=fx["ext"],
                size=fx["size"],
                sha1="c60fb75ef3d53bdf709af832711b3c75",
                groupid=5058349600,
                file_src="MyCloudDocuments",
                group_type="special",
                owner_id=OWNER_ID,
                owner_name=OWNER_NAME,
                roamingid=fx["roamingid"],
                operation="open",
                mtime=fx["mtime"],
            )
        )
        inserted += 1

    print(f"    ✓ files: inserted {inserted}, skipped {skipped} (already present)")


def seed_sheets_entities(db) -> None:
    """Seed Workbook, Sheet, CellFormat, Cell, and MergedRange tables."""
    from sqlalchemy import select

    from app.sheets.models import Cell, CellFormat, MergedRange, PivotTable, Sheet, Workbook
    from app.sheets.seed_data.sheets_entities import (
        SEED_CELL_FORMATS,
        SEED_CELLS,
        SEED_MERGED_RANGES,
        SEED_PIVOT_TABLES,
        SEED_SHEETS,
        SEED_WORKBOOKS,
    )

    # ---- Workbooks --------------------------------------------------------
    existing_wb_count = db.execute(select(Workbook)).scalars().all()
    if existing_wb_count:
        print(f"    ⚠ workbooks: {len(existing_wb_count)} rows already present, skipping")
        return

    workbook_rows: list[Workbook] = []
    for wbd in SEED_WORKBOOKS:
        wb = Workbook(
            name=wbd["name"],
            owner_user_id=wbd["owner_user_id"],
            app_type=wbd["app_type"],
            thumbnail_url=wbd["thumbnail_url"],
            starred=wbd["starred"],
            is_template=wbd["is_template"],
            template_category=wbd["template_category"],
            created_at=wbd["created_at"],
            updated_at=wbd["updated_at"],
            last_opened_at=wbd["last_opened_at"],
        )
        db.add(wb)
        workbook_rows.append(wb)
    db.flush()  # populate .id on each Workbook
    print(f"    ✓ workbooks: inserted {len(workbook_rows)}")

    # ---- CellFormats ------------------------------------------------------
    format_rows: list[CellFormat] = []
    for fmd in SEED_CELL_FORMATS:
        cf = CellFormat(
            font_family=fmd["font_family"],
            font_size=fmd["font_size"],
            bold=fmd["bold"],
            italic=fmd["italic"],
            underline=fmd["underline"],
            strikethrough=fmd["strikethrough"],
            text_color=fmd["text_color"],
            fill_color=fmd["fill_color"],
            h_align=fmd["h_align"],
            v_align=fmd["v_align"],
            wrap=fmd["wrap"],
            number_format=fmd["number_format"],
            number_format_pattern=fmd["number_format_pattern"],
            border_top=fmd["border_top"],
            border_right=fmd["border_right"],
            border_bottom=fmd["border_bottom"],
            border_left=fmd["border_left"],
            border_color=fmd["border_color"],
        )
        db.add(cf)
        format_rows.append(cf)
    db.flush()  # populate .id on each CellFormat
    print(f"    ✓ cell_formats: inserted {len(format_rows)}")

    # ---- Sheets -----------------------------------------------------------
    sheet_rows: list[Sheet] = []
    for shd in SEED_SHEETS:
        wb = workbook_rows[shd["workbook_slot"]]
        sh = Sheet(
            workbook_id=wb.id,
            name=shd["name"],
            index=shd["index"],
            tab_color=shd["tab_color"],
            hidden=shd["hidden"],
            protected=shd["protected"],
            view_zoom=shd["view_zoom"],
            view_grid_lines=shd["view_grid_lines"],
            view_headings=shd["view_headings"],
            freeze_rows=shd["freeze_rows"],
            freeze_cols=shd["freeze_cols"],
        )
        db.add(sh)
        sheet_rows.append(sh)
    db.flush()  # populate .id on each Sheet
    print(f"    ✓ sheets: inserted {len(sheet_rows)}")

    # ---- Cells ------------------------------------------------------------
    cell_count = 0
    for cd in SEED_CELLS:
        sh = sheet_rows[cd["sheet_slot"]]
        fmt_id: int | None = None
        if cd["format_slot"] is not None:
            # format_slot is 1-based (matches insertion order)
            fmt_id = format_rows[cd["format_slot"] - 1].id
        cell = Cell(
            sheet_id=sh.id,
            row=cd["row"],
            col=cd["col"],
            value=cd.get("value"),
            formula=cd.get("formula"),
            data_type=cd["data_type"],
            computed_value=cd.get("computed_value"),
            format_id=fmt_id,
        )
        db.add(cell)
        cell_count += 1
    db.flush()
    print(f"    ✓ cells: inserted {cell_count}")

    # ---- MergedRanges -----------------------------------------------------
    merge_count = 0
    for mrd in SEED_MERGED_RANGES:
        sh = sheet_rows[mrd["sheet_slot"]]
        mr = MergedRange(
            sheet_id=sh.id,
            top_row=mrd["top_row"],
            left_col=mrd["left_col"],
            bottom_row=mrd["bottom_row"],
            right_col=mrd["right_col"],
        )
        db.add(mr)
        merge_count += 1
    db.flush()
    print(f"    ✓ merged_ranges: inserted {merge_count}")

    # ---- PivotTables -------------------------------------------------------
    pivot_count = 0
    for ptd in SEED_PIVOT_TABLES:
        sh = sheet_rows[ptd["sheet_slot"]]
        pt = PivotTable(
            sheet_id=sh.id,
            anchor_row=ptd["anchor_row"],
            anchor_col=ptd["anchor_col"],
            source_range=ptd["source_range"],
            rows_json=ptd["rows_json"],
            cols_json=ptd["cols_json"],
            values_json=ptd["values_json"],
            filters_json=ptd["filters_json"],
            layout=ptd["layout"],
            show_grand_total_rows=ptd["show_grand_total_rows"],
            show_grand_total_cols=ptd["show_grand_total_cols"],
        )
        db.add(pt)
        pivot_count += 1
    db.flush()
    print(f"    ✓ pivot_tables: inserted {pivot_count}")


def seed_checkboxes(db) -> None:
    """Seed the `checkboxes` table from `app/sheets/seed_data/checkboxes.py`.

    Depends on sheet rows already being present (seed_sheets_entities must run
    first so that sheet_rows can be resolved via a live DB query).
    """
    from sqlalchemy import select

    from app.sheets.models.checkbox import Checkbox as Checkbox
    from app.sheets.models.sheet import Sheet
    from app.sheets.seed_data.checkboxes import SEED_CHECKBOXES
    from app.sheets.seed_data.sheets_entities import SEED_SHEETS

    # Build the ordered sheet list exactly as seed_sheets_entities did so that
    # sheet_slot indices are stable.  We query by workbook insertion order.
    from app.sheets.models.workbook import Workbook

    workbook_rows = db.execute(
        select(Workbook).order_by(Workbook.id)
    ).scalars().all()

    if not workbook_rows:
        print("    ⚠ checkboxes: no workbooks found — run seed_sheets_entities first")
        return

    sheet_rows: list[Sheet] = []
    for shd in SEED_SHEETS:
        wb = workbook_rows[shd["workbook_slot"]]
        sh = db.execute(
            select(Sheet).where(
                Sheet.workbook_id == wb.id,
                Sheet.index == shd["index"],
            )
        ).scalar_one_or_none()
        if sh is None:
            print(f"    ⚠ checkboxes: sheet '{shd['name']}' not found, skipping")
            return
        sheet_rows.append(sh)

    inserted = 0
    skipped = 0
    for cbd in SEED_CHECKBOXES:
        sh = sheet_rows[cbd["sheet_slot"]]
        existing = db.execute(
            select(Checkbox).where(
                Checkbox.sheet_id == sh.id,
                Checkbox.row == cbd["row"],
                Checkbox.col == cbd["col"],
            )
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        cb = Checkbox(
            sheet_id=sh.id,
            row=cbd["row"],
            col=cbd["col"],
            value=cbd["value"],
            style=cbd["style"],
        )
        db.add(cb)
        inserted += 1

    db.flush()
    print(f"    ✓ checkboxes: inserted {inserted}, skipped {skipped} (already present)")


def seed_local_file_embeds(db) -> None:
    """Seed the `local_file_embeds` table from `app/sheets/seed_data/local_file_embeds.py`.

    Depends on sheet rows already being present (seed_sheets_entities must run
    first so that sheet_rows can be resolved via a live DB query).
    """
    from sqlalchemy import select

    from app.sheets.models.local_file_embed import LocalFileEmbed as LocalFileEmbed
    from app.sheets.models.sheet import Sheet
    from app.sheets.models.workbook import Workbook
    from app.sheets.seed_data.local_file_embeds import SEED_LOCAL_FILE_EMBEDS
    from app.sheets.seed_data.sheets_entities import SEED_SHEETS

    # Build the ordered sheet list exactly as seed_sheets_entities did so that
    # sheet_slot indices are stable.  We query by workbook insertion order.
    workbook_rows = db.execute(
        select(Workbook).order_by(Workbook.id)
    ).scalars().all()

    if not workbook_rows:
        print("    ⚠ local_file_embeds: no workbooks found — run seed_sheets_entities first")
        return

    sheet_rows: list[Sheet] = []
    for shd in SEED_SHEETS:
        wb = workbook_rows[shd["workbook_slot"]]
        sh = db.execute(
            select(Sheet).where(
                Sheet.workbook_id == wb.id,
                Sheet.index == shd["index"],
            )
        ).scalar_one_or_none()
        if sh is None:
            print(f"    ⚠ local_file_embeds: sheet '{shd['name']}' not found, skipping")
            return
        sheet_rows.append(sh)

    inserted = 0
    skipped = 0
    for fed in SEED_LOCAL_FILE_EMBEDS:
        sh = sheet_rows[fed["sheet_slot"]]
        existing = db.execute(
            select(LocalFileEmbed).where(
                LocalFileEmbed.sheet_id == sh.id,
                LocalFileEmbed.anchor_row == fed["anchor_row"],
                LocalFileEmbed.anchor_col == fed["anchor_col"],
            )
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        fe = LocalFileEmbed(
            sheet_id=sh.id,
            anchor_row=fed["anchor_row"],
            anchor_col=fed["anchor_col"],
            file_name=fed["file_name"],
            file_url=fed["file_url"],
            file_size=fed["file_size"],
            mime_type=fed["mime_type"],
            icon_url=fed["icon_url"],
            created_by_user_id=fed["created_by_user_id"],
        )
        db.add(fe)
        inserted += 1

    db.flush()
    print(f"    ✓ local_file_embeds: inserted {inserted}, skipped {skipped} (already present)")


def seed_symbol_insert_history(db) -> None:
    """Seed the `symbol_insert_history` table from
    `app/sheets/seed_data/symbol_insert_history.py`.

    Not sheet-scoped — uses only user_id=1 (the seeded user).
    """
    from datetime import datetime, timedelta

    from sqlalchemy import select

    from app.sheets.models.symbol_insert_history import SymbolInsertHistory as SymbolInsertHistory
    from app.sheets.seed_data.symbol_insert_history import SEED_SYMBOL_INSERT_HISTORY

    inserted = 0
    skipped = 0
    for syd in SEED_SYMBOL_INSERT_HISTORY:
        existing = db.execute(
            select(SymbolInsertHistory).where(
                SymbolInsertHistory.user_id == syd["user_id"],
                SymbolInsertHistory.codepoint == syd["codepoint"],
            )
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        used_at = datetime.utcnow() - timedelta(hours=syd["hours_ago"])
        row = SymbolInsertHistory(
            user_id=syd["user_id"],
            codepoint=syd["codepoint"],
            font_family=syd["font_family"],
            used_at=used_at,
            use_count=syd["use_count"],
        )
        db.add(row)
        inserted += 1

    db.flush()
    print(f"    ✓ symbol_insert_history: inserted {inserted}, skipped {skipped} (already present)")


def seed_document_watermarks(db) -> None:
    """Seed the `document_watermarks` table from
    `app/sheets/seed_data/document_watermarks.py`.

    Depends on workbook rows already being present (seed_sheets_entities must
    run first).  Uses workbook_slot (0-based insertion order) to resolve live
    workbook IDs so the seed is stable after any reset.
    """
    from sqlalchemy import select

    from app.sheets.models.document_watermark import DocumentWatermark as DocumentWatermark
    from app.sheets.models.workbook import Workbook
    from app.sheets.seed_data.document_watermarks import SEED_DOCUMENT_WATERMARKS

    workbook_rows = db.execute(
        select(Workbook).order_by(Workbook.id)
    ).scalars().all()

    if not workbook_rows:
        print("    ⚠ document_watermarks: no workbooks found — run seed_sheets_entities first")
        return

    inserted = 0
    skipped = 0
    for wmd in SEED_DOCUMENT_WATERMARKS:
        wb = workbook_rows[wmd["workbook_slot"]]
        existing = db.execute(
            select(DocumentWatermark).where(
                DocumentWatermark.workbook_id == wb.id
            )
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        row = DocumentWatermark(
            workbook_id=wb.id,
            kind=wmd["kind"],
            text=wmd["text"],
            font_family=wmd["font_family"],
            font_size=wmd["font_size"],
            font_color=wmd["font_color"],
            font_bold=wmd["font_bold"],
            font_italic=wmd["font_italic"],
            opacity=wmd["opacity"],
            rotation_deg=wmd["rotation_deg"],
            layout=wmd["layout"],
            image_url=wmd["image_url"],
            image_scale_percent=wmd["image_scale_percent"],
        )
        db.add(row)
        inserted += 1

    db.flush()
    print(f"    ✓ document_watermarks: inserted {inserted}, skipped {skipped} (already present)")


def seed_dashboards(db) -> None:
    """Seed the `dashboards` table from `app/sheets/seed_data/dashboards.py`.

    Depends on workbook rows already being present (seed_sheets_entities must
    run first).  Uses workbook_slot (0-based insertion order) to resolve live
    workbook IDs so the seed is stable after any reset.
    """
    from sqlalchemy import select

    from app.sheets.models.dashboard import Dashboard as Dashboard
    from app.sheets.models.workbook import Workbook
    from app.sheets.seed_data.dashboards import SEED_DASHBOARDS

    workbook_rows = db.execute(
        select(Workbook).order_by(Workbook.id)
    ).scalars().all()

    if not workbook_rows:
        print("    ⚠ dashboards: no workbooks found — run seed_sheets_entities first")
        return

    inserted = 0
    skipped = 0
    for dbd in SEED_DASHBOARDS:
        wb = workbook_rows[dbd["workbook_slot"]]
        existing = db.execute(
            select(Dashboard).where(
                Dashboard.workbook_id == wb.id,
                Dashboard.name == dbd["name"],
            )
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        row = Dashboard(
            workbook_id=wb.id,
            name=dbd["name"],
            layout=dbd["layout"],
            theme=dbd["theme"],
            width_px=dbd["width_px"],
            height_px=dbd["height_px"],
            created_by_user_id=dbd["created_by_user_id"],
        )
        db.add(row)
        inserted += 1

    db.flush()
    print(f"    ✓ dashboards: inserted {inserted}, skipped {skipped} (already present)")


def seed_dashboard_charts(db) -> None:
    """Seed the `dashboard_charts` table from
    `app/sheets/seed_data/dashboard_charts.py`.

    Depends on dashboard rows already being present (seed_dashboards must run
    first).  Uses dashboard_slot (0-based insertion order) to resolve live
    dashboard IDs so the seed is stable after any reset.

    States covered:
    - Multi-slot dashboard (3 slots): dashboard 1 (Sales Overview)
    - Single-slot dashboards: dashboard 2 (Quarterly KPIs) and dashboard 4 (Burn Down)
    - Empty placeholder slot (chart_id=None): all 5 slots
    - Fully empty dashboard (zero rows): dashboard 3 (Inventory Heatmap) intentionally omitted

    Implementation note: uses raw SQL via sqlalchemy.text() to avoid the ORM
    mapper resolving the chart_id FK against a `charts` table that does not yet
    have a corresponding ORM model class registered in the metadata.  The FK
    is nullable and all seeded rows use chart_id=NULL, so there is no
    referential-integrity violation at the DB level.
    """
    from sqlalchemy import text

    from app.sheets.models.dashboard import Dashboard as Dashboard
    from app.sheets.seed_data.dashboard_charts import SEED_DASHBOARD_CHARTS

    # Resolve live dashboard IDs in insertion order (stable after pnpm reset)
    dashboard_rows = db.execute(
        text("SELECT id FROM sheets_dashboard ORDER BY id")
    ).fetchall()

    if not dashboard_rows:
        print("    ⚠ dashboard_charts: no dashboards found — run seed_dashboards first")
        return

    # Build a simple list of ids for slot-index lookup
    dashboard_ids = [row[0] for row in dashboard_rows]

    inserted = 0
    skipped = 0
    for dcd in SEED_DASHBOARD_CHARTS:
        slot_idx = dcd["dashboard_slot"]
        if slot_idx >= len(dashboard_ids):
            print(
                f"    ⚠ dashboard_charts: dashboard_slot {slot_idx} out of range "
                f"(only {len(dashboard_ids)} dashboards exist), skipping"
            )
            continue
        dashboard_id = dashboard_ids[slot_idx]

        existing = db.execute(
            text(
                "SELECT id FROM sheets_dashboard_chart "
                "WHERE dashboard_id = :did AND slot_index = :si"
            ),
            {"did": dashboard_id, "si": dcd["slot_index"]},
        ).fetchone()
        if existing is not None:
            skipped += 1
            continue

        db.execute(
            text(
                "INSERT INTO sheets_dashboard_chart "
                "(dashboard_id, chart_id, slot_index, x_px, y_px, width_px, height_px) "
                "VALUES (:did, :cid, :si, :xp, :yp, :wp, :hp)"
            ),
            {
                "did": dashboard_id,
                "cid": dcd["chart_id"],
                "si": dcd["slot_index"],
                "xp": dcd["x_px"],
                "yp": dcd["y_px"],
                "wp": dcd["width_px"],
                "hp": dcd["height_px"],
            },
        )
        inserted += 1

    db.flush()
    print(f"    ✓ dashboard_charts: inserted {inserted}, skipped {skipped} (already present)")


def seed_images(db) -> None:
    """Seed the `images` table from `app/sheets/seed_data/images.py`.

    Depends on sheet rows already being present (seed_sheets_entities must run
    first so that sheet_rows can be resolved via a live DB query).
    """
    from sqlalchemy import select

    from app.sheets.models.image import Image as Image
    from app.sheets.models.sheet import Sheet
    from app.sheets.models.workbook import Workbook
    from app.sheets.seed_data.images import SEED_IMAGES
    from app.sheets.seed_data.sheets_entities import SEED_SHEETS

    # Build the ordered sheet list exactly as seed_sheets_entities did so that
    # sheet_slot indices are stable.  We query by workbook insertion order.
    workbook_rows = db.execute(
        select(Workbook).order_by(Workbook.id)
    ).scalars().all()

    if not workbook_rows:
        print("    ⚠ images: no workbooks found — run seed_sheets_entities first")
        return

    sheet_rows: list[Sheet] = []
    for shd in SEED_SHEETS:
        wb = workbook_rows[shd["workbook_slot"]]
        sh = db.execute(
            select(Sheet).where(
                Sheet.workbook_id == wb.id,
                Sheet.index == shd["index"],
            )
        ).scalar_one_or_none()
        if sh is None:
            print(f"    ⚠ images: sheet '{shd['name']}' not found, skipping")
            return
        sheet_rows.append(sh)

    inserted = 0
    skipped = 0
    for imd in SEED_IMAGES:
        sh = sheet_rows[imd["sheet_slot"]]
        existing = db.execute(
            select(Image).where(
                Image.sheet_id == sh.id,
                Image.anchor_row == imd["anchor_row"],
                Image.anchor_col == imd["anchor_col"],
            )
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        img = Image(
            sheet_id=sh.id,
            anchor_row=imd["anchor_row"],
            anchor_col=imd["anchor_col"],
            width_px=imd["width_px"],
            height_px=imd["height_px"],
            src_url=imd["src_url"],
            alt_text=imd["alt_text"],
        )
        db.add(img)
        inserted += 1

    db.flush()
    print(f"    ✓ images: inserted {inserted}, skipped {skipped} (already present)")


def seed_hyperlinks(db) -> None:
    """Seed the `hyperlinks` table from `app/sheets/seed_data/hyperlinks.py`.

    Depends on sheet rows already being present (seed_sheets_entities must run
    first so that sheet_rows can be resolved via a live DB query).
    """
    from sqlalchemy import select

    from app.sheets.models.hyperlink import Hyperlink as Hyperlink
    from app.sheets.models.sheet import Sheet
    from app.sheets.models.workbook import Workbook
    from app.sheets.seed_data.hyperlinks import SEED_HYPERLINKS
    from app.sheets.seed_data.sheets_entities import SEED_SHEETS

    # Build the ordered sheet list exactly as seed_sheets_entities did so that
    # sheet_slot indices are stable.  We query by workbook insertion order.
    workbook_rows = db.execute(
        select(Workbook).order_by(Workbook.id)
    ).scalars().all()

    if not workbook_rows:
        print("    ⚠ hyperlinks: no workbooks found — run seed_sheets_entities first")
        return

    sheet_rows: list[Sheet] = []
    for shd in SEED_SHEETS:
        wb = workbook_rows[shd["workbook_slot"]]
        sh = db.execute(
            select(Sheet).where(
                Sheet.workbook_id == wb.id,
                Sheet.index == shd["index"],
            )
        ).scalar_one_or_none()
        if sh is None:
            print(f"    ⚠ hyperlinks: sheet '{shd['name']}' not found, skipping")
            return
        sheet_rows.append(sh)

    inserted = 0
    skipped = 0
    for hld in SEED_HYPERLINKS:
        sh = sheet_rows[hld["sheet_slot"]]
        existing = db.execute(
            select(Hyperlink).where(
                Hyperlink.sheet_id == sh.id,
                Hyperlink.row == hld["row"],
                Hyperlink.col == hld["col"],
            )
        ).scalar_one_or_none()
        if existing is not None:
            skipped += 1
            continue
        hl = Hyperlink(
            sheet_id=sh.id,
            row=hld["row"],
            col=hld["col"],
            url=hld["url"],
            label=hld["label"],
        )
        db.add(hl)
        inserted += 1

    db.flush()
    print(f"    ✓ hyperlinks: inserted {inserted}, skipped {skipped} (already present)")


def seed_all(reset: bool = False):
    """Run all seeders in correct dependency order."""

    db = SessionLocal()

    try:
        print("=" * 70)
        print("🌱 DATABASE SEEDING STARTED")
        print("=" * 70)

        if reset:
            clear_database(db)
            print()

        print("Seeding files…")
        seed_files(db)

        print("Seeding Sheets entities…")
        seed_sheets_entities(db)

        print("Seeding Checkboxes…")
        seed_checkboxes(db)

        print("Seeding LocalFileEmbeds…")
        seed_local_file_embeds(db)

        print("Seeding SymbolInsertHistory…")
        seed_symbol_insert_history(db)

        print("Seeding DocumentWatermarks…")
        seed_document_watermarks(db)

        print("Seeding Dashboards…")
        seed_dashboards(db)

        print("Seeding DashboardCharts…")
        seed_dashboard_charts(db)

        print("Seeding Images…")
        seed_images(db)

        print("Seeding Hyperlinks…")
        seed_hyperlinks(db)

        db.commit()
        print("\n✅ Seeding committed to database")

        # FINAL SUMMARY
        print("\n" + "=" * 70)
        print("🎉 DATABASE SEEDING COMPLETED SUCCESSFULLY!")
        print("=" * 70)
        print("\n🚀 Your database is ready for development!")
        print("=" * 70)

    except Exception as e:
        print(f"\n❌ ERROR during seeding: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise
    finally:
        db.close()


def main():
    """Main entry point with argument parsing."""
    parser = argparse.ArgumentParser(
        description="Seed the database with sample data",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  uv run python scripts/seed.py              # Seed with sample data
  uv run python scripts/seed.py --reset      # Clear data first, then seed
        """
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Clear existing data before seeding"
    )

    args = parser.parse_args()

    seed_all(reset=args.reset)


if __name__ == "__main__":
    main()
