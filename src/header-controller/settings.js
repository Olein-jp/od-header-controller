export function colorValue( color ) {
	if ( color?.type === 'transparent' ) {
		return 'transparent';
	}

	if ( typeof color?.value !== 'string' ) {
		return undefined;
	}

	if ( color.type === 'preset' && /^[a-z0-9_-]+$/.test( color.value ) ) {
		return `var(--wp--preset--color--${ color.value })`;
	}

	if (
		color.type === 'custom' &&
		/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test( color.value )
	) {
		return color.value;
	}
}

export function boundedNumber( value, max ) {
	return Number.isInteger( value ) && value >= 0 && value <= max
		? value
		: undefined;
}

export function previewAppearance( initial, scrolled = {} ) {
	const background =
		colorValue( scrolled.backgroundColor ) ??
		colorValue( initial.backgroundColor );
	const color =
		colorValue( scrolled.textColor ) ?? colorValue( initial.textColor );
	const opacity =
		boundedNumber( scrolled.backgroundOpacity, 100 ) ??
		boundedNumber( initial.backgroundOpacity, 100 );
	const blur =
		boundedNumber( scrolled.backdropBlur, 40 ) ??
		boundedNumber( initial.backdropBlur, 40 );

	return {
		'--od-hc-background': background,
		'--od-hc-color': color,
		'--od-hc-opacity': opacity === undefined ? undefined : `${ opacity }%`,
		'--od-hc-blur': blur === undefined ? undefined : `${ blur }px`,
	};
}
