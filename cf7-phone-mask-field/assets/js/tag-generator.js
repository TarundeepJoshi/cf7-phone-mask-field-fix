/**
 * Tag generator panel for Contact Form 7 6.0 and later.
 *
 * Contact Form 7 builds the form-tag from a single element holding one value
 * per line, so the "Mask" and "Placeholder" boxes are joined into it.
 */
( function () {
	'use strict';

	function update( event ) {
		var part = event.target.getAttribute && event.target.getAttribute( 'data-wpcf7mf' );

		if ( ! part ) {
			return;
		}

		var panel = event.target.closest( '.control-box' ),
			mask = panel.querySelector( '[data-wpcf7mf="mask"]' ),
			placeholder = panel.querySelector( '[data-wpcf7mf="placeholder"]' ),
			// "_" stands for a digit, so a placeholder containing it would be taken for the mask.
			text = placeholder.value.replace( /_/g, '' );

		if ( 'change' === event.type ) {
			placeholder.value = text;
		}

		panel.querySelector( '[data-tag-part="value"]' ).value = mask.value + '\n' + text;
	}

	// Capturing, so that this runs before Contact Form 7 rebuilds the form-tag.
	document.addEventListener( 'keyup', update, true );
	document.addEventListener( 'change', update, true );
} )();
