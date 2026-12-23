import { createContext, useContext } from 'react';
import { Subscribe } from '@tanstack/react-table';
import Box from '@mui/material/Box';
import {
  type MRT_Cell,
  type MRT_RowData,
  type MRT_TableInstance,
} from '../../types';
import { getSelectionOutline } from '../../utils/cellSelection.utils';

//re-renders the overlays in memoized rows and cells when other state, for
//example a filter, changes which cells the selection covers
export const MRT_CellSelectionContext = createContext<unknown>(null);

export interface MRT_TableBodyCellSelectionProps<TData extends MRT_RowData> {
  cell: MRT_Cell<TData>;
  table: MRT_TableInstance<TData>;
}

export const MRT_TableBodyCellSelection = <TData extends MRT_RowData>({
  cell,
  table,
}: MRT_TableBodyCellSelectionProps<TData>) => {
  const { cellNavigationOutlineColor, selectedRowBackgroundColor } =
    table.options.mrtTheme;
  useContext(MRT_CellSelectionContext);

  return (
    <Subscribe
      selector={() => getSelectionOutline(cell, table)}
      source={table.atoms.cellSelection}
    >
      {(edges) =>
        edges && (
          <Box
            className="Mui-TableBodyCell-Selection"
            sx={{
              backgroundColor: selectedRowBackgroundColor,
              borderBlockEndWidth: edges.bottom ? '2px' : 0,
              borderBlockStartWidth: edges.top ? '2px' : 0,
              borderColor: cellNavigationOutlineColor,
              borderInlineEndWidth: edges.right ? '2px' : 0,
              borderInlineStartWidth: edges.left ? '2px' : 0,
              borderStyle: 'solid',
              boxSizing: 'border-box',
              inset: 0,
              pointerEvents: 'none',
              position: 'absolute',
            }}
          />
        )
      }
    </Subscribe>
  );
};
