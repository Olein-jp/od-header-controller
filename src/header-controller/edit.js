import {
	BlockControls,
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { getBlockTypes } from '@wordpress/blocks';
import {
	Button,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
	ToolbarDropdownMenu,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import AppearanceControls from './appearance-controls';
import metadata from './block.json';
import { previewAppearance } from './settings';

const units = [ 'px', 'rem', 'em' ];

function PositionControls( { attributes, setAttributes } ) {
	const {
		positionType,
		placement,
		offset,
		zIndex,
		overlayContent,
		targetOffsetEnabled,
	} = attributes;
	const [ , amount = '0', unit = 'px' ] =
		offset.match(
			/^(-?(?:\d{1,6}(?:\.\d{1,4})?|\.\d{1,4}))(px|rem|em)$/
		) ?? [];

	return (
		<PanelBody title={ __( 'Position', 'od-header-controller' ) }>
			<div className="od-hc-controls">
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Position type', 'od-header-controller' ) }
					value={ positionType }
					options={ [
						{
							value: 'default',
							label: __( 'Default', 'od-header-controller' ),
						},
						{
							value: 'sticky',
							label: __( 'Sticky', 'od-header-controller' ),
						},
						{
							value: 'fixed',
							label: __( 'Fixed', 'od-header-controller' ),
						},
						{
							value: 'absolute',
							label: __( 'Absolute', 'od-header-controller' ),
						},
					] }
					onChange={ ( value ) =>
						setAttributes( { positionType: value } )
					}
				/>
				{ positionType !== 'default' && (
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
							label={ __( 'Placement', 'od-header-controller' ) }
							value={ placement }
							options={ [
								{
									value: 'top',
									label: __( 'Top', 'od-header-controller' ),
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
									/^-?(?:\d{1,6}(?:\.\d{1,4})?|\.\d{1,4})$/.test(
										value
									)
								) {
									setAttributes( { offset: value + unit } );
								} else if ( value === '' ) {
									setAttributes( { offset: '0' + unit } );
								}
							} }
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'Offset unit',
								'od-header-controller'
							) }
							value={ unit }
							options={ units.map( ( item ) => ( {
								label: item,
								value: item,
							} ) ) }
							onChange={ ( value ) =>
								setAttributes( { offset: amount + value } )
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							step="1"
							min={ -2147483648 }
							max={ 2147483647 }
							label={ __( 'Z-index', 'od-header-controller' ) }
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
							{ __( 'Reset z-index', 'od-header-controller' ) }
						</Button>
					</>
				) }
				{ [ 'fixed', 'absolute' ].includes( positionType ) && (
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
				{ positionType === 'fixed' && placement === 'top' && (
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
			</div>
		</PanelBody>
	);
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		scrollStateEnabled,
		scrollThreshold,
		initialAppearance,
		scrolledAppearance,
		transitionEnabled,
		transitionDuration,
	} = attributes;
	const [ preview, setPreview ] = useState( 'initial' );
	const showScrolled = scrollStateEnabled && preview === 'scrolled';
	const style = previewAppearance(
		initialAppearance,
		showScrolled ? scrolledAppearance : undefined
	);
	const appearance = [
		style[ '--od-hc-background' ] && 'background',
		style[ '--od-hc-color' ] && 'text',
		parseInt( style[ '--od-hc-blur' ], 10 ) > 0 && 'blur',
	].filter( Boolean );
	const blockProps = useBlockProps( {
		className: appearance.length ? 'od-hc-appearance' : undefined,
		'data-od-hc-preview': appearance.join( ' ' ) || undefined,
		style,
	} );

	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: getBlockTypes()
			.map( ( block ) => block.name )
			.filter( ( name ) => name !== metadata.name ),
	} );

	return (
		<>
			{ scrollStateEnabled && (
				<BlockControls group="block">
					<ToolbarDropdownMenu
						icon="visibility"
						label={ __( 'Preview State', 'od-header-controller' ) }
						controls={ [
							{
								title: __( 'Initial', 'od-header-controller' ),
								isActive: ! showScrolled,
								onClick: () => setPreview( 'initial' ),
							},
							{
								title: __( 'Scrolled', 'od-header-controller' ),
								isActive: showScrolled,
								onClick: () => setPreview( 'scrolled' ),
							},
						] }
					/>
				</BlockControls>
			) }
			<InspectorControls>
				<PositionControls
					attributes={ attributes }
					setAttributes={ setAttributes }
				/>
				<PanelBody
					title={ __( 'Scroll State', 'od-header-controller' ) }
				>
					<div className="od-hc-controls">
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Enable Scroll State',
								'od-header-controller'
							) }
							checked={ scrollStateEnabled }
							onChange={ ( value ) => {
								setAttributes( { scrollStateEnabled: value } );
								setPreview( 'initial' );
							} }
						/>
						{ scrollStateEnabled && (
							<RangeControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __(
									'Scroll threshold (px)',
									'od-header-controller'
								) }
								value={ scrollThreshold }
								min={ 0 }
								max={ 1000 }
								onChange={ ( value ) =>
									setAttributes( { scrollThreshold: value } )
								}
							/>
						) }
					</div>
				</PanelBody>
			</InspectorControls>
			<InspectorControls group="styles">
				<AppearanceControls
					title={ __( 'Initial Appearance', 'od-header-controller' ) }
					value={ initialAppearance }
					onChange={ ( value ) =>
						setAttributes( { initialAppearance: value } )
					}
				/>
				{ scrollStateEnabled && (
					<>
						<AppearanceControls
							title={ __(
								'Scrolled Appearance',
								'od-header-controller'
							) }
							value={ scrolledAppearance }
							onChange={ ( value ) =>
								setAttributes( { scrolledAppearance: value } )
							}
						/>
						<PanelBody
							title={ __( 'Transition', 'od-header-controller' ) }
							initialOpen={ false }
						>
							<div className="od-hc-controls">
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Enable transition',
										'od-header-controller'
									) }
									checked={ transitionEnabled }
									onChange={ ( value ) =>
										setAttributes( {
											transitionEnabled: value,
										} )
									}
								/>
								{ transitionEnabled && (
									<RangeControl
										__next40pxDefaultSize
										__nextHasNoMarginBottom
										label={ __(
											'Duration (ms)',
											'od-header-controller'
										) }
										value={ transitionDuration }
										min={ 0 }
										max={ 2000 }
										onChange={ ( value ) =>
											setAttributes( {
												transitionDuration: value,
											} )
										}
									/>
								) }
							</div>
						</PanelBody>
					</>
				) }
			</InspectorControls>
			<div { ...innerBlocksProps } />
		</>
	);
}
