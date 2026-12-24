/**
 * Runs the plugin on a temporary WordPress and drives it with Chrome.
 *
 * Optional environment variables:
 *   PLUGIN_DIR  plugin folder to test (default: ../cf7-phone-mask-field)
 *   PHP, WP     versions (default: 8.3, latest)
 *   CF7         Contact Form 7 version (default: 6.2.6)
 *   CHROME      path to Chrome or Edge
 *   PORT        port for the temporary site (default: picked per run)
 *   SITE, LOG   address and debug log of a site that is already running, to skip starting one
 */
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

const PLUGIN_DIR = path.resolve(process.env.PLUGIN_DIR || path.join(__dirname, '..', 'cf7-phone-mask-field'));
const PHP = process.env.PHP || '8.3';
const WP = process.env.WP || 'latest';
const CF7 = process.env.CF7 || '6.2.6';
const PORT = process.env.PORT || String(9400 + (process.pid % 500));
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SITE = process.env.SITE || `http://127.0.0.1:${PORT}`;
const CF7_MAJOR = parseInt(CF7, 10);

let server, browser;
let logFile = process.env.LOG;

async function bootSite() {
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cf7mask-'));
	const logs = path.join(tmp, 'logs');
	fs.mkdirSync(logs);
	logFile = path.join(logs, 'debug.log');
	const blueprint = path.join(tmp, 'blueprint.json');
	fs.writeFileSync(blueprint, fs.readFileSync(path.join(__dirname, 'blueprint.json'), 'utf8').replace('CF7_VERSION', CF7));

	const cli = path.join(path.dirname(require.resolve('@wp-playground/cli')), 'wp-playground.js');
	server = spawn(process.execPath, [
		cli, 'server', `--port=${PORT}`, `--php=${PHP}`, `--wp=${WP}`, `--blueprint=${blueprint}`,
		'--mount-dir', PLUGIN_DIR, '/wordpress/wp-content/plugins/cf7-phone-mask-field',
		'--mount-dir', logs, '/wordpress/wp-content/test-logs',
	]);
	let out = '';
	await new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error('WordPress did not start:\n' + out)), 150000);
		const read = (d) => {
			out += d;
			if (/Ready!|WordPress is running|is running on/i.test(out)) { clearTimeout(timer); resolve(); }
		};
		server.stdout.on('data', read);
		server.stderr.on('data', read);
		server.on('exit', (code) => { clearTimeout(timer); reject(new Error(`Server exited (${code}):\n${out}`)); });
	});
}

function startWordPress() {
	before(async () => {
		if (!process.env.SITE) await bootSite();
		browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
	}, { timeout: 170000 });

	after(async () => {
		if (browser) await browser.close();
		if (server) { server.removeAllListeners('exit'); server.kill(); }
	});
}

async function open(url, { js = true } = {}) {
	const page = await browser.newPage();
	page.errors = [];
	page.on('pageerror', (e) => page.errors.push(e.message));
	await page.setJavaScriptEnabled(js);
	await page.goto(SITE + url, { waitUntil: 'load', timeout: 60000 });
	return page;
}

/** Call last in a test file: by then the tests above have used the plugin. */
function checkLog() {
	test('PHP logs no warnings or deprecations about this plugin', () => {
		const log = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : '';
		const lines = log.split('\n').filter((l) => /cf7-phone-mask-field|mask field|wpcf7mf/i.test(l));
		assert.deepEqual([...new Set(lines.map((l) => l.replace(/^\[[^\]]*\]\s*/, '')))], []);
	});
}

module.exports = { startWordPress, checkLog, open, CF7_MAJOR };
