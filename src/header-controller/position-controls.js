import {
	Button,
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';

const units = [ 'px', 'rem', 'em' ];

function positionOptions() {
	return [
		{ value: 'default', label: __( 'Default', 'od-header-controller' ) },
		{ value: 'sticky', label: __( 'Sticky', 'od-header-controller' ) },
		{ value: 'fixed', label: __( 'Fixed', 'od-header-controller' ) },
		{ value: 'absolute', label: __( 'Absolute', 'od-header-controller' ) },
	];
}

function OffsetControls( { offset, onChange } ) {
	const [ , amount = '0', unit = 'px' ] =
		offset.match(
			/^(-?(?:\d{1,6}(?:\.\d{1,4})?|\.\d{1,4}))(px|rem|em)$/
		) ?? [];

	return (
		<>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				type="number"
				step="any"
				min={ -999999 }
				max={ 999999 }
				label={ __( 'Offset', 'od-header-controller' ) }
				value={ amount }
				onChange={ ( value ) => {
					if (
						/^-?(?:\d{1,6}(?:\.\d{1,4})?|\.\d{1,4})$/.test( value )
					) {
						onChange( value + unit );
					} else if ( value === '' ) {
						onChange( '0' + unit );
					}
				} }
			/>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Offset unit', 'od-header-controller' ) }
				value={ unit }
				options={ units.map( ( item ) => ( {
					label: item,
					value: item,
				} ) ) }
				onChange={ ( value ) => onChange( amount + value ) }
			/>
		</>
	);
}

function ResponsiveControls( { responsivePosition, offset, setAttributes } ) {
	const viewports = [
		[ 'tablet', __( 'Tablet (601–782px)', 'od-header-controller' ) ],
		[ 'mobile', __( 'Mobile (up to 600px)', 'od-header-controller' ) ],
	];

	function update( viewport, key, value ) {
		const override = { ...responsivePosition[ viewport ] };
		if ( value === undefined ) {
			delete override[ key ];
		} else {
			override[ key ] = value;
		}
		const next = { ...responsivePosition };
		if ( Object.keys( override ).length ) {
			next[ viewport ] = override;
		} else {
			delete next[ viewport ];
		}
		setAttributes( { responsivePosition: next } );
	}

	return (
		<PanelBody
			title={ __( 'Responsive position', 'od-header-controller' ) }
			initialOpen={ false }
		>
			<div className="od-hc-controls">
				<p>
					{ __(
						'Each width inherits the base settings for fields left unset. Placement, stacking order, and overlay are shared.',
						'od-header-controller'
					) }
				</p>
				{ viewports.map( ( [ viewport, label ] ) => {
					const override = responsivePosition[ viewport ] ?? {};
					return (
						<fieldset key={ viewport } className="od-hc-controls">
							<legend>{ label }</legend>
							<SelectControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __(
									'Position type',
									'od-header-controller'
								) }
								value={ override.position ?? '' }
								options={ [
									{
										value: '',
										label: __(
											'Inherit position',
											'od-header-controller'
										),
									},
									...positionOptions(),
								] }
								onChange={ ( value ) =>
									update(
										viewport,
										'position',
										value || undefined
									)
								}
							/>
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Override offset',
									'od-header-controller'
								) }
								checked={ override.offset !== undefined }
								onChange={ ( value ) =>
									update(
										viewport,
										'offset',
										value ? offset : undefined
									)
								}
							/>
							{ override.offset !== undefined && (
								<OffsetControls
									offset={ override.offset }
									onChange={ ( value ) =>
										update( viewport, 'offset', value )
									}
								/>
							) }
						</fieldset>
					);
				} ) }
			</div>
		</PanelBody>
	);
}

export default function PositionControls( { attributes, setAttributes } ) {
	const {
		positionType,
		placement,
		offset,
		zIndex,
		overlayContent,
		targetOffsetEnabled,
		hideOnScroll,
		responsivePosition,
	} = attributes;
	const positions = [
		positionType,
		responsivePosition.tablet?.position,
		responsivePosition.mobile?.position,
	].filter( Boolean );
	const hasPlacement = positions.some(
		( position ) => position !== 'default'
	);
	const hasOverlay = positions.some(
		( position ) => position === 'fixed' || position === 'absolute'
	);

	return (
		<>
			<PanelBody title={ __( 'Position', 'od-header-controller' ) }>
				<div className="od-hc-controls">
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Position type', 'od-header-controller' ) }
						value={ positionType }
						options={ positionOptions() }
						onChange={ ( value ) =>
							setAttributes( { positionType: value } )
						}
					/>
					{ hasPlacement && (
						<>
							<p>
								{ __(
									'Open the front end to check placement. Ancestor layout and overflow can affect positioning.',
									'od-header-controller'
								) }
							</p>
							<SelectControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __(
									'Placement',
									'od-header-controller'
								) }
								value={ placement }
								options={ [
									{
										value: 'top',
										label: __(
											'Top',
											'od-header-controller'
										),
									},
									{
										value: 'bottom',
										label: __(
											'Bottom',
											'od-header-controller'
										),
									},
								] }
								onChange={ ( value ) =>
									setAttributes( { placement: value } )
								}
							/>
							<OffsetControls
								offset={ offset }
								onChange={ ( value ) =>
									setAttributes( { offset: value } )
								}
							/>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								type="number"
								step="1"
								min={ -2147483648 }
								max={ 2147483647 }
								label={ __(
									'Z-index',
									'od-header-controller'
								) }
								help={ __(
									'Try 100 if the header appears beneath other content.',
									'od-header-controller'
								) }
								value={ zIndex ?? '' }
								onChange={ ( value ) => {
									if ( value === '' ) {
										setAttributes( { zIndex: undefined } );
									} else if (
										/^-?\d+$/.test( value ) &&
										Number( value ) >= -2147483648 &&
										Number( value ) <= 2147483647
									) {
										setAttributes( {
											zIndex: Number( value ),
										} );
									}
								} }
							/>
							<Button
								variant="tertiary"
								disabled={ zIndex === undefined }
								onClick={ () =>
									setAttributes( { zIndex: undefined } )
								}
							>
								{ __(
									'Reset z-index',
									'od-header-controller'
								) }
							</Button>
						</>
					) }
					{ hasOverlay && (
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Overlay Content',
								'od-header-controller'
							) }
							checked={ overlayContent }
							onChange={ ( value ) =>
								setAttributes( { overlayContent: value } )
							}
						/>
					) }
					{ positions.includes( 'fixed' ) && placement === 'top' && (
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Keep anchors and focus visible',
								'od-header-controller'
							) }
							help={ __(
								'Scroll covered anchor links, skip-link destinations, and keyboard focus below this fixed header.',
								'od-header-controller'
							) }
							checked={ targetOffsetEnabled }
							onChange={ ( value ) =>
								setAttributes( { targetOffsetEnabled: value } )
							}
						/>
					) }
					{ ( positions.includes( 'fixed' ) ||
						positions.includes( 'sticky' ) ) && (
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Hide when scrolling down',
								'od-header-controller'
							) }
							help={ __(
								'The header returns when scrolling up or reaching the top. It stays visible while it has keyboard focus or its navigation menu is open.',
								'od-header-controller'
							) }
							checked={ hideOnScroll }
							onChange={ ( value ) =>
								setAttributes( { hideOnScroll: value } )
							}
						/>
					) }
				</div>
			</PanelBody>
			<ResponsiveControls
				responsivePosition={ responsivePosition }
				offset={ offset }
				setAttributes={ setAttributes }
			/>
		</>
	);
}
