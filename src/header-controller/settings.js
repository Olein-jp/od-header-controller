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

export function shadowValue( shadow ) {
	if ( shadow === 'none' ) {
		return 'none';
	}
	const preset =
		typeof shadow === 'string' && shadow.match( /^preset:([a-z0-9_-]+)$/ );
	if ( preset ) {
		return `var(--wp--preset--shadow--${ preset[ 1 ] })`;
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

	const paddingTop =
		boundedNumber( scrolled.paddingTop, 100 ) ??
		boundedNumber( initial.paddingTop, 100 );
	const paddingBottom =
		boundedNumber( scrolled.paddingBottom, 100 ) ??
		boundedNumber( initial.paddingBottom, 100 );

	return {
		'--od-hc-background': background,
		'--od-hc-box-shadow':
			shadowValue( scrolled.shadow ) ?? shadowValue( initial.shadow ),
		'--od-hc-color': color,
		'--od-hc-opacity': opacity === undefined ? undefined : `${ opacity }%`,
		'--od-hc-blur': blur === undefined ? undefined : `${ blur }px`,
		'--od-hc-padding-top':
			paddingTop === undefined ? undefined : `${ paddingTop }px`,
		'--od-hc-padding-bottom':
			paddingBottom === undefined ? undefined : `${ paddingBottom }px`,
	};
}
