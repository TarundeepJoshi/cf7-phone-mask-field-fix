/** What the site owner sees when adding the field to a form. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { startWordPress, checkLog, open, CF7_MAJOR } = require('./wordpress');

startWordPress();

async function openGenerator() {
	const page = await open('/wp-admin/admin.php?page=wpcf7-new');
	await page.waitForSelector('#tag-generator-list');
	const panel = CF7_MAJOR >= 6 ? 'form.tag-generator-panel[data-id="mask"]' : '.tag-generator-panel[data-id="mask"]';
	await page.evaluate(() => [...document.querySelectorAll('#tag-generator-list a, #tag-generator-list button')]
		.find((b) => b.textContent.trim() === 'mask field').click());
	await page.waitForFunction((s) => document.querySelector(s)?.offsetParent !== null, { timeout: 15000 }, panel);
	return { page, panel };
}

async function setBox(page, panel, label, value) {
	const id = await page.evaluate((s, text) => {
		const root = document.querySelector(s);
		const l = [...root.querySelectorAll('legend, label')].find((e) => e.textContent.trim().toLowerCase() === text.toLowerCase());
		if (!l) return null;
		const input = l.htmlFor ? document.getElementById(l.htmlFor) : root.querySelector(`[aria-labelledby="${l.id}"]`);
		input.id ||= 'test-' + Math.random().toString(36).slice(2);
		return input.id;
	}, panel, label);
	assert.ok(id, `the "${label}" box exists`);
	await page.$eval('#' + id, (i) => { i.focus(); i.select(); });
	await page.keyboard.type(value);
	await page.keyboard.press('Tab');
}

const NAME = CF7_MAJOR >= 6 ? ['Field name', 'Name'] : ['Name'];
async function setName(page, panel, value) {
	const found = await page.evaluate((s, names) => names.find((n) => [...document.querySelector(s).querySelectorAll('legend, label')]
		.some((e) => e.textContent.trim() === n)), panel, NAME);
	await setBox(page, panel, found, value);
}

const tagOf = (page, panel) => page.$eval(panel, (p) => p.querySelector('[data-tag-part="tag"], input.tag').value);

test('the form builder makes a tag with the mask and the placeholder', async () => {
	const { page, panel } = await openGenerator();
	await setName(page, panel, 'your-tel');
	await setBox(page, panel, 'Mask', '+_ (___) ___-__-__');
	await setBox(page, panel, 'Placeholder', 'Your phone');
	assert.equal(await tagOf(page, panel), '[mask your-tel "+_ (___) ___-__-__" "Your phone"]');
	assert.deepEqual(page.errors, []);
	await page.close();
});

test('underscores in the placeholder cannot replace the mask', async () => {
	const { page, panel } = await openGenerator();
	await setName(page, panel, 'your-tel');
	await setBox(page, panel, 'Mask', '___-___');
	await setBox(page, panel, 'Placeholder', 'my_phone');
	assert.equal(await tagOf(page, panel), '[mask your-tel "___-___" "myphone"]');
	await page.close();
});

test('the form builder can make a required field with an id and a class', async () => {
	const { page, panel } = await openGenerator();
	await page.$eval(panel, (p) => p.querySelector('input[type="checkbox"]').click());
	await setName(page, panel, 'your-tel');
	await setBox(page, panel, 'Mask', '___-___');
	await setBox(page, panel, CF7_MAJOR >= 6 && await page.$eval(panel, (p) => p.dataset.version === '2') ? 'ID attribute' : 'Id attribute', 'phone');
	await setBox(page, panel, 'Class attribute', 'wide');
	assert.equal(await tagOf(page, panel), '[mask* your-tel id:phone class:wide "___-___"]');
	await page.close();
});

test('Insert Tag puts the tag into the form', async () => {
	const { page, panel } = await openGenerator();
	await setName(page, panel, 'your-tel');
	await setBox(page, panel, 'Mask', '___-___');
	await page.$eval(panel, (p) => p.querySelector('[data-taggen="insert-tag"], .insert-tag').click());
	await page.waitForFunction(() => document.querySelector('#wpcf7-form').value.includes('[mask your-tel "___-___"]'), { timeout: 10000 });
	await page.close();
});

checkLog();
