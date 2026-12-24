# Fixes for "Contact Form 7 - Phone mask field"

Proposed fixes for the WordPress plugin [Contact Form 7 - Phone mask field](https://wordpress.org/plugins/cf7-phone-mask-field/) by **Ruslan Heorhiiev**.

**This is not the official version.** Ruslan is the original author and owns the plugin on WordPress.org. These changes are offered to the author, who is welcome to use them as they are. The number 1.4.3 is only a suggestion for the next release.

## What is fixed

| Problem in 1.4.2 | Affects |
|---|---|
| Error messages do not appear next to the mask field | Contact Form 7 5.6 and later |
| Phones are not told to show the number keypad | PHP 8 |
| The Placeholder box in the form-tag generator is ignored | Contact Form 7 6.0 and later |
| An underscore typed in the Placeholder box replaces the mask | Contact Form 7 before 6.0 |
| Screen readers get wrong "required" and "invalid" information | All tested versions |
| The form editor shows a JavaScript error and an "outdated format" warning | Contact Form 7 6.0 and later |

Existing `[mask]` and `[mask*]` form-tags keep working and do not need to be changed.

**Before:** the visitor is not told which field is wrong.

![A half-filled phone number with only a general error below the form](screenshots/error-before.png)

**After:** the error is next to the field.

![The same form with "This field has a too short input." under the phone field](screenshots/error-after.png)

## See the changes

The first commit is version 1.4.2, exactly as downloaded from WordPress.org. The second commit adds the fixes, so its diff shows every change. In the plugin folder, these files were changed in December 2026:

- `cf7-phone-mask-field.php`
- `assets/js/jquery.admin.main.js`
- `assets/js/tag-generator.js` (new)
- `readme.txt`

## Try it

1. Download [cf7-phone-mask-field-1.4.3.zip](cf7-phone-mask-field-1.4.3.zip).
2. On a **test site**, open Plugins > Add New > Upload Plugin and choose the zip.
3. If the plugin is already installed, WordPress asks whether to replace it.

## Tested with

All 16 browser checks in `tests/` pass on each of these:

| Contact Form 7 | WordPress | PHP |
|---|---|---|
| 6.2.6 | 7.2 | 8.3 |
| 6.0 | 6.7 | 8.5 |
| 5.9.8 | 6.5 | 7.4 |

Not tested: real phones, browsers other than desktop Chrome, and Contact Form 7 older than 5.9.8.

Unchanged on purpose:

- A half-filled number in an *optional* field is still accepted.
- In a form-tag typed by hand, `_` always stands for a digit, so the placeholder text cannot contain it.

To run the checks you need Node.js and Chrome. They start a temporary WordPress on your computer and do not touch any real site.

```
cd tests
npm install
npm test
```

If Chrome is not in the default Windows location, set `CHROME` to its path. `PHP`, `WP` and `CF7` choose the versions, for example `CF7=5.9.8 PHP=7.4 WP=6.5 npm test`.

## Licence

GPLv2 or later, the same as the original plugin. See [LICENSE](LICENSE). The plugin includes the jQuery Masked Input Plugin by Josh Bush, under the MIT licence.
