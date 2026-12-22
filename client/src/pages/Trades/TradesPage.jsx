import useInitialLoading from '@/hooks/useInitialLoading';
import RefreshStatus from '@/components/ui/RefreshStatus';
import { routes, tradePath } from '@/config/routes';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TablePagination from '@mui/material/TablePagination';
import TableSortLabel from '@mui/material/TableSortLabel';
import IconButton from '@mui/material/IconButton';
import Checkbox from '@mui/material/Checkbox';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Toolbar from '@mui/material/Toolbar';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemText from '@mui/material/ListItemText';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/HighlightOffOutlined';
import DownloadIcon from '@mui/icons-material/DownloadOutlined';
import LabelIcon from '@mui/icons-material/LabelOutlined';
import ViewColumnIcon from '@mui/icons-material/ViewColumnOutlined';
import Tooltip from '@mui/material/Tooltip';
import { format } from 'date-fns';

import * as tradeApi from '@/services/tradeService';
import useFilterStore, { resolveDateRange } from '@/store/useFilterStore';
import TradeFormDialog from '@/pages/Trades/TradeFormDialog';
import PageHeader from '@/components/PageHeader';
import {
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  Panel,
  ProfitLossValue,
  RMultiple,
  SearchField,
  SensitiveValue,
  Tag,
  TradeDirection,
} from '@/components/ui';

import api from '@/services/api';
import BulkEditDialog from '@/pages/Trades/BulkEditDialog';
import TableLayoutDialog from '@/pages/Trades/TableLayoutDialog';
import { snapshotFilters } from '@/components/SavedFilters';

const TRADE_COLUMNS = [
  { id: 'entryTime', label: 'Date', sortable: true, required: true },
  { id: 'symbol', label: 'Symbol', sortable: true, required: true },
  { id: 'direction', label: 'Direction', sortable: true },
  { id: 'quantity', label: 'Qty', sortable: true, numeric: true },
  { id: 'entryPrice', label: 'Entry', sortable: true, numeric: true },
  { id: 'exitPrice', label: 'Exit', sortable: true, numeric: true },
  {
    id: 'netPnL',
    label: 'Net P&L',
    sortable: true,
    numeric: true,
    required: true,
  },
  { id: 'rMultiple', label: 'R', sortable: true, numeric: true },
  { id: 'setup', label: 'Setup', sortable: true },
  { id: 'session', label: 'Session', sortable: true },
  {
    id: 'holdingTimeSeconds',
    label: 'Duration',
    sortable: true,
    numeric: true,
  },
  { id: 'tags', label: 'Tags' },
  { id: 'followedPlan', label: 'Plan', sortable: true },
];

const DEFAULT_VISIBLE_COLUMNS = TRADE_COLUMNS.map((column) => column.id);

function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function TradesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const filters = useFilterStore();

  const [trades, setTrades] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const initialLoading = useInitialLoading(loading);
  const [error, setError] = useState(null);

  const [accounts, setAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [newAccountOpen, setNewAccountOpen] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');

  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const searchInputRef = useRef(null);

  const [selected, setSelected] = useState([]);
  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  const [bulkTagValue, setBulkTagValue] = useState('');
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [sortBy, setSortBy] = useState('entryTime');
  const [sortDir, setSortDir] = useState('desc');
  const [columnMenuAnchor, setColumnMenuAnchor] = useState(null);
  const [visibleColumns, setVisibleColumns] = useState(DEFAULT_VISIBLE_COLUMNS);
  const [density, setDensity] = useState('compact');
  const [layoutLoading, setLayoutLoading] = useState(true);
  const [layoutBusy, setLayoutBusy] = useState(false);
  const [layoutError, setLayoutError] = useState('');
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  useEffect(() => {
    let active = true;
    api
      .get('/settings/workspace')
      .then(({ data }) => {
        if (!active) return;
        const layout = data.tradeLayout;
        if (layout) {
          setVisibleColumns(layout.columns);
          setDensity(layout.density);
          setSortBy(layout.sortBy);
          setSortDir(layout.sortDir);
          setSearchInput(layout.search || '');
          setSearch(layout.search || '');
          if (!useFilterStore.getState().filtersTouched)
            useFilterStore.setState({
              ...layout.filters,
              filtersTouched: true,
            });
        }
      })
      .catch(() => {
        if (active)
          setLayoutError(
            'Saved table layout could not be loaded. Reload to retry.'
          );
      })
      .finally(() => {
        if (active) setLayoutLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (layoutLoading) return;
    const params = new URLSearchParams(location.search);
    if (params.has('symbol') || params.has('tag')) {
      useFilterStore.getState().reset();
      useFilterStore.setState({
        symbol: params.get('symbol') || '',
        tags: params.has('tag') ? [params.get('tag')] : [],
      });
      setSearchInput('');
      setSearch('');
    }
  }, [location.search, layoutLoading]);
  async function saveLayout() {
    setLayoutBusy(true);
    setLayoutError('');
    try {
      await api.put('/settings/workspace', {
        tradeLayout: {
          columns: visibleColumns,
          density,
          sortBy,
          sortDir,
          search: searchInput,
          filters: snapshotFilters(useFilterStore.getState()),
        },
      });
      setToast('Table layout saved.');
      return true;
    } catch {
      setLayoutError('Unable to save table layout. Please retry.');
      return false;
    } finally {
      setLayoutBusy(false);
    }
  }
  const orderedColumns = visibleColumns
    .map((id) => TRADE_COLUMNS.find((c) => c.id === id))
    .filter(Boolean);

  const requestSequence = useRef(0);
  const loadTrades = useCallback(
    async (
      page = 1,
      limit = 25,
      searchTerm = '',
      nextSortBy = sortBy,
      nextSortDir = sortDir
    ) => {
      const sequence = ++requestSequence.current;
      setLoading(true);
      setError(null);
      try {
        const range = resolveDateRange(
          filters.datePreset,
          filters.customFrom,
          filters.customTo
        );
        const data = await tradeApi.fetchTrades({
          page,
          limit,
          search: searchTerm || undefined,
          accountId: filters.accountId || undefined,
          symbol: filters.symbol || undefined,
          strategy: filters.strategy || undefined,
          followedPlan: filters.followedPlan || undefined,
          outcome: filters.outcome || undefined,
          setup: filters.setup || undefined,
          direction: filters.direction || undefined,
          session: filters.session || undefined,
          tags: filters.tags?.length ? filters.tags : undefined,
          dateFrom: range.dateFrom
            ? new Date(range.dateFrom).toISOString()
            : undefined,
          dateTo: range.dateTo
            ? new Date(range.dateTo).toISOString()
            : undefined,
          sortBy: nextSortBy,
          sortDir: nextSortDir,
        });
        if (sequence !== requestSequence.current) return;
        setTrades(data.items);
        setPagination(data.pagination);
        setSelected([]);
      } catch (err) {
        if (sequence !== requestSequence.current) return;
        setError(
          err.response?.data?.error?.message ||
            err.message ||
            'Failed to load trades'
        );
      } finally {
        if (sequence === requestSequence.current) setLoading(false);
      }
    },
    [
      filters.accountId,
      filters.customFrom,
      filters.customTo,
      filters.datePreset,
      filters.direction,
      filters.session,
      filters.setup,
      filters.followedPlan,
      filters.outcome,
      filters.strategy,
      filters.symbol,
      filters.tags,
      sortBy,
      sortDir,
    ]
  );

  const handleSort = (columnId) => {
    const nextDirection =
      sortBy === columnId && sortDir === 'asc' ? 'desc' : 'asc';
    setSortBy(columnId);
    setSortDir(nextDirection);
  };

  const toggleColumn = (columnId) => {
    const column = TRADE_COLUMNS.find((item) => item.id === columnId);
    if (column?.required) return;
    setVisibleColumns((current) => {
      const next = current.includes(columnId)
        ? current.filter((id) => id !== columnId)
        : [...current, columnId];
      return next;
    });
  };

  const isVisible = (columnId) => visibleColumns.includes(columnId);

  const loadAccounts = useCallback(async () => {
    setAccountsLoading(true);
    try {
      const data = await tradeApi.fetchAccounts();
      setAccounts(data);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to load accounts'
      );
    } finally {
      setAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    if (layoutLoading) return;
    loadTrades(1, pagination.limit, search);
  }, [loadTrades, search, layoutLoading, pagination.limit]);

  // Debounce search input -> triggers a fresh server-side query
  useEffect(() => {
    const timer = setTimeout(() => {
      if (layoutLoading) return;
      setSearch(searchInput);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, layoutLoading]);

  const handleCreateAccount = async () => {
    if (!newAccountName.trim()) return;
    try {
      await tradeApi.createAccount({ name: newAccountName.trim() });
      setNewAccountName('');
      setNewAccountOpen(false);
      loadAccounts();
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to create account'
      );
    }
  };

  const openCreateForm = () => {
    setEditingTrade(null);
    setFormOpen(true);
  };

  const openEditForm = (trade) => {
    setEditingTrade(trade);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload, pendingScreenshots = []) => {
    try {
      let savedTrade;
      if (editingTrade) {
        savedTrade = await tradeApi.updateTrade(editingTrade._id, payload);
        setToast('Trade updated');
      } else {
        savedTrade = await tradeApi.createTrade(payload);
      }
      for (const screenshot of pendingScreenshots) {
        savedTrade = await tradeApi.uploadScreenshot(
          savedTrade._id,
          screenshot.file,
          screenshot.phase,
          screenshot.caption
        );
      }
      if (!editingTrade) {
        setToast('Trade created');
      }
      setFormOpen(false);
      loadTrades(pagination.page, pagination.limit, search);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to save trade'
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await tradeApi.deleteTrade(deleteTarget._id);
      setToast('Trade deleted');
      setDeleteTarget(null);
      loadTrades(pagination.page, pagination.limit, search);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Failed to delete trade'
      );
    }
  };

  const toggleSelectAll = (e) => {
    setSelected(e.target.checked ? trades.map((t) => t._id) : []);
  };

  const toggleSelectOne = (tradeId) => {
    setSelected((prev) =>
      prev.includes(tradeId)
        ? prev.filter((id) => id !== tradeId)
        : [...prev, tradeId]
    );
  };

  const runBulkDelete = async () => {
    try {
      await tradeApi.bulkDeleteTrades(selected);
      setToast(`${selected.length} trade(s) deleted`);
      setBulkDeleteOpen(false);
      loadTrades(pagination.page, pagination.limit, search);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          err.message ||
          'Bulk delete failed'
      );
    }
  };

  const runBulkTag = async () => {
    const tags = bulkTagValue
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (tags.length === 0) return;
    try {
      await tradeApi.bulkTagTrades(selected, tags);
      setToast(`Tagged ${selected.length} trade(s)`);
      setBulkTagOpen(false);
      setBulkTagValue('');
      loadTrades(pagination.page, pagination.limit, search);
    } catch (err) {
      setError(
        err.response?.data?.error?.message || err.message || 'Bulk tag failed'
      );
    }
  };

  const handleExport = () => {
    const url = tradeApi.exportTradesUrl({ search: search || undefined });
    window.open(url, '_blank');
  };

  const hasAccounts = accounts.length > 0;
  const allOnPageSelected =
    trades.length > 0 && selected.length === trades.length;

  // Keyboard shortcuts: "/" focuses search, "n" opens the new-trade dialog.
  // Both are ignored while typing in any input/textarea, or while another
  // dialog is already open, so they never hijack normal typing.
  useEffect(() => {
    const anyDialogOpen =
      formOpen ||
      !!deleteTarget ||
      bulkEditOpen ||
      bulkTagOpen ||
      bulkDeleteOpen ||
      newAccountOpen;
    const handleKeyDown = (e) => {
      const isTypingTarget =
        ['INPUT', 'TEXTAREA'].includes(e.target.tagName) ||
        e.target.isContentEditable;
      if (isTypingTarget || anyDialogOpen) return;
      if (e.key === routes.dashboard) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'n' && hasAccounts) {
        e.preventDefault();
        openCreateForm();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    formOpen,
    deleteTarget,
    bulkEditOpen,
    bulkTagOpen,
    bulkDeleteOpen,
    newAccountOpen,
    hasAccounts,
  ]);

  return (
    <Box>
      {layoutError && <Alert severity='error'>{layoutError}</Alert>}
      {bulkEditOpen && (
        <BulkEditDialog
          ids={selected}
          onClose={() => setBulkEditOpen(false)}
          onSaved={(count) => {
            setToast(`Updated ${count} trades.`);
            loadTrades(pagination.page, pagination.limit, search);
          }}
        />
      )}
      <PageHeader
        eyebrow='Trading workspace'
        title='Trades'
        description={`${pagination.total.toLocaleString()} recorded trade${pagination.total === 1 ? '' : 's'} · Review execution, context, and process without losing the detail.`}
        actions={
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
            }}
          >
            <Button
              component={RouterLink}
              to={routes.import}
              variant='outlined'
              size='small'
            >
              Import
            </Button>
            <Button
              variant='outlined'
              size='small'
              startIcon={<DownloadIcon />}
              onClick={handleExport}
            >
              Export CSV
            </Button>
            <Button
              variant='outlined'
              size='small'
              onClick={() => setNewAccountOpen(true)}
            >
              New account
            </Button>
            <Tooltip title={hasAccounts ? 'Shortcut: n' : ''}>
              <span>
                <Button
                  variant='contained'
                  size='small'
                  startIcon={<AddIcon />}
                  onClick={openCreateForm}
                  disabled={!hasAccounts}
                >
                  New trade
                </Button>
              </span>
            </Tooltip>
          </Box>
        }
      />

      {error && (
        <ErrorState
          compact
          message={error}
          onClose={() => setError(null)}
          sx={{ mb: 4 }}
        />
      )}
      {toast && (
        <Alert severity='success' onClose={() => setToast(null)} sx={{ mb: 2 }}>
          {toast}
        </Alert>
      )}

      {!accountsLoading && !hasAccounts && (
        <Alert severity='info' sx={{ mb: 2 }}>
          Create at least one account before logging trades. Use "New account"
          above.
        </Alert>
      )}

      <Panel padding={0}>
        <Toolbar
          disableGutters
          sx={{
            px: 3,
            py: 2,
            gap: 2,
            flexWrap: 'wrap',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <SearchField
            inputRef={searchInputRef}
            label='Search trades'
            placeholder='Symbol, setup, tags, notes…  (/)'
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            sx={{ width: { xs: '100%', sm: 340 } }}
          />
          <Typography variant='caption' color='text.secondary' sx={{ flex: 1 }}>
            {loading
              ? 'Updating results…'
              : `Showing ${trades.length} of ${pagination.total}`}
          </Typography>
          <Button
            size='small'
            variant='outlined'
            startIcon={<ViewColumnIcon />}
            onClick={(event) => setColumnMenuAnchor(event.currentTarget)}
            aria-haspopup='menu'
            aria-expanded={Boolean(columnMenuAnchor)}
          >
            Columns
          </Button>
          <TableLayoutDialog
            columns={TRADE_COLUMNS}
            visible={visibleColumns}
            setVisible={setVisibleColumns}
            density={density}
            setDensity={setDensity}
            onSave={saveLayout}
            busy={layoutBusy || layoutLoading}
            error={layoutError}
          />
          <Menu
            anchorEl={columnMenuAnchor}
            open={Boolean(columnMenuAnchor)}
            onClose={() => setColumnMenuAnchor(null)}
          >
            {TRADE_COLUMNS.map((column) => (
              <MenuItem
                key={column.id}
                dense
                disabled={column.required}
                onClick={() => toggleColumn(column.id)}
              >
                <Checkbox size='small' checked={isVisible(column.id)} />
                <ListItemText
                  primary={column.label}
                  secondary={column.required ? 'Required' : undefined}
                />
              </MenuItem>
            ))}
          </Menu>
        </Toolbar>
        {selected.length > 0 && (
          <Toolbar
            sx={{
              bgcolor: 'action.selected',
              minHeight: '48px !important',
            }}
          >
            <Typography variant='body2' sx={{ flex: 1 }}>
              {selected.length} selected
            </Typography>
            <Button
              size='small'
              startIcon={<LabelIcon />}
              onClick={() => setBulkTagOpen(true)}
              sx={{ mr: 1 }}
            >
              Add tags
            </Button>
            <Button onClick={() => setBulkEditOpen(true)}>Edit selected</Button>
            <Button
              size='small'
              color='error'
              startIcon={<DeleteIcon />}
              onClick={() => setBulkDeleteOpen(true)}
            >
              Delete
            </Button>
          </Toolbar>
        )}
        <RefreshStatus refreshing={loading && !initialLoading} />
        <TableContainer
          aria-busy={loading}
          sx={{ maxHeight: { xs: 'none', lg: 'calc(100vh - 330px)' } }}
        >
          <Table
            size={density === 'compact' ? 'small' : 'medium'}
            stickyHeader
            aria-label='Trades'
          >
            <TableHead>
              <TableRow>
                <TableCell padding='checkbox'>
                  <Checkbox
                    indeterminate={
                      selected.length > 0 && selected.length < trades.length
                    }
                    checked={allOnPageSelected}
                    onChange={toggleSelectAll}
                  />
                </TableCell>
                {orderedColumns.map((column) => (
                  <TableCell
                    key={column.id}
                    align={
                      column.numeric
                        ? 'right'
                        : column.id === 'followedPlan'
                          ? 'center'
                          : 'left'
                    }
                  >
                    {column.sortable ? (
                      <TableSortLabel
                        active={sortBy === column.id}
                        direction={sortBy === column.id ? sortDir : 'asc'}
                        onClick={() => handleSort(column.id)}
                      >
                        {column.label}
                      </TableSortLabel>
                    ) : (
                      column.label
                    )}
                  </TableCell>
                ))}
                <TableCell align='right'>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {initialLoading && (
                <TableRow>
                  <TableCell
                    colSpan={visibleColumns.length + 2}
                    align='center'
                    sx={{ py: 4 }}
                  >
                    <LoadingState compact label='Loading trades…' />
                  </TableCell>
                </TableRow>
              )}

              {!initialLoading && trades.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={visibleColumns.length + 2}
                    align='center'
                    sx={{ py: 4 }}
                  >
                    <EmptyState
                      compact
                      title={
                        search
                          ? 'No matching trades'
                          : hasAccounts
                            ? 'No trades recorded'
                            : 'Create an account first'
                      }
                      description={
                        search
                          ? 'Adjust your search or clear it to see more trades.'
                          : hasAccounts
                            ? 'Use New trade to record your first execution.'
                            : 'An account is required before trades can be recorded.'
                      }
                    />
                  </TableCell>
                </TableRow>
              )}

              {!initialLoading &&
                trades.map((t) => (
                  <TableRow
                    key={t._id}
                    hover
                    selected={selected.includes(t._id)}
                  >
                    <TableCell
                      padding='checkbox'
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={selected.includes(t._id)}
                        onChange={() => toggleSelectOne(t._id)}
                        inputProps={{
                          'aria-label': `Select ${t.symbol} trade`,
                        }}
                      />
                    </TableCell>
                    {orderedColumns.map((column) => {
                      switch (column.id) {
                        case 'entryTime':
                          return (
                            <TableCell
                              key={column.id}
                              className='mono-data'
                              sx={{ whiteSpace: 'nowrap' }}
                            >
                              <Typography variant='body2' className='mono-data'>
                                {format(new Date(t.entryTime), 'MMM d, yyyy')}
                              </Typography>
                              <Typography
                                variant='caption'
                                color='text.secondary'
                                className='mono-data'
                              >
                                {format(new Date(t.entryTime), 'HH:mm')}
                              </Typography>
                            </TableCell>
                          );
                        case 'symbol':
                          return (
                            <TableCell
                              key={column.id}
                              sx={{ fontWeight: 700, letterSpacing: '0.02em' }}
                            >
                              <Typography
                                component={RouterLink}
                                to={tradePath(t._id)}
                                sx={{
                                  color: 'inherit',
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                  '&:hover': { textDecoration: 'underline' },
                                  '&:focus-visible': {
                                    outline: '2px solid var(--ts-focus-ring)',
                                    outlineOffset: 2,
                                  },
                                }}
                              >
                                {t.symbol}
                              </Typography>
                            </TableCell>
                          );
                        case 'direction':
                          return (
                            <TableCell key={column.id}>
                              <TradeDirection direction={t.direction} />
                            </TableCell>
                          );
                        case 'quantity':
                          return (
                            <TableCell
                              key={column.id}
                              align='right'
                              className='mono-data'
                            >
                              <SensitiveValue component='span'>
                                {t.quantity}
                              </SensitiveValue>
                            </TableCell>
                          );
                        case 'entryPrice':
                          return (
                            <TableCell
                              key={column.id}
                              align='right'
                              className='mono-data'
                            >
                              <SensitiveValue component='span'>
                                {t.entryPrice?.toFixed(2)}
                              </SensitiveValue>
                            </TableCell>
                          );
                        case 'exitPrice':
                          return (
                            <TableCell
                              key={column.id}
                              align='right'
                              className='mono-data'
                            >
                              <SensitiveValue component='span'>
                                {t.exitPrice !== null &&
                                t.exitPrice !== undefined
                                  ? t.exitPrice.toFixed(2)
                                  : '—'}
                              </SensitiveValue>
                            </TableCell>
                          );
                        case 'netPnL':
                          return (
                            <TableCell key={column.id} align='right'>
                              <ProfitLossValue value={t.netPnL} />
                            </TableCell>
                          );
                        case 'rMultiple':
                          return (
                            <TableCell key={column.id} align='right'>
                              <RMultiple value={t.rMultiple} />
                            </TableCell>
                          );
                        case 'setup':
                          return (
                            <TableCell
                              key={column.id}
                              sx={{ whiteSpace: 'nowrap' }}
                            >
                              {t.setup || '—'}
                            </TableCell>
                          );
                        case 'session':
                          return (
                            <TableCell
                              key={column.id}
                              sx={{ whiteSpace: 'nowrap' }}
                            >
                              {t.session}
                            </TableCell>
                          );
                        case 'holdingTimeSeconds':
                          return (
                            <TableCell
                              key={column.id}
                              align='right'
                              className='mono-data'
                            >
                              {formatDuration(t.holdingTimeSeconds)}
                            </TableCell>
                          );
                        case 'tags':
                          return (
                            <TableCell key={column.id} sx={{ minWidth: 130 }}>
                              {(t.tags || []).slice(0, 3).map((tag) => (
                                <Tag
                                  key={tag}
                                  label={tag}
                                  sx={{ mr: 0.5, mb: 0.5 }}
                                />
                              ))}
                              {(t.tags || []).length > 3 && (
                                <Tag label={`+${t.tags.length - 3}`} />
                              )}
                            </TableCell>
                          );
                        case 'followedPlan':
                          return (
                            <TableCell key={column.id} align='center'>
                              {t.followedPlan === true && (
                                <Tooltip title='Plan followed'>
                                  <CheckIcon fontSize='small' color='success' />
                                </Tooltip>
                              )}
                              {t.followedPlan === false && (
                                <Tooltip title='Plan not followed'>
                                  <CloseIcon fontSize='small' color='error' />
                                </Tooltip>
                              )}
                              {(t.followedPlan === null ||
                                t.followedPlan === undefined) &&
                                '—'}
                            </TableCell>
                          );
                        default:
                          return null;
                      }
                    })}
                    <TableCell
                      align='right'
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Tooltip title='Edit trade'>
                        <IconButton
                          size='small'
                          aria-label='Edit trade'
                          onClick={() => openEditForm(t)}
                        >
                          <EditIcon fontSize='small' />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title='Delete trade'>
                        <IconButton
                          size='small'
                          aria-label='Delete trade'
                          onClick={() => setDeleteTarget(t)}
                        >
                          <DeleteIcon fontSize='small' />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component='div'
          count={pagination.total}
          page={pagination.page - 1}
          rowsPerPage={pagination.limit}
          rowsPerPageOptions={[25, 50, 100]}
          onPageChange={(e, newPage) =>
            loadTrades(newPage + 1, pagination.limit, search)
          }
          onRowsPerPageChange={(e) =>
            setPagination((current) => ({
              ...current,
              page: 1,
              limit: parseInt(e.target.value, 10),
            }))
          }
        />
      </Panel>

      <TradeFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        accounts={accounts}
        initialTrade={editingTrade}
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        title='Delete trade?'
        description={`This permanently deletes the ${deleteTarget?.symbol || ''} trade${deleteTarget ? ` from ${format(new Date(deleteTarget.entryTime), 'PP')}` : ''}. This cannot be undone.`}
        confirmLabel='Delete trade'
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ConfirmationDialog
        open={bulkDeleteOpen}
        title={`Delete ${selected.length} trades?`}
        description='This permanently deletes the selected trades. This cannot be undone.'
        confirmLabel='Delete trades'
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={runBulkDelete}
      />

      <Dialog open={bulkTagOpen} onClose={() => setBulkTagOpen(false)}>
        <DialogTitle>Add tags to {selected.length} trades</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label='Tags (comma separated)'
            value={bulkTagValue}
            onChange={(e) => setBulkTagValue(e.target.value)}
            sx={{ mt: 1, width: '100%', minWidth: { sm: 320 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkTagOpen(false)}>Cancel</Button>
          <Button variant='contained' onClick={runBulkTag}>
            Apply
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={newAccountOpen} onClose={() => setNewAccountOpen(false)}>
        <DialogTitle>New account</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label='Account name'
            value={newAccountName}
            onChange={(e) => setNewAccountName(e.target.value)}
            sx={{ mt: 1, width: '100%', minWidth: { sm: 320 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNewAccountOpen(false)}>Cancel</Button>
          <Button variant='contained' onClick={handleCreateAccount}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
