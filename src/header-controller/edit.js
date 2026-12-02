import {
	BlockControls,
	InspectorControls,
	useBlockProps,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { getBlockTypes } from '@wordpress/blocks';
import {
	PanelBody,
	RangeControl,
	SelectControl,
	ToggleControl,
	ToolbarDropdownMenu,
} from '@wordpress/components';
import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import AppearanceControls from './appearance-controls';
import metadata from './block.json';
import PositionControls from './position-controls';
import { previewAppearance } from './settings';

export default function Edit( { attributes, setAttributes } ) {
	const {
		scrollStateEnabled,
		scrollThreshold,
		initialAppearance,
		scrolledAppearance,
		transitionEnabled,
		transitionDuration,
		transitionEasing,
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
		style[ '--od-hc-padding-top' ] && 'padding-top',
		style[ '--od-hc-padding-bottom' ] && 'padding-bottom',
		style[ '--od-hc-box-shadow' ] && 'box-shadow',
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
									<>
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
										<SelectControl
											__next40pxDefaultSize
											__nextHasNoMarginBottom
											label={ __(
												'Easing',
												'od-header-controller'
											) }
											value={ transitionEasing }
											options={ [
												{
													value: 'ease',
													label: __(
														'Ease',
														'od-header-controller'
													),
												},
												{
													value: 'linear',
													label: __(
														'Linear',
														'od-header-controller'
													),
												},
												{
													value: 'ease-in',
													label: __(
														'Ease in',
														'od-header-controller'
													),
												},
												{
													value: 'ease-out',
													label: __(
														'Ease out',
														'od-header-controller'
													),
												},
												{
													value: 'ease-in-out',
													label: __(
														'Ease in-out',
														'od-header-controller'
													),
												},
											] }
											onChange={ ( value ) =>
												setAttributes( {
													transitionEasing: value,
												} )
											}
										/>
									</>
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
