import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';

export const EXECUTION_CHECKLIST_ITEMS = [
  ['contextIdentified', 'Identify', 'Context identified'],
  ['scenarioPredicted', 'Predict', 'Scenario and likely path predicted'],
  ['riskDefined', 'Decide', 'Risk and invalidation defined'],
  ['entryTriggerConfirmed', 'Execute', 'Entry trigger confirmed'],
  ['managementPlanned', 'Execute', 'Management plan defined'],
];

export default function ExecutionChecklist({ value, onChange }) {
  const completed = EXECUTION_CHECKLIST_ITEMS.filter(
    ([key]) => value[key]
  ).length;

  return (
    <Box>
      <Typography variant='subtitle2'>
        IPDE execution checklist ({completed}/{EXECUTION_CHECKLIST_ITEMS.length}
        )
      </Typography>
      <Typography
        variant='body2'
        color='text.secondary'
        sx={{ mt: 0.5, mb: 1 }}
      >
        Identify context, predict the scenario, decide risk, and execute the
        planned trade.
      </Typography>
      <Box sx={{ display: 'grid' }}>
        {EXECUTION_CHECKLIST_ITEMS.map(([key, phase, label]) => (
          <FormControlLabel
            key={key}
            control={
              <Checkbox
                checked={!!value[key]}
                onChange={(event) =>
                  onChange({ ...value, [key]: event.target.checked })
                }
              />
            }
            label={
              <>
                <Typography
                  component='span'
                  variant='caption'
                  color='primary.main'
                  sx={{ mr: 1 }}
                >
                  {phase}
                </Typography>
                {label}
              </>
            }
          />
        ))}
      </Box>
    </Box>
  );
}
