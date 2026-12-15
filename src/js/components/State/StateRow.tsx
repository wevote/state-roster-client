import { Box, Link, TableCell, TableRow, Tooltip, Typography } from '@mui/material';
import PlayCircleOutline from '@mui/icons-material/PlayCircleOutlineOutlined';
import { renderLog } from '../../common/utils/logging';
import numberWithCommas from '../../common/utils/numberWithCommas';
import type { StateSummary } from '../../react-query/apiTypes';
import { urlColumn, type UrlColumn } from '../../utils/regionUrls';
import { electionKey } from '../../utils/runUtils';
import { ago } from '../../utils/timeAndSizeFormat';
import UrlList from '../StateUrls/UrlList';
import SourceLinks from '../Widgets/SourceLinks';
import Stage from '../Widgets/Stage';
import StatusText from '../Widgets/StatusText';
import To from '../Widgets/To';

function nextCheck (after: string | null | undefined): string | null {
  if (!after) return null;
  const days = Math.ceil((new Date(`${after}T00:00:00Z`).getTime() - Date.now()) / 86400000);
  if (days > 1) return `${days} days until next retrieve`;
  return days === 1 ? '1 day until next retrieve' : `Due for a retrieve since ${after}`;
}

const ROW_ACTION = 'state-row-action';
const rowSx = {
  '@media (hover: hover)': {
    [`& .${ROW_ACTION}`]: { maxHeight: 0, opacity: 0, overflow: 'hidden', paddingTop: 0, transition: 'max-height 0.2s, opacity 0.2s, padding-top 0.2s' },
    [`&:hover .${ROW_ACTION}, &:focus-within .${ROW_ACTION}`]: { maxHeight: '10em', opacity: 1, paddingTop: '6px' },
    // Open only once the pointer rests on a row, so moving it across the table does not shift the rows.
    [`&:hover .${ROW_ACTION}`]: { transitionDelay: '0.3s' },
    [`&:focus-within .${ROW_ACTION}`]: { transitionDelay: '0s' },
  },
};

/** The state's saved URLs for one column, or the links its latest good run fetched when it has none saved there. */
function StateUrlColumn ({ state, kind }: { state: StateSummary; kind: UrlColumn }) {
  const saved = state.urls.filter((u) => urlColumn(u.urlType) === kind);
  return saved.length > 0 ? <UrlList urls={saved} /> : <SourceLinks sources={state.sources} kind={kind} />;
}

/** One state's row on the Overview page. */
export default function StateRow ({ state: s, onStart }: { state: StateSummary; onStart: () => void }) {
  renderLog('StateRow');
  const stateName = { fontSize: '1.35rem', fontWeight: 500, whiteSpace: 'nowrap' };
  const next = nextCheck(s.nextRun?.after);
  return (
    <TableRow hover sx={rowSx}>
      <TableCell><To to={`/states/${s.code}`} sx={stateName}>{s.name}</To></TableCell>
      <TableCell><StateUrlColumn state={s} kind="overview" /></TableCell>
      <TableCell><StateUrlColumn state={s} kind="roster" /></TableCell>
      <TableCell sx={{ minWidth: 190 }}>
        {s.lastCapture ?
          <StatusText status={s.lastCapture.status}>{ago(s.lastCapture.startedAt)}</StatusText> :
          <Typography color="text.secondary" sx={{ fontSize: '0.8rem' }}>Never retrieved</Typography>}
        <Box className={ROW_ACTION} sx={{ fontSize: '0.8rem', pt: 0.75, lineHeight: 1.7 }}>
          {s.lastCapture && <div><To to={`/retrieves/${s.lastCapture.captureId}`}>View Log</To></div>}
          {next && <Tooltip title={s.nextRun?.reason ?? ''}><div>{next}</div></Tooltip>}
          {/* MUI renders this Link as a <button>, so it is not an anchor used as a button. */}
          {/* eslint-disable-next-line jsx-a11y/anchor-is-valid */}
          <Link component="button" onClick={onStart} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 'inherit' }}>
            <PlayCircleOutline fontSize="small" /> Start Retrieve
          </Link>
        </Box>
      </TableCell>
      <TableCell sx={{ fontSize: '0.8rem' }}>
        {s.elections.map((e) => (
          <Box key={e.runId} sx={{ whiteSpace: 'nowrap', lineHeight: 1.7 }}>
            <To to={`/states/${s.code}/elections/${electionKey(e)}`}>{e.electionDate} {e.electionType}</To>
            <Typography component="span" color="text.secondary" sx={{ fontSize: 'inherit' }}>
              {' '}{numberWithCommas(e.candidateCount)} cand.{e.measureCount > 0 && `, ${numberWithCommas(e.measureCount)} meas.`}{e.isPending && ', pending'}
            </Typography>
          </Box>
        ))}
      </TableCell>
      <TableCell>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Stage
            label="Retrieve"
            status={s.lastCapture?.status ?? null}
            detail={s.lastCapture ? `Retrieve ${s.lastCapture.captureId}, ${s.lastCapture.status} ${ago(s.lastCapture.startedAt)}` : 'Never run'}
          />
          <Stage
            label="Normalize"
            status={s.lastPass?.status ?? null}
            detail={s.lastPass ? `Pass ${s.lastPass.passId} of retrieve ${s.lastPass.captureId}, ${s.lastPass.status} ${ago(s.lastPass.requestedAt)}` : 'Never run'}
          />
        </Box>
        {s.gapCount !== null && s.gapCount > 0 && <Typography color="error" sx={{ fontSize: '0.8rem', fontWeight: 600 }}>{s.gapCount} {s.gapCount === 1 ? 'gap' : 'gaps'}</Typography>}
        <Box className={ROW_ACTION} sx={{ fontSize: '0.8rem', pt: 0.5 }}><To to={`/states/${s.code}`}>Show All Results</To></Box>
      </TableCell>
    </TableRow>
  );
}
