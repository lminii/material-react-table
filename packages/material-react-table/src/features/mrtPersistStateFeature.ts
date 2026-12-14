import {
  assignTableAPIs,
  type RowData,
  type TableFeature,
  type TableFeatures,
} from '@tanstack/react-table';
import { type MRT_PersistStateOptions } from '../types';
import { resetPersistedState } from '../utils/persistState.utils';

export interface MRT_Table_PersistState {
  resetPersistedState: () => void;
}

export interface MRT_TableOptions_PersistState {
  persistState?: MRT_PersistStateOptions;
}

declare module '@tanstack/react-table' {
  interface Plugins {
    mrtPersistStateFeature: TableFeature;
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    mrtPersistStateFeature: MRT_Table_PersistState;
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    mrtPersistStateFeature: MRT_TableOptions_PersistState;
  }
}

export const mrtPersistStateFeature: TableFeature = {
  constructTableAPIs: (table) => {
    assignTableAPIs('mrtPersistStateFeature', table, {
      table_resetPersistedState: {
        fn: () => resetPersistedState(table as any),
      },
    });
  },
};
