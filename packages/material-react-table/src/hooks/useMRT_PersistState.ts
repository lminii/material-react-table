import { useEffect, useMemo, useReducer, useRef } from 'react';
import { type MRT_RowData, type MRT_TableInstance } from '../types';
import {
  getPersistStateSlices,
  readPersistedState,
  restorePersistedState,
  writePersistedState,
} from '../utils/persistState.utils';
import { useIsomorphicLayoutEffect } from '../utils/utils';

export const useMRT_PersistState = <TData extends MRT_RowData>(
  table: MRT_TableInstance<TData>,
) => {
  //cannot be changed after initialization
  const persistState = useMemo(() => table.options.persistState, []);
  const rerender = useReducer(() => ({}), {})[1];
  const { state } = table;
  const hasRestored = useRef(false);

  //storage is read after mount so the first client render matches the server render
  useIsomorphicLayoutEffect(() => {
    //restore once: a Strict Mode rerun would read what the save effect wrote from stale controlled state
    if (!persistState || hasRestored.current) return;
    hasRestored.current = true;
    const storedState = readPersistedState(persistState);
    if (!storedState) return;
    restorePersistedState(table, persistState, storedState);
    //the restored state must show at once, without the transitions of a state change
    const { isRestoringPersistedState, tablePaperRef } = table.refs;
    const tablePaper = tablePaperRef.current;
    isRestoringPersistedState.current = true;
    tablePaper?.setAttribute('data-mrt-restoring', '');
    //two frames: the attribute must still be there at the first paint
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        isRestoringPersistedState.current = false;
        tablePaper?.removeAttribute('data-mrt-restoring');
      }),
    );
    //React only notices the store write after paint, so render again before paint
    rerender();
  }, []);

  useEffect(() => {
    if (!persistState || state.columnResizing.isResizingColumn) return;
    writePersistedState(persistState, table.getState());
  }, [
    state.columnResizing.isResizingColumn,
    ...(persistState ? getPersistStateSlices(persistState) : []).map(
      (slice) => state[slice],
    ),
  ]);
};
