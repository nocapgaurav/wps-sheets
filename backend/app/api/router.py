"""Aggregate API router — composes routers from every silo."""

from __future__ import annotations

# Docs silo
from app.docs.api import docs

# Launcher silo (cross-app endpoints: auth, file listing, health, etc.)
from app.launcher.api import (
    _lld_test,
    dbchangelog,
    files,
    grade,
    health,
    schema,
    seed,
    sql,
    state,
    state_v2,
    wps,
)

# Sheets silo
from app.sheets.api import (
    cell_changes,
    cells,
    charts,
    checkboxes,
    column_widths,
    comments,
    conditional_formatting_rules,
    dashboard_charts,
    dashboards,
    data_validations,
    excel_tables,
    filter_state,
    hyperlinks,
    images,
    local_files,
    page_setup,
    pivot_tables,
    row_heights,
    shapes,
    share_link,
    sheet_tabs,
    symbol_history,
    watermark,
    workbooks,
)

# Slides silo
from app.slides.api import slides
from fastapi import APIRouter

api_router = APIRouter()

# Launcher
api_router.include_router(health.router)
api_router.include_router(getattr(health, "status_router", health.router))
api_router.include_router(state.router)
api_router.include_router(state_v2.router)
api_router.include_router(seed.router)
api_router.include_router(dbchangelog.router)
api_router.include_router(grade.router)
api_router.include_router(sql.router)
api_router.include_router(schema.router)
api_router.include_router(files.router)
api_router.include_router(wps.router)
api_router.include_router(_lld_test.router)

# Sheets
api_router.include_router(workbooks.router)
api_router.include_router(sheet_tabs.workbook_sheets_router)
api_router.include_router(sheet_tabs.sheets_router)
api_router.include_router(cells.router)
api_router.include_router(shapes.sheet_shapes_router)
api_router.include_router(shapes.shapes_router)
api_router.include_router(charts.sheet_charts_router)
api_router.include_router(charts.charts_router)
api_router.include_router(pivot_tables.sheet_pivot_tables_router)
api_router.include_router(pivot_tables.pivot_tables_router)
api_router.include_router(page_setup.router)
api_router.include_router(column_widths.sheet_column_widths_router)
api_router.include_router(column_widths.column_widths_router)
api_router.include_router(row_heights.sheet_row_heights_router)
api_router.include_router(row_heights.row_heights_router)
api_router.include_router(excel_tables.sheet_excel_tables_router)
api_router.include_router(excel_tables.excel_tables_router)
api_router.include_router(conditional_formatting_rules.sheet_cf_router)
api_router.include_router(conditional_formatting_rules.cf_router)
api_router.include_router(checkboxes.sheet_checkboxes_router)
api_router.include_router(checkboxes.checkboxes_router)
api_router.include_router(data_validations.sheet_data_validations_router)
api_router.include_router(data_validations.data_validations_router)
api_router.include_router(hyperlinks.sheet_hyperlinks_router)
api_router.include_router(hyperlinks.hyperlinks_router)
api_router.include_router(images.sheet_images_router)
api_router.include_router(images.images_router)
api_router.include_router(local_files.sheet_local_files_router)
api_router.include_router(local_files.local_files_router)
api_router.include_router(dashboards.workbook_dashboards_router)
api_router.include_router(dashboards.dashboards_router)
api_router.include_router(dashboard_charts.dashboard_charts_router)
api_router.include_router(symbol_history.symbol_history_router)
api_router.include_router(watermark.watermark_router)

# Sheets collaboration (comments, cell-change log, share link) — from main-sheets
api_router.include_router(comments.sheet_comments_router)
api_router.include_router(comments.comments_router)
api_router.include_router(comments.workbook_comments_router)
api_router.include_router(cell_changes.router)
api_router.include_router(share_link.router)
api_router.include_router(filter_state.router)

# Docs
api_router.include_router(docs.router)

# Slides
api_router.include_router(slides.router)
