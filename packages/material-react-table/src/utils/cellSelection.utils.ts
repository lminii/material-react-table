import {
  type MRT_Cell,
  type MRT_CellSelectionState,
  type MRT_Row,
  type MRT_RowData,
  type MRT_TableInstance,
} from '../types';

const padDatePart = (value: number) => String(value).padStart(2, '0');

/**
 * Whether the event belongs to a text or select input in the cell, or to a menu
 * that the cell portals out, and not to the cell itself.
 */
export const isCellContentEvent = (
  event: React.SyntheticEvent<HTMLTableCellElement>,
) => {
  const target = event.target as HTMLElement;
  if (!event.currentTarget.contains(target)) return true;
  const input = target.closest(
    'input:not([type="checkbox"], [type="radio"]), textarea, select, [contenteditable]:not([contenteditable="false"]), [role="combobox"]',
  );
  return !!input && event.currentTarget.contains(input);
};

export const isSelectionFocusCell = <TData extends MRT_RowData>(
  { column, row }: MRT_Cell<TData>,
  table: MRT_TableInstance<TData>,
) => {
  const { cellSelection } = table.getState();
  const active = cellSelection[cellSelection.length - 1];
  return active?.focusRowId === row.id && active.focusColumnId === column.id;
};

/**
 * Drops the ranges whose first cell no longer shows, for example after a filter.
 * Core would extend such a range, which selects nothing.
 */
export const dropHiddenRanges = <TData extends MRT_RowData>(
  table: MRT_TableInstance<TData>,
) => {
  const rows = table.getRowsInDisplayOrder();
  const columns = table.getVisibleLeafColumns();
  const isShown = (range: MRT_CellSelectionState[number]) =>
    rows.some(({ id }) => id === range.anchorRowId) &&
    columns.some(({ id }) => id === range.anchorColumnId);
  if (!table.getState().cellSelection.every(isShown)) {
    table.setCellSelection((old) => old.filter(isShown));
  }
};

const getClipboardValue = (value: unknown): string => {
  if (Array.isArray(value)) return value.map(getClipboardValue).join(',');
  if (value instanceof Date && !isNaN(value.getTime())) {
    const date = [value.getFullYear(), value.getMonth() + 1, value.getDate()]
      .map(padDatePart)
      .join('-');
    const time = [value.getHours(), value.getMinutes(), value.getSeconds()]
      .map(padDatePart)
      .join(':');
    return time === '00:00:00' ? date : `${date} ${time}`;
  }
  return String(value ?? '');
};

//a group row shows nothing in a column without an `AggregatedCell`
const isBlankGroupCell = <TData extends MRT_RowData>(cell: MRT_Cell<TData>) =>
  cell.row.getIsGrouped() &&
  !cell.getIsGrouped() &&
  !(cell.getIsAggregated() && cell.column.columnDef.AggregatedCell);

const escapeText = (text: string) =>
  /["\t\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;

/**
 * Tab-separated text of the selected cells, one line per row, which
 * spreadsheets paste into separate cells. The text of a single cell is not
 * escaped.
 */
export const getSelectedCellsText = <TData extends MRT_RowData>(
  table: MRT_TableInstance<TData>,
): string => {
  const rowIds = new Set(table.getCellSelectionRowIds());
  const columnIds = new Set(table.getCellSelectionColumnIds());
  const isSingleCell = table.getSelectedCellCount() === 1;
  return table
    .getRowsInDisplayOrder()
    .filter((row) => rowIds.has(row.id))
    .map((row) =>
      row
        .getVisibleCells()
        .filter((cell) => columnIds.has(cell.column.id))
        .map((cell) => {
          if (
            !cell.getIsSelected() ||
            isBlankGroupCell(cell as MRT_Cell<TData>)
          )
            return '';
          const text = getClipboardValue(cell.getValue());
          return isSingleCell ? text : escapeText(text);
        })
        .join('\t'),
    )
    .join('\n');
};

const getRenderedRows = <TData extends MRT_RowData>(
  table: MRT_TableInstance<TData>,
): MRT_Row<TData>[] => {
  const { enableRowPinning, rowPinningDisplayMode } = table.options;
  const { rows } = table.getRowModel();
  if (!enableRowPinning) return rows;
  return rowPinningDisplayMode?.includes('sticky')
    ? [...table.getTopRows().filter((row) => !rows.includes(row)), ...rows]
    : [
        ...table.getTopRows(),
        ...table.getCenterRows(),
        ...table.getBottomRows(),
      ];
};

/**
 * The sides of a selected cell that need an outline, or `null` when the cell is
 * not selected. A side needs one when the cell shown next to it is not selected,
 * or when an expanded detail panel is between the two cells.
 */
export const getSelectionOutline = <TData extends MRT_RowData>(
  cell: MRT_Cell<TData>,
  table: MRT_TableInstance<TData>,
) => {
  if (!cell.getIsSelected()) return null;

  const { column, row } = cell;
  const cells = row.getVisibleCells();
  const cellIndex = cells.findIndex(({ id }) => id === cell.id);
  const rows = getRenderedRows(table);
  const rowIndex = rows.findIndex(({ id }) => id === row.id);

  const isSelected = (rowBeside?: MRT_Row<TData>) =>
    !!rowBeside?.getAllCellsByColumnId()[column.id]?.getIsSelected();
  const hasOpenPanel = (rowAbove?: MRT_Row<TData>) =>
    !!rowAbove?.getIsExpanded() &&
    !rowAbove.getIsGrouped() &&
    !!table.options.renderDetailPanel?.({ row: rowAbove, table });

  const rowAbove = rows[rowIndex - 1];
  return {
    bottom: hasOpenPanel(row) || !isSelected(rows[rowIndex + 1]),
    left: !cells[cellIndex - 1]?.getIsSelected(),
    right: !cells[cellIndex + 1]?.getIsSelected(),
    top: hasOpenPanel(rowAbove) || !isSelected(rowAbove),
  };
};

/**
 * Moves the focus corner of the selected range one cell from `cell` and returns
 * the new corner. Starts a new range at `cell` when it is not the focus corner.
 */
export const extendCellSelection = <TData extends MRT_RowData>({
  arrowKey,
  cell,
  table,
}: {
  arrowKey: string;
  cell: MRT_Cell<TData>;
  table: MRT_TableInstance<TData>;
}): MRT_Cell<TData> | undefined => {
  const { column, row } = cell;

  const step = ['ArrowDown', 'ArrowRight'].includes(arrowKey) ? 1 : -1;
  const isVertical = ['ArrowDown', 'ArrowUp'].includes(arrowKey);
  const items = isVertical ? getRenderedRows(table) : row.getVisibleCells();
  const getCell = (item?: MRT_Cell<TData> | MRT_Row<TData>) =>
    item && 'getVisibleCells' in item
      ? item.getVisibleCells().find((c) => c.column.id === column.id)
      : item;

  let index = items.findIndex(({ id }) => id === (isVertical ? row : cell).id);
  let nextCell: MRT_Cell<TData> | undefined;
  do {
    index += step;
    nextCell = getCell(items[index]);
  } while (nextCell && !nextCell.getCanSelect());
  if (!nextCell) return;

  dropHiddenRanges(table);
  const focus = {
    focusColumnId: nextCell.column.id,
    focusRowId: nextCell.row.id,
  };
  table.setCellSelection((old) => {
    const active = old[old.length - 1];
    return active?.focusRowId === row.id && active.focusColumnId === column.id
      ? [...old.slice(0, -1), { ...active, ...focus }]
      : [{ anchorColumnId: column.id, anchorRowId: row.id, ...focus }];
  });
  return nextCell;
};
