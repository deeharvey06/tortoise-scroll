import DailyProcess from '../models/DailyProcess.js';
import JournalEntry from '../models/JournalEntry.js';
import { ownedFilter, ownedPayload } from '../utils/ownership.js';

function journalDate(date) {
  return new Date(`${date}T12:00:00.000Z`);
}

function journalContent(record) {
  const completed = record.completion?.complete ? 'Complete' : 'In progress';
  return [
    `Daily Process — ${record.date} (${completed})`,
    `Premarket: timeframe ${record.premarket?.timeframeReview ? 'reviewed' : 'not reviewed'}; patterns ${record.premarket?.patternsReviewed ? 'reviewed' : 'not reviewed'}; news ${record.premarket?.newsReviewed ? 'reviewed' : 'not reviewed'}.`,
    `Fit to trade: ${record.premarket?.fitToTrade ? 'confirmed' : 'not confirmed'}.${record.premarket?.fitToTradeReason ? ` ${record.premarket.fitToTradeReason}` : ''}`,
    `Rules of engagement: ${record.rulesOfEngagement?.allowedSetups || ''}`,
    `Risk: ${record.riskSnapshot?.settings ? 'configured limits snapshot saved' : 'no risk snapshot saved'}.`,
  ].join('\n\n');
}

export async function syncDailyProcessJournalEntry(req, record) {
  if (!record?.date) return null;
  const existing = await JournalEntry.findOne(
    ownedFilter(req, { sourceType: 'daily-process', sourceId: record._id })
  ).lean();
  if (existing) {
    return JournalEntry.findOneAndUpdate(
      ownedFilter(req, { _id: existing._id }),
      {
        $set: {
          preparation: record,
          accountId: record.accountId || null,
          date: journalDate(record.date),
        },
      },
      { new: true }
    ).lean();
  }
  const payload = ownedPayload(req, {
    sourceType: 'daily-process',
    sourceId: record._id,
    type: 'daily',
    date: journalDate(record.date),
    title: `Daily Process — ${record.date}`,
    content: journalContent(record),
    preparation: record,
    accountId: record.accountId || null,
  });
  return JournalEntry.findOneAndUpdate(
    ownedFilter(req, { sourceType: 'daily-process', sourceId: record._id }),
    payload,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();
}

export async function syncAllDailyProcessJournalEntries(req) {
  const records = await DailyProcess.find(ownedFilter(req)).lean();
  await Promise.all(
    records.map((record) => syncDailyProcessJournalEntry(req, record))
  );
}
