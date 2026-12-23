import { open } from '@revyl/verify';

// Golden path: landing -> sample report -> 7 violations / $5,415 -> demand letter.
const session = await open('web');
try {
  await session.validation(
    'The RentCourt landing page is loaded: pixel logo, headline "Know what you are signing", and a "See a sample report" button',
  );
  await session.tap({ target: '"See a sample report" button' });
  await session.instruction('Wait for the lease analysis to finish; the report page opens on its own');
  await session.validation(
    'The report shows $5,415 recoverable and several violation cards (security deposit, late fee, deposit return)',
  );
  await session.instruction('Scroll to the demand letter section');
  await session.validation('The page shows a "Letter to your landlord" section with a demand letter listing the clauses');
  await session.screenshot({ path: '.verify/report.png' });
} finally {
  await session.close();
}
