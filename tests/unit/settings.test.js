import {
	boundedNumber,
	colorValue,
	previewAppearance,
	shadowValue,
} from '../../src/header-controller/settings';

describe( 'appearance settings', () => {
	it( 'distinguishes unset, transparent, preset and custom colors', () => {
		expect( colorValue( undefined ) ).toBeUndefined();
		expect( colorValue( { type: 'transparent' } ) ).toBe( 'transparent' );
		expect( colorValue( { type: 'preset', value: 'base' } ) ).toBe(
			'var(--wp--preset--color--base)'
		);
		expect( colorValue( { type: 'custom', value: '#abc' } ) ).toBe(
			'#abc'
		);
	} );

	it( 'validates numbers and color values before applying the preview', () => {
		expect( boundedNumber( '10', 40 ) ).toBeUndefined();
		expect( boundedNumber( 41, 40 ) ).toBeUndefined();
		expect( boundedNumber( 0, 40 ) ).toBe( 0 );
		expect(
			colorValue( { type: 'preset', value: 'invalid;' } )
		).toBeUndefined();
		expect(
			colorValue( { type: 'custom', value: 'blue' } )
		).toBeUndefined();
	} );

	it( 'accepts shadow presets and explicit none', () => {
		expect( shadowValue( 'preset:theme-shadow' ) ).toBe(
			'var(--wp--preset--shadow--theme-shadow)'
		);
		expect( shadowValue( 'none' ) ).toBe( 'none' );
		expect( shadowValue( 'preset:invalid;important' ) ).toBeUndefined();
		expect(
			previewAppearance( { shadow: 'preset:deep' }, {} )[
				'--od-hc-box-shadow'
			]
		).toBe( 'var(--wp--preset--shadow--deep)' );
		expect(
			previewAppearance( { shadow: 'preset:deep' }, { shadow: 'none' } )[
				'--od-hc-box-shadow'
			]
		).toBe( 'none' );
	} );

	it( 'falls back independently per property and preserves explicit zero', () => {
		expect(
			previewAppearance(
				{
					backgroundColor: { type: 'preset', value: 'base' },
					backgroundOpacity: 100,
					backdropBlur: 12,
					paddingTop: 20,
					paddingBottom: 8,
				},
				{ backgroundOpacity: 0, paddingTop: 0 }
			)
		).toEqual( {
			'--od-hc-background': 'var(--wp--preset--color--base)',
			'--od-hc-box-shadow': undefined,
			'--od-hc-opacity': '0%',
			'--od-hc-color': undefined,
			'--od-hc-blur': '12px',
			'--od-hc-padding-top': '0px',
			'--od-hc-padding-bottom': '8px',
		} );
	} );
} );
