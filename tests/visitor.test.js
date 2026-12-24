/** What people filling in the form see. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { startWordPress, checkLog, open } = require('./wordpress');

startWordPress();

async function submit(page) {
	await page.click('.wpcf7-submit');
	await page.waitForFunction(
		() => !['init', 'submitting', 'resetting', 'validating'].includes(document.querySelector('.wpcf7-form').dataset.status),
		{ timeout: 30000 }
	);
	return page.$eval('.wpcf7-form', (f) => f.dataset.status);
}

const tip = (page) => page.$eval('.wpcf7-form-control-wrap', (w) => w.querySelector('.wpcf7-not-valid-tip')?.textContent ?? null);

// The mask script places the cursor 10 ms after focus, so type like a person: click, pause, type.
async function typeInto(page, name, text) {
	await page.click(`[name="${name}"]`);
	await new Promise((r) => setTimeout(r, 150));
	await page.keyboard.type(text, { delay: 30 });
}

test('typing digits fills in the mask and the form sends', async () => {
	const page = await open('/mask-required/');
	await typeInto(page, 'your-tel', '12345678901');
	assert.equal(await page.$eval('[name="your-tel"]', (i) => i.value), '+1 (234) 567-89-01');
	assert.equal(await submit(page), 'sent');
	assert.deepEqual(page.errors, []);
	await page.close();
});

test('an empty required field shows its error next to the field', async () => {
	const page = await open('/mask-required/');
	assert.equal(await submit(page), 'invalid');
	assert.equal(await tip(page), 'Please fill out this field.');
	await page.close();
});

test('an incomplete number shows its error next to the field', async () => {
	const page = await open('/mask-required/');
	await typeInto(page, 'your-tel', '1234');
	assert.equal(await submit(page), 'invalid');
	assert.equal(await tip(page), 'This field has a too short input.');
	await page.close();
});

test('screen readers are told when the field becomes invalid', async () => {
	const page = await open('/mask-required/');
	const aria = () => page.$eval('[name="your-tel"]', (i) => [i.getAttribute('aria-required'), i.getAttribute('aria-invalid')]);
	assert.deepEqual(await aria(), ['true', 'false']);
	await submit(page);
	assert.deepEqual(await aria(), ['true', 'true']);
	await page.close();
});

test('an optional field is not announced as required', async () => {
	const page = await open('/mask-optional/');
	assert.equal(await page.$eval('[name="opt-tel"]', (i) => i.getAttribute('aria-required')), null);
	await page.close();
});

test('without JavaScript, the error is shown and linked to the field', async () => {
	const page = await open('/mask-required/', { js: false });
	await Promise.all([page.waitForNavigation({ timeout: 60000 }), page.click('.wpcf7-submit')]);
	assert.equal(await tip(page), 'Please fill out this field.');
	assert.equal(await page.$eval('[name="your-tel"]', (i) => i.getAttribute('aria-invalid')), 'true');
	const ref = await page.$eval('[name="your-tel"]', (i) => i.getAttribute('aria-describedby'));
	assert.ok(ref && await page.$('#' + ref), 'aria-describedby points at an element on the page');
	await page.close();
});

test('phones get the number keypad for a numeric mask', async () => {
	const page = await open('/mask-required/');
	assert.equal(await page.$eval('[name="your-tel"]', (i) => i.type), 'tel');
	await page.close();
});

test('a type set by the site owner is kept', async () => {
	const page = await open('/mask-typed-text/');
	assert.equal(await page.$eval('[name="code"]', (i) => i.type), 'text');
	await page.close();
});

test('an empty optional field can be sent', async () => {
	const page = await open('/mask-optional/');
	assert.equal(await submit(page), 'sent');
	await page.close();
});

test('autoclear empties an incomplete number, and only when it is on', async () => {
	for (const [url, name, expected] of [['/mask-autoclear/', 'auto-tel', ''], ['/mask-optional/', 'opt-tel', '12_-___']]) {
		const page = await open(url);
		await typeInto(page, name, '12');
		await page.$eval(`[name="${name}"]`, (i) => i.blur());
		assert.equal(await page.$eval(`[name="${name}"]`, (i) => i.value), expected, url);
		await page.close();
	}
});

checkLog();
