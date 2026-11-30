import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import JournalPage from '@/pages/Journal/JournalPage';
import * as journalApi from '@/services/journalService';

vi.mock('@/services/journalService', () => ({
  fetchEntries: vi.fn(),
  fetchEntry: vi.fn(),
  createEntry: vi.fn(),
  updateEntry: vi.fn(),
  deleteEntry: vi.fn(),
  uploadScreenshot: vi.fn(),
  updateScreenshotCaption: vi.fn(),
  deleteScreenshot: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useSearchParams: () => [new URLSearchParams()],
}));

describe('JournalPage chart reviews', () => {
  beforeEach(() => {
    journalApi.fetchEntries.mockResolvedValue([]);
    journalApi.createEntry.mockResolvedValue({
      _id: 'entry-1',
      type: 'chart-review',
      screenshots: [],
    });
    journalApi.uploadScreenshot.mockImplementation(
      async (entryId, file, caption) => ({
        _id: entryId,
        type: 'chart-review',
        screenshots: [
          { _id: 'image-1', url: '/uploads/media/chart.png', caption },
        ],
        uploadedFile: file,
      })
    );
  });

  it('creates a structured end-of-day review and uploads its chart screenshots with captions', async () => {
    render(<JournalPage />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'End-of-day chart review' })
    );
    fireEvent.change(screen.getByLabelText('What went well?'), {
      target: { value: 'Waited for confirmation.' },
    });
    const file = new File(['chart image'], 'chart.png', { type: 'image/png' });
    fireEvent.change(document.querySelector('input[type="file"]'), {
      target: { files: [file] },
    });
    fireEvent.change(screen.getByLabelText('Chart caption'), {
      target: { value: 'ES 5-minute close' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Create entry' }));

    await waitFor(() =>
      expect(journalApi.uploadScreenshot).toHaveBeenCalledWith(
        'entry-1',
        file,
        'ES 5-minute close'
      )
    );
    expect(journalApi.createEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'chart-review',
        chartReview: expect.objectContaining({
          wentWell: 'Waited for confirmation.',
        }),
      })
    );
    expect(await screen.findByText('Entry created')).toBeInTheDocument();
  });
});
