import {
  MaterialReactTable,
  useMaterialReactTable,
  type MRT_ColumnDef,
} from 'material-react-table';
import { data, type Person } from './makeData';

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
    accessorKey: 'email',
    header: 'Email',
  },
  {
    accessorKey: 'city',
    header: 'City',
  },
];

const Example = () => {
  const table = useMaterialReactTable({
    columns,
    data,
    enableCellSelection: true, //drag over cells, then press Ctrl/Cmd + C
  });

  return <MaterialReactTable table={table} />;
};

export default Example;
