import {
  type ChangeEvent,
  type MouseEvent,
  useCallback,
  useRef,
  useState,
} from 'react';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import { debounce } from '@mui/material/utils';
import { MRT_FilterOptionMenu } from '../menus/MRT_FilterOptionMenu';
import { type MRT_RowData, type MRT_TableInstance } from '../../types';
import {
  parseFromValuesOrFunc,
  parseSlotProps,
  useIsomorphicLayoutEffect,
} from '../../utils/utils';

export interface MRT_GlobalFilterTextFieldProps<TData extends MRT_RowData>
  extends TextFieldProps<'standard'> {
  table: MRT_TableInstance<TData>;
}

export const MRT_GlobalFilterTextField = <TData extends MRT_RowData>({
  table,
  ...rest
}: MRT_GlobalFilterTextFieldProps<TData>) => {
  const {
    options: {
      enableGlobalFilterModes,
      icons: { CloseIcon, SearchIcon },
      localization,
      manualFiltering,
      muiSearchTextFieldProps,
    },
    refs: { isRestoringPersistedState, searchInputRef },
    setGlobalFilter,
    state,
  } = table;
  const { globalFilter, showGlobalFilter } = state;

  const textFieldProps = {
    ...parseFromValuesOrFunc(muiSearchTextFieldProps, {
      table,
    }),
    ...rest,
  };
  const inputSlotProps = parseSlotProps(textFieldProps.slotProps?.input);
  const htmlInputSlotProps = parseSlotProps(
    textFieldProps.slotProps?.htmlInput,
  );

  const syncedGlobalFilter = useRef(globalFilter);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [searchValue, setSearchValue] = useState(globalFilter ?? '');

  const handleChangeDebounced = useCallback(
    debounce(
      (event: ChangeEvent<HTMLInputElement>) => {
        setGlobalFilter(event.target.value ?? undefined);
      },
      manualFiltering ? 500 : 250,
    ),
    [],
  );

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchValue(event.target.value);
    handleChangeDebounced(event);
  };

  const handleGlobalFilterMenuOpen = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClear = () => {
    setSearchValue('');
    setGlobalFilter(undefined);
  };

  useIsomorphicLayoutEffect(() => {
    if (syncedGlobalFilter.current === globalFilter) return;
    syncedGlobalFilter.current = globalFilter;
    if (globalFilter === undefined) {
      handleClear();
    } else {
      setSearchValue(globalFilter);
    }
  }, [globalFilter]);

  return (
    <Collapse
      enter={!isRestoringPersistedState.current}
      exit={!isRestoringPersistedState.current}
      in={showGlobalFilter}
      mountOnEnter
      orientation="horizontal"
      unmountOnExit
    >
      <TextField
        onChange={handleChange}
        placeholder={localization.search}
        size="small"
        value={searchValue ?? ''}
        variant="outlined"
        {...textFieldProps}
        inputRef={(inputRef) => {
          searchInputRef.current = inputRef;
          if (textFieldProps?.inputRef) {
            textFieldProps.inputRef = inputRef;
          }
        }}
        slotProps={{
          ...textFieldProps.slotProps,
          htmlInput: {
            autoComplete: 'off',
            ...htmlInputSlotProps,
          },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <Tooltip title={localization.clearSearch ?? ''}>
                  <span>
                    <IconButton
                      aria-label={localization.clearSearch}
                      disabled={!searchValue?.length}
                      onClick={handleClear}
                      size="small"
                    >
                      <CloseIcon />
                    </IconButton>
                  </span>
                </Tooltip>
              </InputAdornment>
            ),
            startAdornment: enableGlobalFilterModes ? (
              <InputAdornment position="start">
                <Tooltip title={localization.changeSearchMode}>
                  <IconButton
                    aria-label={localization.changeSearchMode}
                    onClick={handleGlobalFilterMenuOpen}
                    size="small"
                    sx={{ height: '1.75rem', width: '1.75rem' }}
                  >
                    <SearchIcon />
                  </IconButton>
                </Tooltip>
              </InputAdornment>
            ) : (
              <SearchIcon style={{ marginRight: '4px' }} />
            ),
            ...inputSlotProps,
            sx: (theme) => ({
              mb: 0,
              ...(parseFromValuesOrFunc(inputSlotProps?.sx, theme) as any),
            }),
          },
        }}
      />
      <MRT_FilterOptionMenu
        anchorEl={anchorEl}
        onSelect={handleClear}
        setAnchorEl={setAnchorEl}
        table={table}
      />
    </Collapse>
  );
};
