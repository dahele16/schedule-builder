import { expect, test } from '@playwright/test';

const schedules = [
  {
    id: 'schedule-1',
    score: 98,
    sections: [
      {
        id: 'cop3530-001',
        courseCode: 'COP3530',
        label: '001',
        meetings: [{ day: 'M', start: '09:00', end: '10:15' }],
      },
      {
        id: 'enc1101-a01',
        courseCode: 'ENC1101',
        label: 'A01',
        meetings: [{ day: 'W', start: '13:00', end: '14:15' }],
      },
      {
        id: 'phy2048-011',
        courseCode: 'PHY2048',
        label: '011',
        meetings: [{ day: 'F', start: '10:00', end: '11:50' }],
      },
    ],
    explanation: [
      { factor: 'No time conflicts', weight: 10, impact: 20 },
      { factor: 'Keeps Friday light', weight: 8, impact: 14 },
    ],
  },
  {
    id: 'schedule-2',
    score: 91,
    sections: [
      {
        id: 'cop3530-002',
        courseCode: 'COP3530',
        label: '002',
        meetings: [{ day: 'T', start: '11:00', end: '12:15' }],
      },
      {
        id: 'enc1101-a01',
        courseCode: 'ENC1101',
        label: 'A01',
        meetings: [{ day: 'S', start: '12:00', end: '13:15' }],
      },
    ],
    explanation: [
      { factor: 'Later start', weight: 6, impact: 8 },
      { factor: 'Weekend class', weight: 3, impact: -5 },
    ],
  },
];

test('renders a weekly calendar for the active option and keeps arrows bounded', async ({ page }) => {
  await bootstrapApp(page, { authStatus: 401 });

  await page.getByRole('button', { name: 'Generate schedules' }).click();

  await expect(page.getByRole('heading', { name: 'Your ranked weekly schedule' })).toBeVisible();
  await expect(page.getByTestId('schedule-calendar')).toBeVisible();
  await expect(page.getByTestId('calendar-event-cop3530-001-0')).toBeVisible();
  await expect(page.getByTestId('calendar-event-enc1101-a01-0')).toBeVisible();

  const mondayColumn = await page.getByTestId('calendar-day-M').boundingBox();
  const mondayEvent = await page.getByTestId('calendar-event-cop3530-001-0').boundingBox();
  const wednesdayEvent = await page.getByTestId('calendar-event-enc1101-a01-0').boundingBox();

  expect(mondayColumn).not.toBeNull();
  expect(mondayEvent).not.toBeNull();
  expect(wednesdayEvent).not.toBeNull();
  expect(mondayEvent.x).toBeGreaterThan(mondayColumn.x);
  expect(mondayEvent.x + mondayEvent.width).toBeLessThan(mondayColumn.x + mondayColumn.width);
  expect(mondayEvent.y).toBeLessThan(wednesdayEvent.y);

  await expect(page.getByRole('button', { name: 'Previous option' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Next option' })).toBeEnabled();
});

test('switches options and disables arrows at the ends', async ({ page }) => {
  await bootstrapApp(page, { authStatus: 401 });

  await page.getByRole('button', { name: 'Generate schedules' }).click();

  await expect(page.getByText('Option 1 of 2')).toBeVisible();
  await expect(page.getByTestId('calendar-event-cop3530-001-0')).toBeVisible();

  await page.getByRole('button', { name: 'Next option' }).click();

  await expect(page.getByText('Option 2 of 2')).toBeVisible();
  await expect(page.getByTestId('calendar-event-cop3530-002-0')).toBeVisible();
  await expect(page.getByText('Sat Saturday')).toBeVisible();
  await expect(page.getByText('Sun Sunday')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next option' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Previous option' })).toBeEnabled();

  await page.getByRole('button', { name: 'Previous option' }).click();
  await expect(page.getByText('Option 1 of 2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Previous option' })).toBeDisabled();
});

test('opens the anonymous save prompt from the active schedule', async ({ page }) => {
  await bootstrapApp(page, { authStatus: 401 });

  await page.getByRole('button', { name: 'Generate schedules' }).click();

  await page.getByRole('button', { name: 'Save this option' }).click();

  await expect(page.getByRole('heading', { name: 'Sign in with Google to save schedules' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not now' })).toBeVisible();
});

test('saves the active option when signed in', async ({ page }) => {
  let savedBody = null;
  await bootstrapApp(page, {
    authStatus: 200,
    onSave: async (route) => {
      savedBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'saved-1', name: savedBody.name }),
      });
    },
  });

  await page.getByRole('button', { name: 'Generate schedules' }).click();

  page.once('dialog', async (dialog) => dialog.accept('My saved schedule'));
  await page.getByRole('button', { name: 'Save this option' }).click();

  await expect(page.getByText('Saved “My saved schedule”.')).toBeVisible();
  expect(savedBody).toMatchObject({
    name: 'My saved schedule',
    schedule: { id: 'schedule-1' },
  });
});

async function bootstrapApp(page, { authStatus, onSave } = {}) {
  await page.route('**/saved-schedules', async (route) => {
    if (route.request().method() === 'GET') {
      if (authStatus === 200) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
        return;
      }

      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Unauthorized' }),
      });
      return;
    }

    if (route.request().method() === 'POST' && onSave) {
      await onSave(route);
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'saved-1', name: 'Saved option' }),
    });
  });

  await page.route('**/schedules/generate', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ schedules }),
    });
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Build a conflict-free semester' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Parse courses' })).toBeVisible();
  await page.getByRole('button', { name: 'Parse courses' }).click();
  await expect(page.getByRole('button', { name: 'Generate schedules' })).toBeEnabled();
}
