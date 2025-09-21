import { test, expect } from '@playwright/test';

test('Hotel booking flow', async ({ page }) => {
  // 1. Open site
  await page.goto('https://automationintesting.online/');

  // 2. Click on "Book Now" button placed on a hero
  const heroBookNow = page.locator('text=Book Now').first();
  await expect(heroBookNow).toBeVisible();
  await heroBookNow.click();

  // 3. Choose a room type and click on "Book Now" button
  const roomCard = page.locator('.room-card').first();
  const roomName = await roomCard.locator('.card-title').textContent();
  const roomPriceText = await roomCard.locator('.fw-bold.fs-5').textContent();
  if (!roomPriceText) throw new Error('Room price not found');
  const pricePerNight = parseInt(roomPriceText.replace(/[^0-9]/g, ''), 10);

  const roomBookNow = roomCard.locator('text=Book Now');
  await expect(roomBookNow).toBeVisible();
  await roomBookNow.click();

  // 4. Reservation page checks
  await expect(page).toHaveURL(/\/reservation/); //page URL contains `/reservation`
  const header = page.locator('h1'); 
  await expect(header).toHaveText(new RegExp(`${roomName?.trim()}`, 'i')); //page displays correct header (regarding which room option you have chosen)
  const calendar = page.locator('.rbc-calendar'); 
  await expect(calendar).toBeVisible(); //calendar has been successfully displayed

  // 5. Select specific amount of days on calendar
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate());

  const startDay = today.getDate().toString();
  const endDay = tomorrow.getDate().toString();

  const startCell = calendar.locator('.rbc-date-cell', { hasText: startDay }).first();
  const endCell = calendar.locator('.rbc-date-cell', { hasText: endDay }).first();
  
  // Get bounding boxes
  const startBox = await startCell.boundingBox();
  const endBox = await endCell.boundingBox();
  if (!startBox || !endBox) throw new Error('Calendar cells not found');

  // Perform mouse drag
  await page.mouse.move(startBox.x + startBox.width / 2, startBox.y + startBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(endBox.x + endBox.width / 2, endBox.y + endBox.height / 2);
  await page.mouse.up();

  // Wait for selection to appear
  const selectedEvents = calendar.locator('.rbc-event-content[title="Selected"]');
  await expect(selectedEvents.first()).toBeVisible({ timeout: 5000 });

  const startNum = parseInt(startDay, 10);
  const endNum = parseInt(endDay, 10);
  const numberOfDays1 = endNum - startNum + 1;
  //console.log(`Number of days selected: ${numberOfDays1}`);

  const priceSummary = page.locator('.d-flex.justify-content-between.mb-2', {hasText: 'nights',});
  const expectedTotal = numberOfDays1 * pricePerNight;
  await expect(priceSummary).toContainText(expectedTotal.toString()); //amount displayed in `Price Summary` section is correct ( should be equal number of selected days \* price per night)

  // 6. Click "Reserve Now" button
  const reserveNowBtn = page.locator('text=Reserve Now').first();
  await expect(reserveNowBtn).toBeVisible();
  await reserveNowBtn.click();

  // 7. Fill `Book This Room` form and clicks on "Reserve Now" button
  await page.fill('.form-control.room-firstname', 'John');
  await page.fill('.form-control.room-lastname', 'Doe');
  await page.fill('.form-control.room-email', 'john.doe@example.com');
  await page.fill('.form-control.room-phone', '01234567890');
  await page.getByRole('button', { name: 'Reserve' }).click();

  // 8. Check Booking Confirmed section
  await page.waitForTimeout(5000);
  await expect(page.getByRole('heading', { name: 'Booking Confirmed' })).toBeVisible(); //Failed because getting Application error

  // 9. Verify displayed dates match chosen dates
  const confirmedDates = await page.locator('.text-center.pt-2').innerText();
  //const startDateText = await startDay.innerText();
  //const endDateText = await endDay.innerText();

  expect(confirmedDates).toContain(startDay);
  expect(confirmedDates).toContain(endDay);
});
