import { useState } from 'react';
import Button from '@mui/material/Button';
import {
  MaterialReactTable,
  type MRT_CellSelectionState,
  type MRT_ColumnDef,
} from '../../src';
import { type Meta } from '@storybook/react';

const meta: Meta = {
  title: 'Features/Cell Selection Examples',
};

export default meta;

interface Person {
  age: number;
  city: string;
  hireDate: Date;
  name: string;
  note: null | string;
}

const columns: MRT_ColumnDef<Person>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age' },
  { accessorKey: 'city', header: 'City' },
  { accessorKey: 'note', header: 'Note' },
  {
    accessorKey: 'hireDate',
    Cell: ({ cell }) => cell.getValue<Date>().toLocaleDateString(),
    header: 'Hire Date',
  },
];

const names = ['Ann', 'Bob', 'Cid', 'Dee', 'Eve'];
const cities = ['Oslo', 'Rome', 'Kyiv'];

//fixed values, so the copied text can be checked
const makeData = (length: number): Person[] =>
  [...Array(length)].map((_, index) => ({
    age: 20 + ((index * 7) % 50),
    city: cities[index % 3],
    hireDate: new Date(2024, 0, index + 1, index % 2 ? 9 : 0),
    name: `${names[index % 5]} ${index}`,
    note:
      index === 1 ? 'a "quoted"\ttab\nline' : index === 2 ? null : `n${index}`,
  }));

const data = makeData(25);
const longData = makeData(500);

export const CellSelectionEnabled = () => (
  <MaterialReactTable columns={columns} data={data} enableCellSelection />
);

export const CellSelectionDisabledDefault = () => (
  <MaterialReactTable columns={columns} data={data} />
);

export const CellSelectionPerColumn = () => (
  <MaterialReactTable
    columns={columns.map((column) =>
      column.accessorKey === 'age'
        ? { ...column, enableCellSelection: false }
        : column,
    )}
    data={data}
    enableCellSelection
  />
);

export const CellSelectionPerCell = () => (
  <MaterialReactTable
    columns={columns}
    data={data}
    enableCellSelection={(cell) => cell.id !== '1_age'}
  />
);

export const CellSelectionMultipleRanges = () => (
  <MaterialReactTable
    columns={columns}
    data={data}
    enableCellSelection
    enableMultiCellRangeSelection
  />
);

export const CellSelectionWithOtherFeatures = () => (
  <MaterialReactTable
    columns={columns}
    data={data}
    editDisplayMode="cell"
    enableCellSelection
    enableClickToCopy
    enableColumnOrdering
    enableColumnPinning
    enableEditing
    enableRowNumbers
    enableRowPinning
    enableRowSelection
    initialState={{ columnPinning: { end: [], start: ['city'] } }}
    renderDetailPanel={({ row }) =>
      row.index === 1 ? row.original.name : null
    }
  />
);

export const CellSelectionWithEditing = () => (
  <MaterialReactTable
    columns={columns.map((column) => ({
      ...column,
      enableEditing: column.accessorKey === 'age',
    }))}
    data={data}
    editDisplayMode="table"
    enableCellSelection
    enableEditing
  />
);

export const CellSelectionWithSubRows = () => (
  <MaterialReactTable
    columns={columns}
    data={data.slice(0, 3)}
    enableCellSelection
    enableExpanding
    enablePagination={false}
    getSubRows={(row) => (row === data[0] ? data.slice(3, 5) : undefined)}
    initialState={{ expanded: true }}
    paginateExpandedRows={false}
  />
);

export const CellSelectionWithRankedGlobalFilter = () => (
  <MaterialReactTable
    columns={columns}
    data={data}
    enableCellSelection
    initialState={{ globalFilter: 'e1', showGlobalFilter: true }}
  />
);

export const CellSelectionWithRowVirtualization = () => (
  <MaterialReactTable
    columns={columns}
    data={longData}
    enableCellSelection
    enablePagination={false}
    enableRowVirtualization
  />
);

export const CellSelectionMemoizedCells = () => (
  <MaterialReactTable
    columns={columns}
    data={data}
    enableCellSelection
    memoMode="cells"
  />
);

export const CellSelectionControlled = () => {
  const [cellSelection, setCellSelection] = useState<MRT_CellSelectionState>(
    [],
  );

  return (
    <MaterialReactTable
      columns={columns}
      data={data}
      enableCellSelection
      onCellSelectionChange={setCellSelection}
      renderTopToolbarCustomActions={({ table }) => (
        <Button onClick={() => table.resetCellSelection(true)}>
          Clear {table.getSelectedCellCount()} cells
        </Button>
      )}
      state={{ cellSelection }}
    />
  );
};
