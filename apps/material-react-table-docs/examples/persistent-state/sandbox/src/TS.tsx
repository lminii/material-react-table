import { Button } from '@mui/material';
import {
  MaterialReactTable,
  useMaterialReactTable,
  type MRT_ColumnDef,
} from 'material-react-table';
import { data, type Person } from './makeData';

//column definitions...
const columns: MRT_ColumnDef<Person>[] = [
  {
    accessorKey: 'firstName',
    header: 'First Name',
  },
  {
    accessorKey: 'lastName',
    header: 'Last Name',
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
    accessorKey: 'salary',
    header: 'Salary',
  },
];
//end

const Example = () => {
  const table = useMaterialReactTable({
    columns,
    data,
    persistState: {
      key: 'mrt-persistent-state-example',
      slices: [
        'columnFilters',
        'columnVisibility',
        'density',
        'globalFilter',
        'showColumnFilters',
        'showGlobalFilter',
        'sorting',
      ],
      storage: 'sessionStorage',
    },
    renderTopToolbarCustomActions: ({ table }) => (
      <Button onClick={() => table.resetPersistedState()}>Reset State</Button>
    ),
  });

  return <MaterialReactTable table={table} />;
};

export default Example;
