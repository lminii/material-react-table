import { StrictMode, useState } from 'react';
import Button from '@mui/material/Button';
import {
  MaterialReactTable,
  type MRT_ColumnDef,
  type MRT_ColumnOrderState,
  type MRT_SortingState,
} from '../../src';
import { faker } from '@faker-js/faker';
import { type Meta } from '@storybook/react';

const meta: Meta = {
  title: 'Features/Persist State Examples',
};

export default meta;

const columns: MRT_ColumnDef<(typeof data)[0]>[] = [
  {
    accessorKey: 'firstName',
    header: 'First Name',
  },
  {
    accessorKey: 'lastName',
    header: 'Last Name',
  },
  {
    accessorKey: 'address',
    header: 'Address',
  },
  {
    accessorKey: 'city',
    header: 'City',
  },
  {
    accessorKey: 'state',
    header: 'State',
  },
  {
    accessorKey: 'zipCode',
    header: 'Zip Code',
  },
  {
    accessorKey: 'phoneNumber',
    header: 'Phone Number',
  },
];

const data = [...Array(25)].map(() => ({
  address: faker.location.streetAddress(),
  city: faker.location.city(),
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  phoneNumber: faker.phone.number(),
  state: faker.location.state(),
  zipCode: faker.location.zipCode(),
}));

const dataWithHireDate = data.map((row) => ({
  ...row,
  hireDate: faker.date.past().toISOString(),
}));

const columnsWithHireDate: MRT_ColumnDef<(typeof dataWithHireDate)[0]>[] = [
  ...(columns as unknown as MRT_ColumnDef<(typeof dataWithHireDate)[0]>[]),
  {
    accessorFn: (row) => new Date(row.hireDate),
    Cell: ({ cell }) => cell.getValue<Date>().toLocaleDateString(),
    filterVariant: 'date',
    header: 'Hire Date',
    id: 'hireDate',
  },
];

const groupedColumns: MRT_ColumnDef<(typeof data)[0]>[] = [
  {
    columns: [
      {
        accessorKey: 'firstName',
        header: 'First Name',
      },
      {
        accessorKey: 'lastName',
        header: 'Last Name',
      },
    ],
    header: 'Name',
    id: 'name',
  },
  {
    columns: [
      {
        accessorKey: 'address',
        header: 'Address',
      },
      {
        accessorKey: 'city',
        header: 'City',
      },
      {
        accessorKey: 'state',
        header: 'State',
      },
      {
        accessorKey: 'zipCode',
        header: 'Zip Code',
      },
    ],
    header: 'Location',
    id: 'location',
  },
  {
    accessorKey: 'phoneNumber',
    header: 'Phone Number',
  },
];

export const PersistStateDefault = () => (
  <MaterialReactTable
    columns={columns}
    data={data}
    enableColumnOrdering
    enableColumnPinning
    enableColumnResizing
    persistState={{ key: 'mrt-story-persist-default' }}
    renderTopToolbarCustomActions={({ table }) => (
      <Button onClick={() => table.resetPersistedState()}>
        Reset saved state
      </Button>
    )}
  />
);

export const PersistStateAllSlices = () => (
  <MaterialReactTable
    columns={columnsWithHireDate}
    data={dataWithHireDate}
    enableColumnFilterModes
    enableColumnOrdering
    enableColumnPinning
    enableColumnResizing
    enableGrouping
    persistState={{
      key: 'mrt-story-persist-all',
      slices: [
        'columnFilterFns',
        'columnFilters',
        'columnOrder',
        'columnPinning',
        'columnSizing',
        'columnVisibility',
        'density',
        'globalFilter',
        'globalFilterFn',
        'grouping',
        'pagination',
        'showColumnFilters',
        'showGlobalFilter',
        'sorting',
      ],
      storage: 'sessionStorage',
    }}
    renderTopToolbarCustomActions={({ table }) => (
      <Button onClick={() => table.resetPersistedState()}>
        Reset saved state
      </Button>
    )}
  />
);

export const PersistStateControlledSorting = () => {
  const [sorting, setSorting] = useState<MRT_SortingState>([]);

  return (
    <>
      <pre>{JSON.stringify(sorting)}</pre>
      <MaterialReactTable
        columns={columns}
        data={data}
        onSortingChange={setSorting}
        persistState={{ key: 'mrt-story-persist-controlled' }}
        renderTopToolbarCustomActions={({ table }) => (
          <Button onClick={() => table.resetPersistedState()}>
            Reset saved state
          </Button>
        )}
        state={{ sorting }}
      />
    </>
  );
};

export const PersistStateStrictMode = () => (
  <StrictMode>
    <MaterialReactTable
      columns={columns}
      data={data}
      enableColumnOrdering
      enableColumnPinning
      enableColumnResizing
      persistState={{ key: 'mrt-story-persist-strict' }}
      renderTopToolbarCustomActions={({ table }) => (
        <Button onClick={() => table.resetPersistedState()}>
          Reset saved state
        </Button>
      )}
    />
  </StrictMode>
);

export const PersistStateHeaderGroups = () => (
  <MaterialReactTable
    columns={groupedColumns}
    data={data}
    enableColumnOrdering
    persistState={{ key: 'mrt-story-persist-groups' }}
    renderTopToolbarCustomActions={({ table }) => (
      <Button onClick={() => table.resetPersistedState()}>
        Reset saved state
      </Button>
    )}
  />
);

const ControlledPersistTable = ({ persistKey }: { persistKey: string }) => {
  const [columnOrder, setColumnOrder] = useState<MRT_ColumnOrderState>([
    'firstName',
    'lastName',
    'address',
    'city',
    'state',
    'zipCode',
    'phoneNumber',
  ]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState<MRT_SortingState>([]);

  return (
    <>
      <pre>{JSON.stringify({ columnOrder, globalFilter, sorting })}</pre>
      <MaterialReactTable
        columns={groupedColumns}
        data={data}
        enableColumnOrdering
        enableGrouping
        onColumnOrderChange={setColumnOrder}
        onGlobalFilterChange={setGlobalFilter}
        onSortingChange={setSorting}
        persistState={{
          key: persistKey,
          slices: [
            'columnOrder',
            'globalFilter',
            'grouping',
            'showGlobalFilter',
            'sorting',
          ],
        }}
        renderTopToolbarCustomActions={({ table }) => (
          <Button onClick={() => table.resetPersistedState()}>
            Reset saved state
          </Button>
        )}
        state={{ columnOrder, globalFilter, sorting }}
      />
    </>
  );
};

export const PersistStateControlled = () => (
  <ControlledPersistTable persistKey="mrt-story-persist-controlled-all" />
);

export const PersistStateControlledStrictMode = () => (
  <StrictMode>
    <ControlledPersistTable persistKey="mrt-story-persist-controlled-all-strict" />
  </StrictMode>
);

export const PersistStateStrictModeGlobalFilter = () => (
  <StrictMode>
    <MaterialReactTable
      columns={columns}
      data={data}
      persistState={{
        key: 'mrt-story-persist-strict-filter',
        slices: ['globalFilter', 'showGlobalFilter', 'sorting'],
      }}
      renderTopToolbarCustomActions={({ table }) => (
        <Button onClick={() => table.resetPersistedState()}>
          Reset saved state
        </Button>
      )}
    />
  </StrictMode>
);
