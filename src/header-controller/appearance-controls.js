import { useSettings } from '@wordpress/block-editor';
import {
	Button,
	ColorPalette,
	PanelBody,
	RangeControl,
	SelectControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { colorValue, shadowValue } from './settings';

function AppearanceColor( { isBackground, label, value, onChange, settings } ) {
	const [ custom, theme, defaults, disableCustom ] = settings;
	const palettes = [
		{
			name: __( 'Custom palette', 'od-header-controller' ),
			colors: custom,
		},
		{ name: __( 'Theme palette', 'od-header-controller' ), colors: theme },
		{
			name: __( 'Default palette', 'od-header-controller' ),
			colors: defaults,
		},
	].filter( ( palette ) => palette.colors?.length );

	return (
		<div role="group" aria-label={ label }>
			<p>{ label }</p>
			<ColorPalette
				aria-label={ label }
				colors={ palettes }
				disableCustomColors={ disableCustom === false }
				clearable={ false }
				value={ colorValue( value ) }
				selectedSlug={
					value?.type === 'preset' ? value.value : undefined
				}
				onChange={ ( color, index, slug ) => {
					if ( ! color ) {
						onChange( undefined );
						return;
					}

					const selected = slug
						? { type: 'preset', value: slug }
						: { type: 'custom', value: color };
					if ( colorValue( selected ) ) {
						onChange( selected );
					}
				} }
			/>
			{ isBackground && (
				<Button
					variant="secondary"
					aria-pressed={ value?.type === 'transparent' }
					onClick={ () => onChange( { type: 'transparent' } ) }
				>
					{ __( 'Transparent', 'od-header-controller' ) }
				</Button>
			) }
			<Button
				variant="tertiary"
				disabled={ value === undefined }
				onClick={ () => onChange( undefined ) }
			>
				{ __( 'Reset color', 'od-header-controller' ) }
			</Button>
		</div>
	);
}

function AppearanceRange( { label, value, onChange, max, help } ) {
	return (
		<div role="group" aria-label={ label }>
			<RangeControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ label }
				help={ help }
				value={ value }
				min={ 0 }
				max={ max }
				onChange={ onChange }
			/>
			<Button
				variant="tertiary"
				disabled={ value === undefined }
				onClick={ () => onChange( undefined ) }
			>
				{ __( 'Reset value', 'od-header-controller' ) }
			</Button>
		</div>
	);
}

function AppearanceShadow( { value, onChange } ) {
	const [ custom, theme, defaults, useDefaults ] = useSettings(
		'shadow.presets.custom',
		'shadow.presets.theme',
		'shadow.presets.default',
		'shadow.defaultPresets'
	);
	const options = new Map( [
		[ '', __( 'Reset shadow', 'od-header-controller' ) ],
		[ 'none', __( 'No shadow', 'od-header-controller' ) ],
	] );

	for ( const preset of [
		...( custom ?? [] ),
		...( theme ?? [] ),
		...( useDefaults !== false ? ( defaults ?? [] ) : [] ),
	] ) {
		const key = `preset:${ preset.slug }`;
		if ( shadowValue( key ) && ! options.has( key ) ) {
			options.set( key, preset.name );
		}
	}
	if ( shadowValue( value ) && ! options.has( value ) ) {
		options.set( value, value.slice( 'preset:'.length ) );
	}

	return (
		<SelectControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ __( 'Shadow', 'od-header-controller' ) }
			value={ shadowValue( value ) ? value : '' }
			options={ Array.from( options, ( [ key, label ] ) => ( {
				value: key,
				label,
			} ) ) }
			onChange={ ( key ) => onChange( key || undefined ) }
		/>
	);
}

export default function AppearanceControls( { title, value, onChange } ) {
	const settings = useSettings(
		'color.palette.custom',
		'color.palette.theme',
		'color.palette.default',
		'color.custom'
	);

	function update( key, nextValue ) {
		const next = { ...value };
		if ( nextValue === undefined ) {
			delete next[ key ];
		} else {
			next[ key ] = nextValue;
		}
		onChange( next );
	}

	return (
		<PanelBody title={ title } initialOpen={ false }>
			<div className="od-hc-controls">
				<p>
					{ __(
						'A background set on an inner block can cover this background. Inner text and link colors take precedence.',
						'od-header-controller'
					) }
				</p>
				<AppearanceColor
					isBackground
					label={ __( 'Background color', 'od-header-controller' ) }
					value={ value.backgroundColor }
					onChange={ ( color ) => update( 'backgroundColor', color ) }
					settings={ settings }
				/>
				<AppearanceRange
					label={ __(
						'Background opacity (%)',
						'od-header-controller'
					) }
					value={ value.backgroundOpacity }
					onChange={ ( opacity ) =>
						update( 'backgroundOpacity', opacity )
					}
					max={ 100 }
				/>
				<AppearanceColor
					label={ __( 'Text color', 'od-header-controller' ) }
					value={ value.textColor }
					onChange={ ( color ) => update( 'textColor', color ) }
					settings={ settings }
				/>
				<AppearanceRange
					label={ __( 'Backdrop blur (px)', 'od-header-controller' ) }
					value={ value.backdropBlur }
					onChange={ ( blur ) => update( 'backdropBlur', blur ) }
					max={ 40 }
					help={ __(
						'Backdrop blur is visible through a transparent or partly transparent background.',
						'od-header-controller'
					) }
				/>
				<AppearanceRange
					label={ __( 'Top padding (px)', 'od-header-controller' ) }
					value={ value.paddingTop }
					onChange={ ( padding ) => update( 'paddingTop', padding ) }
					max={ 100 }
				/>
				<AppearanceRange
					label={ __(
						'Bottom padding (px)',
						'od-header-controller'
					) }
					value={ value.paddingBottom }
					onChange={ ( padding ) =>
						update( 'paddingBottom', padding )
					}
					max={ 100 }
				/>
				<AppearanceShadow
					value={ value.shadow }
					onChange={ ( shadow ) => update( 'shadow', shadow ) }
				/>
			</div>
		</PanelBody>
	);
}
