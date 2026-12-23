import { useState } from 'react';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TablePagination from '@mui/material/TablePagination';

import {
  EmptyState,
  Panel,
  ProfitLossValue,
  RMultiple,
  SectionHeader,
} from '@/components/ui';

import { ComparisonBarChart } from '@/components/charts';

const ROWS_PER_PAGE = 10;

export default function BreakdownTable({ title, rows = [] }) {
  return (
    <BreakdownTableContent
      key={`${title}:${rows.length}`}
      title={title}
      rows={rows}
    />
  );
}

function BreakdownTableContent({ title, rows }) {
  const [page, setPage] = useState(0);

  const pageCount = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleRows = rows.slice(
    currentPage * ROWS_PER_PAGE,
    (currentPage + 1) * ROWS_PER_PAGE
  );

  return (
    <Panel
      sx={{
        height: '100%',
        maxHeight: { xs: 640, md: 620 },
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <SectionHeader title={title} component='h2' />
      {rows.length === 0 ? (
        <EmptyState
          compact
          title='No closed trades'
          description='Adjust the selected range or filters to expand this analysis.'
        />
      ) : (
        <>
          <ComparisonBarChart rows={rows} />
          <Box
            sx={{
              overflow: 'auto',
              mt: 2,
              maxHeight: { xs: 250, md: 270 },
              flex: 1,
            }}
          >
            <Table size='small' aria-label={`${title} breakdown`}>
              <TableHead>
                <TableRow>
                  <TableCell>{title.replace('P&L by ', '')}</TableCell>
                  <TableCell align='right'>Trades</TableCell>
                  <TableCell align='right'>Win rate</TableCell>
                  <TableCell align='right'>Avg R</TableCell>
                  <TableCell align='right'>Profit factor</TableCell>
                  <TableCell align='right'>Net P&L</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleRows.map((r) => (
                  <TableRow key={r.key} hover>
                    <TableCell>{r.label}</TableCell>
                    <TableCell align='right' className='mono-data'>
                      {r.count}
                    </TableCell>
                    <TableCell align='right' className='mono-data'>
                      {r.winRate !== null ? `${r.winRate}%` : '—'}
                    </TableCell>
                    <TableCell align='right' className='mono-data'>
                      <RMultiple value={r.avgR} colorByValue={false} />
                    </TableCell>
                    <TableCell align='right' className='mono-data'>
                      {r.profitFactor !== null
                        ? r.profitFactor.toFixed(2)
                        : '—'}
                    </TableCell>
                    <TableCell align='right'>
                      <ProfitLossValue value={r.netPnL} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
          {rows.length > ROWS_PER_PAGE && (
            <TablePagination
              component='div'
              count={rows.length}
              page={currentPage}
              onPageChange={(_event, nextPage) => setPage(nextPage)}
              rowsPerPage={ROWS_PER_PAGE}
              rowsPerPageOptions={[]}
              labelRowsPerPage=''
              aria-label={`${title} pagination`}
              sx={{
                flexShrink: 0,
                '.MuiTablePagination-toolbar': {
                  minHeight: 44,
                  px: 0,
                },
              }}
            />
          )}
        </>
      )}
    </Panel>
  );
}
