import {
  getDefaultColumnOrderIds,
  getLeadingDisplayColumnIds,
  getTrailingDisplayColumnIds,
} from './displayColumn.utils';
import {
  type MRT_ColumnFiltersState,
  type MRT_DensityState,
  type MRT_PersistStateOptions,
  type MRT_PersistStateSlice,
  type MRT_RowData,
  type MRT_SortingState,
  type MRT_TableInstance,
  type MRT_TableState,
} from '../types';

type MRT_StoredState = Partial<Record<MRT_PersistStateSlice, unknown>>;

const PERSIST_STATE_VERSION = 1;

const defaultPersistStateSlices: MRT_PersistStateSlice[] = [
  'columnOrder',
  'columnPinning',
  'columnSizing',
  'columnVisibility',
  'density',
  'sorting',
];

const dateFilterVariants = [
  'date',
  'date-range',
  'datetime',
  'datetime-range',
  'time',
  'time-range',
];

const densities = ['comfortable', 'compact', 'spacious'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const isPrimitive = (value: unknown) =>
  value === null || ['boolean', 'number', 'string'].includes(typeof value);

//Date and dayjs filter values do not survive JSON
const isStorableFilterValue = (value: unknown) =>
  isPrimitive(value) || (Array.isArray(value) && value.every(isPrimitive));

const pickEntries = (
  value: Record<string, unknown>,
  keep: (id: string, entry: unknown) => boolean,
) =>
  Object.assign(
    {},
    ...Object.entries(value)
      .filter(([id, entry]) => keep(id, entry))
      .map(([id, entry]) => ({ [id]: entry })),
  );

export const getPersistStateSlices = (persistState: MRT_PersistStateOptions) =>
  persistState.slices ?? defaultPersistStateSlices;

const getStorage = (persistState: MRT_PersistStateOptions): null | Storage => {
  try {
    return window[persistState.storage ?? 'localStorage'];
  } catch {
    return null;
  }
};

export const readPersistedState = (
  persistState: MRT_PersistStateOptions,
): MRT_StoredState | null => {
  try {
    const stored = JSON.parse(
      getStorage(persistState)?.getItem(persistState.key) ?? 'null',
    );
    return isRecord(stored) &&
      stored.version === PERSIST_STATE_VERSION &&
      isRecord(stored.state)
      ? stored.state
      : null;
  } catch {
    return null;
  }
};

export const writePersistedState = <TData extends MRT_RowData>(
  persistState: MRT_PersistStateOptions,
  state: MRT_TableState<TData>,
) => {
  try {
    getStorage(persistState)?.setItem(
      persistState.key,
      JSON.stringify({
        state: Object.assign(
          {},
          ...getPersistStateSlices(persistState).map((slice) => ({
            [slice]:
              slice === 'columnFilters'
                ? state.columnFilters.filter((filter) =>
                    isStorableFilterValue(filter.value),
                  )
                : state[slice],
          })),
        ),
        version: PERSIST_STATE_VERSION,
      }),
    );
  } catch {
    //storage can be full or blocked, and persisting state is best effort
  }
};

export const restorePersistedState = <TData extends MRT_RowData>(
  table: MRT_TableInstance<TData>,
  persistState: MRT_PersistStateOptions,
  storedState: MRT_StoredState,
) => {
  const columnIds = new Set(
    table.getAllLeafColumns().map((column) => column.id),
  );
  const getColumn = (id: unknown) =>
    typeof id === 'string' && columnIds.has(id)
      ? table.getColumn(id)
      : undefined;
  const filterFns = table.options.filterFns ?? {};
  let globalFilter: unknown = table.getState().globalFilter;
  let hasRestoredSorting = false;

  getPersistStateSlices(persistState).forEach((slice) => {
    const value = storedState[slice];
    switch (slice) {
      case 'columnFilterFns':
        if (isRecord(value)) {
          const picked = pickEntries(
            value,
            (id, fn) =>
              columnIds.has(id) &&
              typeof fn === 'string' &&
              Object.hasOwn(filterFns, fn),
          );
          table.setColumnFilterFns((old) => ({ ...old, ...picked }));
        }
        break;
      case 'columnFilters':
        if (Array.isArray(value)) {
          table.setColumnFilters(
            value.filter((filter) => {
              if (!isRecord(filter) || !isStorableFilterValue(filter.value)) {
                return false;
              }
              const column = getColumn(filter.id);
              return (
                !!column?.getCanFilter() &&
                !dateFilterVariants.includes(
                  column.columnDef.filterVariant as string,
                )
              );
            }) as MRT_ColumnFiltersState,
          );
        }
        break;
      case 'columnOrder':
        if (isStringArray(value)) {
          table.setColumnOrder(
            getDefaultColumnOrderIds({
              ...table.options,
              state: {
                ...table.getState(),
                columnOrder: value.filter((id) => columnIds.has(id)),
              },
            }),
          );
        }
        break;
      case 'columnPinning':
        if (
          isRecord(value) &&
          isStringArray(value.start) &&
          isStringArray(value.end)
        ) {
          const canPin = (id: string) => !!getColumn(id)?.getCanPin();
          table.setColumnPinning({
            end: value.end.filter(canPin),
            start: value.start.filter(canPin),
          });
        }
        break;
      case 'columnSizing':
        if (isRecord(value)) {
          const picked = pickEntries(
            value,
            (id, size) =>
              !!getColumn(id)?.getCanResize() &&
              typeof size === 'number' &&
              Number.isFinite(size) &&
              size > 0,
          );
          table.setColumnSizing((old) => ({ ...old, ...picked }));
        }
        break;
      case 'columnVisibility':
        if (isRecord(value)) {
          const picked = pickEntries(
            value,
            (id, visible) =>
              !!getColumn(id)?.getCanHide() && typeof visible === 'boolean',
          );
          table.setColumnVisibility((old) => ({ ...old, ...picked }));
        }
        break;
      case 'density':
        if (typeof value === 'string' && densities.includes(value)) {
          table.setDensity(value as MRT_DensityState);
        }
        break;
      case 'globalFilter':
        if (typeof value === 'string' && table.options.enableGlobalFilter) {
          table.setGlobalFilter(value);
          globalFilter = value;
        }
        break;
      case 'globalFilterFn':
        if (typeof value === 'string' && Object.hasOwn(filterFns, value)) {
          table.setGlobalFilterFn(value);
        }
        break;
      case 'grouping':
        if (isStringArray(value)) {
          table.setGrouping(
            value.filter((id) => !!getColumn(id)?.getCanGroup()),
          );
        }
        break;
      case 'pagination':
        if (
          isRecord(value) &&
          Number.isInteger(value.pageSize) &&
          (value.pageSize as number) > 0
        ) {
          table.setPageSize(value.pageSize as number);
        }
        break;
      case 'showColumnFilters':
        if (typeof value === 'boolean') {
          table.setShowColumnFilters(value);
        }
        break;
      case 'showGlobalFilter':
        if (typeof value === 'boolean') {
          table.setShowGlobalFilter(value);
        }
        break;
      case 'sorting':
        if (Array.isArray(value)) {
          hasRestoredSorting = true;
          table.setSorting(
            value
              .filter(
                (sort) =>
                  isRecord(sort) &&
                  typeof sort.desc === 'boolean' &&
                  !!getColumn(sort.id)?.getCanSort(),
              )
              .map(({ desc, id }) => ({ desc, id })) as MRT_SortingState,
          );
        }
        break;
    }
  });

  //grouping adds the mrt-row-expand display column, which needs a place in the column order
  if (
    getPersistStateSlices(persistState).includes('grouping') &&
    table.getState().grouping.length
  ) {
    table.setColumnOrder((old) =>
      getDefaultColumnOrderIds({
        ...table.options,
        state: { ...table.getState(), columnOrder: old },
      }),
    );
  }

  //the ranked results effect in useMRT_Effects leaves a restored sort alone while the global filter has this value
  if (hasRestoredSorting) {
    table.refs.persistedSort.current = { globalFilter };
  }
};

export const resetPersistedState = <TData extends MRT_RowData>(
  table: MRT_TableInstance<TData>,
) => {
  const {
    initialState,
    options: { persistState },
  } = table;
  if (!persistState) return;
  const slices = getPersistStateSlices(persistState);
  slices.forEach((slice) => {
    switch (slice) {
      case 'columnFilterFns':
        table.setColumnFilterFns(initialState.columnFilterFns);
        break;
      case 'columnFilters':
        table.resetColumnFilters();
        break;
      case 'columnOrder': {
        const tableOptions = {
          ...table.options,
          state: {
            ...table.getState(),
            ...(slices.includes('grouping') && {
              grouping: initialState.grouping,
            }),
          },
        };
        const leadingIds: string[] = getLeadingDisplayColumnIds(tableOptions);
        const trailingIds: string[] = getTrailingDisplayColumnIds(tableOptions);
        table.setColumnOrder([
          ...leadingIds,
          ...initialState.columnOrder.filter(
            (id) => !leadingIds.includes(id) && !trailingIds.includes(id),
          ),
          ...trailingIds,
        ]);
        break;
      }
      case 'columnPinning':
        table.resetColumnPinning();
        break;
      case 'columnSizing':
        table.resetColumnSizing();
        break;
      case 'columnVisibility':
        table.resetColumnVisibility();
        break;
      case 'density':
        table.setDensity(initialState.density);
        break;
      case 'globalFilter':
        table.resetGlobalFilter();
        break;
      case 'globalFilterFn':
        table.setGlobalFilterFn(initialState.globalFilterFn);
        break;
      case 'grouping':
        table.resetGrouping();
        break;
      case 'pagination':
        table.resetPageSize();
        break;
      case 'showColumnFilters':
        table.setShowColumnFilters(initialState.showColumnFilters);
        break;
      case 'showGlobalFilter':
        table.setShowGlobalFilter(initialState.showGlobalFilter);
        break;
      case 'sorting':
        table.resetSorting();
        break;
    }
  });

  //the ranked results effect in useMRT_Effects must not put an earlier sort back after the reset
  if (slices.includes('sorting')) {
    table.refs.persistedSort.current = {
      globalFilter: slices.includes('globalFilter')
        ? initialState.globalFilter
        : table.getState().globalFilter,
    };
  }
};
