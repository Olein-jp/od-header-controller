const { expect, test } = require( '@playwright/test' );

const blockName = 'od-header-controller/header-controller';
const rootSelector = '.wp-block-od-header-controller-header-controller';
const fixture = ( scenario ) => '/?pagename=od-hc-' + scenario;

async function logIn( page, scenario ) {
	// WordPress のログインセッションは、同じユーザーへの並列ログインで競合する場合がある。
	const username = `od-hc-${ scenario }-${ test.info().project.name }`;
	// WordPress のログインフォームはロード時に入力フォーカスを移動させる。
	await page.goto( '/wp-login.php' );
	const admin = new URL( '/wp-admin/', page.url() ).href;
	const response = await page.request.post( '/wp-login.php', {
		form: {
			log: username,
			pwd: 'password',
			redirect_to: admin,
			testcookie: '1',
		},
	} );
	expect( new URL( response.url() ).pathname ).toMatch( /^\/wp-admin\// );
	await page.goto( admin );
	await expect( page.locator( '#wpadminbar' ) ).toBeAttached();
}

test( 'keeps the default header in flow and loads assets only when used', async ( {
	page,
} ) => {
	await page.goto( fixture( 'default' ) );
	const root = page.locator( rootSelector );
	await expect( root.locator( 'header' ) ).toBeVisible();
	await expect( root ).toHaveCSS( 'position', 'static' );
	await expect( root ).not.toHaveAttribute( 'style' );
	await expect( root ).not.toHaveAttribute( 'data-scroll-state' );

	await expect(
		page.locator( 'script[src*="header-controller/view.js"]' )
	).toHaveCount( 1 );
	await page.goto( fixture( 'unused' ) );
	await expect( page.locator( rootSelector ) ).toHaveCount( 0 );
	await expect(
		page.locator( 'script[src*="header-controller/view.js"]' )
	).toHaveCount( 0 );
	await expect(
		page.locator( 'link[href*="header-controller/style-index"]' )
	).toHaveCount( 0 );
} );

test( 'applies sticky and absolute positioning', async ( { page } ) => {
	await page.goto( fixture( 'sticky' ) );
	const root = page.locator( rootSelector );
	await expect( root ).toHaveCSS( 'position', 'sticky' );
	await page.evaluate( () => window.scrollTo( 0, 500 ) );
	await expect
		.poll( async () => ( await root.boundingBox() ).y )
		.toBeCloseTo( 0 );

	await page.goto( fixture( 'absolute' ) );
	const positioner = root.locator( '.od-hc-positioner' );
	await expect( positioner ).toHaveCSS( 'position', 'absolute' );
	await expect
		.poll( async () => ( await root.boundingBox() ).height )
		.toBe( 0 );
	await page.evaluate( () => window.scrollTo( 0, 500 ) );
	await expect
		.poll( async () => ( await positioner.boundingBox() ).y )
		.toBeLessThan( -100 );
} );

test( 'reserves content space and tracks changes to header height', async ( {
	page,
} ) => {
	for ( const scenario of [ 'fixed', 'absolute-reserve' ] ) {
		await page.goto( fixture( scenario ) );
		const root = page.locator( rootSelector );
		const positioner = root.locator( '.od-hc-positioner' );
		await expect( positioner ).toHaveCSS(
			'position',
			scenario === 'fixed' ? 'fixed' : 'absolute'
		);
		const before = ( await positioner.boundingBox() ).height;
		await expect
			.poll( async () => ( await root.boundingBox() ).height )
			.toBeCloseTo( before );
		await root.locator( '.od-hc-test-row' ).evaluate( ( row ) => {
			row.style.paddingBottom = '48px';
		} );
		await expect
			.poll( async () => ( await root.boundingBox() ).height )
			.toBeCloseTo( before + 32 );
	}
} );

test( 'switches appearance per instance and respects reduced motion', async ( {
	page,
} ) => {
	const errors = [];
	page.on( 'pageerror', ( error ) => errors.push( error.message ) );
	await page.emulateMedia( { reducedMotion: 'reduce' } );
	await page.goto( fixture( 'scrolled' ) );
	const root = page.locator( `${ rootSelector }[data-position="fixed"]` );
	const second = page.locator( '.od-hc-second' );
	const positioner = root.locator( '.od-hc-positioner' );
	await expect( root ).toHaveAttribute( 'data-overlay', 'true' );
	await expect( root ).toHaveAttribute( 'data-scroll-state', 'initial' );
	await expect( positioner ).toHaveCSS(
		'background-color',
		/(?:rgba\(0, 0, 0, 0\)|color\(srgb 0 0 0 \/ 0\))/
	);
	await expect( positioner ).toHaveCSS( 'color', 'rgb(51, 68, 85)' );
	await expect( positioner ).toHaveCSS( 'transition-duration', '0s' );

	await page.evaluate( () => window.scrollTo( 0, 70 ) );
	await expect.poll( () => page.evaluate( () => window.scrollY ) ).toBe( 70 );
	await expect( root ).toHaveAttribute( 'data-scroll-state', 'initial' );
	await page.evaluate( () => window.scrollTo( 0, 71 ) );
	await expect( root ).toHaveAttribute( 'data-scroll-state', 'scrolled' );
	await expect( second ).toHaveAttribute( 'data-scroll-state', 'initial' );
	await expect( positioner ).toHaveCSS( 'color', 'rgb(51, 68, 85)' );
	await expect( positioner ).toHaveCSS( 'background-color', /\/ 0\.9\)$/ );
	await expect
		.poll( () =>
			positioner.evaluate(
				( node ) =>
					window.getComputedStyle( node, '::before' ).backdropFilter
			)
		)
		.toBe( 'blur(12px)' );

	await page.emulateMedia( { reducedMotion: 'no-preference' } );
	await expect( positioner ).toHaveCSS( 'transition-duration', '0.3s, 0.3s' );
	await page.evaluate( () => window.scrollTo( 0, 151 ) );
	await expect( second ).toHaveAttribute( 'data-scroll-state', 'scrolled' );
	await page.evaluate( () => window.scrollTo( 0, 0 ) );
	await expect( root ).toHaveAttribute( 'data-scroll-state', 'initial' );
	await expect( second ).toHaveAttribute( 'data-scroll-state', 'initial' );
	expect( errors ).toEqual( [] );
} );

test( 'restores state on anchor navigation and history traversal', async ( {
	page,
} ) => {
	const root = page.locator( `${ rootSelector }[data-position="fixed"]` );
	await page.goto( fixture( 'scrolled' ) + '#target' );
	await expect( root ).toHaveAttribute( 'data-scroll-state', 'scrolled' );
	await page.reload();
	await expect( root ).toHaveAttribute( 'data-scroll-state', 'scrolled' );
	await page.goto( fixture( 'unused' ) );
	await page.goBack();
	await expect( root ).toHaveAttribute( 'data-scroll-state', 'scrolled' );
} );

test( 'keeps the core mobile menu usable with backdrop blur', async ( {
	page,
}, testInfo ) => {
	await page.emulateMedia( { reducedMotion: 'reduce' } );
	for ( const width of [ 390, 320 ] ) {
		await page.setViewportSize( { width, height: 720 } );
		await page.goto( fixture( 'scrolled' ) + '#target' );
		const opener = page.getByRole( 'button', { name: 'Open menu' } );
		await opener.focus();
		await page.keyboard.press( 'Enter' );
		const dialog = page.getByRole( 'dialog' );
		await expect( dialog ).toBeVisible();
		await expect(
			dialog.getByRole( 'link', { name: 'Example menu link' } )
		).toBeVisible();
		await expect
			.poll( async () => {
				const overlay = page.locator(
					'.wp-block-navigation__responsive-container.is-menu-open'
				);
				return ( await overlay.boundingBox() ).width;
			} )
			.toBe( width );
		await page.screenshot( {
			path: testInfo.outputPath( 'mobile-menu-' + width + '.png' ),
			animations: 'disabled',
		} );
		await page.keyboard.press( 'Escape' );
		await expect( dialog ).toBeHidden();
		await expect( opener ).toBeFocused();
	}

	await page.screenshot( {
		path: testInfo.outputPath( 'fixed-mobile.png' ),
		animations: 'disabled',
	} );
} );

test( 'adjusts top placement for the admin bar and preserves bottom offset', async ( {
	page,
	browserName,
}, testInfo ) => {
	await logIn( page, 'admin-bar' );
	for ( const width of [ 1440, 1024, 783, 782, 768, 601, 600, 390, 320 ] ) {
		await page.setViewportSize( { width, height: 780 } );
		await page.goto( fixture( 'fixed' ) );
		const header = page.locator( '.od-hc-positioner' );
		const bar = page.locator( '#wpadminbar' );
		await expect( bar ).toBeVisible();
		await expect
			.poll( async () => {
				const { y, height } = await bar.boundingBox();
				return ( await header.boundingBox() ).y - ( y + height );
			} )
			.toBeCloseTo( 0 );
		if ( browserName === 'chromium' && [ 1440, 390 ].includes( width ) ) {
			await page.screenshot( {
				path: testInfo.outputPath( 'admin-bar-' + width + '.png' ),
				animations: 'disabled',
			} );
		}
		await page.evaluate( () => window.scrollTo( 0, 220 ) );
		await expect
			.poll( async () => {
				const { y, height } = await bar.boundingBox();
				return (
					( await header.boundingBox() ).y - Math.max( 0, y + height )
				);
			} )
			.toBeCloseTo( 0 );
	}
	await page.goto( fixture( 'fixed-bottom' ) );
	await expect( page.locator( '.od-hc-positioner' ) ).toHaveCSS(
		'bottom',
		'10px'
	);
} );

test( 'captures the reference layouts', async ( {
	page,
	browserName,
}, testInfo ) => {
	test.skip(
		browserName !== 'chromium',
		'表示例の画像は Chromium で取得する。'
	);
	await page.emulateMedia( { reducedMotion: 'reduce' } );
	await page.setViewportSize( { width: 1440, height: 800 } );
	for ( const scenario of [
		'default',
		'sticky',
		'fixed',
		'absolute',
		'scrolled',
	] ) {
		await page.goto( fixture( scenario ) );
		await expect(
			page.locator( rootSelector ).first().locator( 'header' )
		).toBeVisible();
		await page.screenshot( {
			path: testInfo.outputPath( scenario + '.png' ),
			animations: 'disabled',
		} );
	}
	await page.goto( fixture( 'scrolled' ) + '#target' );
	await expect( page.locator( rootSelector ).first() ).toHaveAttribute(
		'data-scroll-state',
		'scrolled'
	);
	await page.screenshot( {
		path: testInfo.outputPath( 'scrolled-blur.png' ),
		animations: 'disabled',
	} );
} );

test.describe( 'without JavaScript', () => {
	test.use( {
		javaScriptEnabled: false,
		viewport: { width: 390, height: 720 },
	} );

	test( 'keeps the header in flow and exposes navigation links', async ( {
		page,
	} ) => {
		await page.goto( fixture( 'scrolled' ) );
		await expect( page.locator( '.od-hc-positioner' ) ).not.toHaveCSS(
			'position',
			'fixed'
		);
		await expect(
			page.getByRole( 'link', { name: 'Example menu link' } )
		).toBeVisible();
		await expect(
			page.getByRole( 'button', { name: 'Open menu' } )
		).toBeHidden();
	} );
} );

test( 'keeps the template part visible after plugin deactivation', async ( {
	page,
	browserName,
}, testInfo ) => {
	const inactiveSite = process.env.OD_HC_TEST_DISABLED_URL;
	test.skip(
		! inactiveSite || browserName !== 'chromium',
		'無効化済みのサイトを指定した場合に Chromium で確認する。'
	);
	await page.setViewportSize( { width: 1440, height: 800 } );
	await page.goto( new URL( fixture( 'fixed' ), inactiveSite ).href );
	const root = page.locator( rootSelector );
	await expect( root.locator( 'header' ) ).toBeVisible();
	await expect( root ).not.toHaveAttribute( 'data-position' );
	await expect( root ).toHaveCSS( 'position', 'static' );
	await expect(
		root.getByRole( 'button', { name: 'Open menu' } )
	).toBeVisible();
	await expect( page.locator( '.od-hc-positioner' ) ).toHaveCount( 0 );
	await page.screenshot( {
		path: testInfo.outputPath( 'plugin-inactive.png' ),
		animations: 'disabled',
	} );
} );

test( 'inserts, saves and reloads a wrapped template part in the Site Editor', async ( {
	page,
	browserName,
} ) => {
	test.skip(
		browserName !== 'chromium',
		'共有するテスト用テンプレートへの書き込みは Chromium で実行する。'
	);
	await logIn( page, 'editor' );
	const theme = process.env.OD_HC_TEST_THEME || 'twentytwentyfive';
	const id = theme + '//page-od-hc-editor';
	await page.goto(
		`/wp-admin/site-editor.php?p=/wp_template/${ id }&canvas=edit`
	);
	await page.waitForFunction(
		() => window.wp?.data?.select( 'core/block-editor' )?.getBlocks().length
	);

	const welcome = page.getByRole( 'dialog', {
		name: 'Welcome to the site editor',
	} );
	if ( await welcome.isVisible() ) {
		await welcome.getByRole( 'button', { name: 'Get started' } ).click();
	}

	const canInsert = await page.evaluate( ( name ) => {
		const { data, blocks } = window.wp;
		const editor = data.select( 'core/block-editor' );
		const header = editor.getBlocks()[ 0 ];
		if ( header.name === name ) {
			data.dispatch( 'core/block-editor' ).selectBlock( header.clientId );
			return true;
		}
		if (
			! editor.canInsertBlockType( name ) ||
			header.name !== 'core/template-part'
		) {
			return false;
		}
		const wrapper = blocks.createBlock( name, {}, [
			blocks.cloneBlock( header ),
		] );
		data.dispatch( 'core/block-editor' ).replaceBlocks(
			header.clientId,
			wrapper
		);
		data.dispatch( 'core/block-editor' ).selectBlock( wrapper.clientId );
		return true;
	}, blockName );
	expect( canInsert ).toBe( true );
	const canvas = page.frameLocator( 'iframe[name="editor-canvas"]' );
	const editorBlock = canvas.locator( rootSelector );
	await expect(
		editorBlock.locator( '.wp-block-template-part' ).first()
	).toBeVisible();

	await expect(
		page.getByLabel( 'Position type', { exact: true } )
	).toBeVisible();
	await page
		.getByLabel( 'Position type', { exact: true } )
		.selectOption( 'fixed' );
	await page.getByLabel( 'Enable Scroll State', { exact: true } ).check();
	await page
		.getByLabel( 'Hide when scrolling down', { exact: true } )
		.check();
	await expect( editorBlock ).not.toHaveCSS( 'position', 'fixed' );
	const stylesTab = page
		.getByRole( 'region', { name: 'Editor settings' } )
		.getByRole( 'tab', { name: 'Styles' } );
	await stylesTab.click();
	await page.getByRole( 'button', { name: 'Initial Appearance' } ).click();
	await page
		.getByRole( 'button', { name: 'Transparent', exact: true } )
		.click();
	await expect( editorBlock ).toHaveAttribute(
		'data-od-hc-preview',
		'background'
	);
	await page.getByRole( 'button', { name: 'Preview State' } ).click();
	await page.getByText( 'Scrolled', { exact: true } ).click();
	await expect( editorBlock ).toHaveCSS(
		'background-color',
		'rgba(0, 0, 0, 0)'
	);

	const themeShadow = process.env.OD_HC_TEST_THEME === 'od-hc-test';
	const firstShadow = page.getByLabel( 'Shadow', { exact: true } );
	await firstShadow.selectOption(
		themeShadow ? 'preset:header-test' : 'preset:natural'
	);
	const initialShadow = themeShadow ? /0px 4px 8px/ : /6px 6px 9px/;
	await expect( editorBlock ).toHaveCSS( 'box-shadow', initialShadow );

	await page.getByRole( 'button', { name: 'Scrolled Appearance' } ).click();
	const scrolledShadow = page.getByLabel( 'Shadow', { exact: true } ).last();
	await scrolledShadow.selectOption( 'none' );
	await expect( editorBlock ).toHaveCSS( 'box-shadow', 'none' );
	await scrolledShadow.selectOption( '' );
	await expect( editorBlock ).toHaveCSS( 'box-shadow', initialShadow );
	await scrolledShadow.selectOption( 'preset:deep' );
	await expect( editorBlock ).toHaveCSS( 'box-shadow', /12px 12px 50px/ );

	await page.getByRole( 'button', { name: 'Preview State' } ).click();
	await page.getByText( 'Initial', { exact: true } ).click();

	const padding = page
		.getByRole( 'group', { name: 'Top padding (px)' } )
		.first();
	await padding.getByRole( 'spinbutton' ).fill( '24' );
	await expect( editorBlock ).toHaveCSS( 'padding-top', '24px' );
	await padding.getByRole( 'button', { name: 'Reset value' } ).click();
	await expect( editorBlock ).not.toHaveAttribute(
		'data-od-hc-preview',
		/padding-top/
	);
	await padding.getByRole( 'spinbutton' ).fill( '24' );

	await page
		.getByRole( 'button', { name: 'Transition', exact: true } )
		.click();
	await page.getByLabel( 'Enable transition', { exact: true } ).check();
	const easing = page.getByLabel( 'Easing', { exact: true } );
	await expect( easing ).toHaveValue( 'ease' );
	await easing.selectOption( 'ease-out' );

	await page
		.getByRole( 'region', { name: 'Editor settings' } )
		.getByRole( 'tab', { name: 'Settings' } )
		.click();
	await page.getByRole( 'button', { name: 'Responsive position' } ).click();
	const mobile = page.getByRole( 'group', { name: 'Mobile (up to 600px)' } );
	await mobile
		.getByLabel( 'Position type', { exact: true } )
		.selectOption( 'default' );
	await mobile.getByLabel( 'Override offset', { exact: true } ).check();
	await mobile.getByLabel( 'Offset', { exact: true } ).fill( '12' );

	await page.evaluate( async ( templateId ) => {
		const { data, blocks } = window.wp;
		const content = blocks.serialize(
			data.select( 'core/block-editor' ).getBlocks()
		);
		await data.dispatch( 'core' ).saveEntityRecord(
			'postType',
			'wp_template',
			{
				id: templateId,
				content,
			},
			{ throwOnError: true }
		);
	}, id );
	await page.reload();
	await expect(
		editorBlock.locator( '.wp-block-template-part' ).first()
	).toBeVisible();
	const saved = await page.evaluate( () => {
		const wrapper = window.wp.data
			.select( 'core/block-editor' )
			.getBlocks()[ 0 ];
		return [
			wrapper.isValid,
			wrapper.attributes.positionType,
			wrapper.innerBlocks[ 0 ].name,
			wrapper.attributes.initialAppearance.backgroundColor.type,
			wrapper.attributes.preview,
			wrapper.attributes.responsivePosition.mobile,
			wrapper.attributes.hideOnScroll,
			wrapper.attributes.initialAppearance.paddingTop,
			wrapper.attributes.initialAppearance.shadow,
			wrapper.attributes.scrolledAppearance.shadow,
			wrapper.attributes.transitionEasing,
		];
	} );
	expect( saved ).toEqual( [
		true,
		'fixed',
		'core/template-part',
		'transparent',
		undefined,
		{ position: 'default', offset: '12px' },
		true,
		24,
		process.env.OD_HC_TEST_THEME === 'od-hc-test'
			? 'preset:header-test'
			: 'preset:natural',
		'preset:deep',
		'ease-out',
	] );
} );

async function distanceFromFixedHeaders( page, selector ) {
	return page.locator( selector ).evaluate( ( target ) => {
		const edges = Array.from(
			document.querySelectorAll(
				'[data-od-hc-target-offset] > .od-hc-positioner'
			),
			( header ) => header.getBoundingClientRect().bottom
		);
		return target.getBoundingClientRect().top - Math.max( ...edges );
	} );
}

test( 'offsets anchors and the skip link using the lowest fixed edge', async ( {
	page,
} ) => {
	await page.goto( fixture( 'scrolled' ) + '#target' );
	await expect
		.poll( () =>
			page.locator( '#target' ).evaluate( ( target ) => {
				const margin =
					window.getComputedStyle( target ).scrollMarginTop;
				return Math.abs(
					target.getBoundingClientRect().top -
						( parseFloat( margin ) || 0 )
				);
			} )
		)
		.toBeLessThan( 8 );
	await page.goto( fixture( 'anchor-offset' ) + '#target' );
	await expect
		.poll( () => distanceFromFixedHeaders( page, '#target' ) )
		.toBeGreaterThanOrEqual( -1 );
	await expect
		.poll( () => distanceFromFixedHeaders( page, '#target' ) )
		.toBeLessThan( 8 );

	await page.goto( fixture( 'unused' ) );
	await page.goBack();
	await expect
		.poll( () => distanceFromFixedHeaders( page, '#target' ) )
		.toBeGreaterThanOrEqual( -1 );

	await page.goto( fixture( 'anchor-offset' ) );
	await page.locator( '#wp-skip-link' ).focus();
	await expect( page.locator( '#wp-skip-link' ) ).toBeFocused();
	await page.keyboard.press( 'Enter' );
	await expect( page ).toHaveURL( /#main$/ );
	await expect
		.poll( () => distanceFromFixedHeaders( page, '#main' ) )
		.toBeGreaterThanOrEqual( -1 );
} );

test( 'keeps keyboard focus and anchors visible as headers resize and the mobile admin bar scrolls away', async ( {
	page,
	browserName,
} ) => {
	await logIn( page, 'anchors' );
	await page.setViewportSize( { width: 390, height: 720 } );
	await page.goto( fixture( 'anchor-offset' ) + '#target' );
	await expect
		.poll( () => distanceFromFixedHeaders( page, '#target' ) )
		.toBeGreaterThanOrEqual( -1 );
	await expect
		.poll( () =>
			page
				.locator( '#wpadminbar' )
				.evaluate( ( bar ) => bar.getBoundingClientRect().bottom )
		)
		.toBeLessThan( 0 );
	await page.locator( '.od-hc-test-row' ).evaluate( ( row ) => {
		row.style.paddingBottom = '110px';
	} );
	await expect
		.poll( () => distanceFromFixedHeaders( page, '#target' ) )
		.toBeGreaterThanOrEqual( -1 );

	await page.locator( '#focus-before' ).evaluate( ( link ) => {
		link.focus( { preventScroll: true } );
		window.scrollBy(
			0,
			document.getElementById( 'focus-target' ).getBoundingClientRect()
				.top - 15
		);
	} );
	await page.keyboard.press( browserName === 'webkit' ? 'Alt+Tab' : 'Tab' );
	await expect( page.locator( '#focus-target' ) ).toBeFocused();
	await expect
		.poll( () => distanceFromFixedHeaders( page, '#focus-target' ) )
		.toBeGreaterThanOrEqual( -1 );
} );

test( 'recalculates responsive position, reserved space, and the admin bar at width boundaries', async ( {
	page,
} ) => {
	await logIn( page, 'responsive' );
	await page.setViewportSize( { width: 783, height: 720 } );
	await page.goto( fixture( 'responsive' ) );
	const root = page.locator( rootSelector );
	const positioner = root.locator( '.od-hc-positioner' );

	for ( const width of [ 783, 782, 601, 600, 390, 320, 783 ] ) {
		await page.setViewportSize( { width, height: 720 } );
		if ( width > 782 ) {
			await expect( root ).toHaveAttribute( 'data-position', 'fixed' );
			await expect( positioner ).toHaveCSS( 'position', 'fixed' );
			await expect
				.poll( async () => {
					const header = await positioner.boundingBox();
					const bar = await page
						.locator( '#wpadminbar' )
						.boundingBox();
					return header.y - bar.y - bar.height;
				} )
				.toBeCloseTo( 12 );
			await expect
				.poll( async () => ( await root.boundingBox() ).height )
				.toBeCloseTo( ( await positioner.boundingBox() ).height );
		} else if ( width > 600 ) {
			await expect( root ).toHaveCSS( 'position', 'sticky' );
			await expect( root ).toHaveCSS( '--od-hc-offset', '2rem' );
			await expect( positioner ).toHaveCSS( 'display', 'contents' );
			await expect( root ).not.toHaveAttribute( 'data-overlay' );
		} else {
			await expect( root ).toHaveAttribute( 'data-position', 'default' );
			await expect( root ).toHaveCSS( 'position', 'static' );
			await expect( positioner ).toHaveCSS( 'display', 'contents' );
			await expect( root ).not.toHaveAttribute( 'data-placement' );
			await expect( root ).not.toHaveAttribute( 'data-od-hc-ready' );
		}
	}
} );

test( 'inherits each unset responsive field and moves the appearance with the active position', async ( {
	page,
} ) => {
	await page.setViewportSize( { width: 768, height: 720 } );
	await page.goto( fixture( 'responsive-inherit' ) );
	const root = page.locator( rootSelector );
	const positioner = root.locator( '.od-hc-positioner' );
	await expect( root ).toHaveAttribute( 'data-position', 'default' );
	await expect( root ).toHaveCSS( 'background-color', 'rgb(170, 187, 204)' );
	await page.setViewportSize( { width: 390, height: 720 } );
	await expect( root ).toHaveAttribute( 'data-position', 'fixed' );
	await expect( root ).toHaveAttribute( 'data-overlay', 'true' );
	await expect( positioner ).toHaveCSS( 'top', '14px' );
	await expect( positioner ).toHaveCSS(
		'background-color',
		'rgb(170, 187, 204)'
	);
	await expect
		.poll( async () => ( await root.boundingBox() ).height )
		.toBe( 0 );
} );

test( 'hides opted-in headers on downward scroll and restores them on upward scroll', async ( {
	page,
} ) => {
	await page.emulateMedia( { reducedMotion: 'no-preference' } );
	await page.goto( fixture( 'direction' ) );
	const fixed = page.locator( '.od-hc-direction-fixed' );
	const host = fixed.locator( '.od-hc-positioner' );
	const sticky = page.locator( '.od-hc-direction-sticky' );
	const passive = page.locator(
		'.od-hc-direction-passive .od-hc-positioner'
	);

	await expect( host ).toHaveCSS( 'opacity', '1' );
	await expect( host ).toHaveCSS(
		'transition-duration',
		'0.3s, 0.3s, 0.16s'
	);
	await page.emulateMedia( { reducedMotion: 'reduce' } );
	await expect( host ).toHaveCSS( 'transition-duration', '0s' );

	await page.evaluate( () => window.scrollTo( 0, 400 ) );
	await expect( host ).toHaveCSS( 'opacity', '0' );
	await expect( sticky ).toHaveCSS( 'opacity', '0' );
	await expect( passive ).toHaveCSS( 'opacity', '1' );
	await expect( fixed ).toHaveAttribute( 'data-scroll-state', 'scrolled' );

	await page.evaluate( () => window.scrollTo( 0, 350 ) );
	await expect( host ).toHaveCSS( 'opacity', '1' );
	await expect( sticky ).toHaveCSS( 'opacity', '1' );
	await expect( fixed ).toHaveAttribute( 'data-scroll-state', 'scrolled' );

	await page.evaluate( () => window.scrollTo( 0, 450 ) );
	await expect( host ).toHaveCSS( 'opacity', '0' );
	await expect( sticky ).toHaveCSS( 'opacity', '0' );
	await page.setViewportSize( { width: 390, height: 720 } );
	await expect( sticky ).toHaveAttribute( 'data-position', 'default' );
	await expect( sticky ).toHaveCSS( 'opacity', '1' );
	await page.evaluate( () => window.scrollTo( 0, 0 ) );
	await expect( host ).toHaveCSS( 'opacity', '1' );
	await expect( fixed ).toHaveAttribute( 'data-scroll-state', 'initial' );
} );

test( 'keeps a direction-controlled header visible during keyboard focus and navigation', async ( {
	page,
} ) => {
	await page.setViewportSize( { width: 390, height: 720 } );
	await page.goto( fixture( 'direction' ) );
	const host = page.locator( '.od-hc-direction-fixed .od-hc-positioner' );
	const opener = page.getByRole( 'button', { name: 'Open menu' } );
	await page.evaluate( () => window.scrollTo( 0, 200 ) );
	await expect( host ).toHaveCSS( 'opacity', '0' );
	await opener.focus();
	await expect( opener ).toBeFocused();
	await expect( host ).toHaveCSS( 'opacity', '1' );
	await page.evaluate( () => window.scrollTo( 0, 300 ) );
	await expect
		.poll( () => page.evaluate( () => window.scrollY ) )
		.toBe( 300 );
	await expect( host ).toHaveCSS( 'opacity', '1' );

	await page.keyboard.press( 'Enter' );
	const dialog = page.getByRole( 'dialog' );
	await expect( dialog ).toBeVisible();
	await page.evaluate( () => window.scrollTo( 0, 400 ) );
	await expect( dialog ).toBeVisible();
	await expect( host ).toHaveCSS( 'opacity', '1' );
	await page.keyboard.press( 'Escape' );
	await expect( dialog ).toBeHidden();
	await expect( opener ).toBeFocused();
	await expect( host ).toHaveCSS( 'opacity', '1' );
} );

for ( const mode of [ 'fixed', 'sticky' ] ) {
	test( `reserves content space when state-specific padding changes near the threshold (${ mode })`, async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 390, height: 720 } );
		await page.goto( fixture( 'padding-' + mode ) );
		await page.evaluate( () => document.fonts.ready );
		const root = page.locator( rootSelector );
		const host =
			mode === 'fixed' ? root.locator( '.od-hc-positioner' ) : root;
		const row = root.locator( '.od-hc-test-row' );
		await expect( host ).toHaveCSS( 'padding-top', '30px' );
		await expect( host ).toHaveCSS( 'padding-bottom', '18px' );
		const initialHeight = ( await host.boundingBox() ).height;

		await root.evaluate( ( node ) => {
			node.dataset.testStateChanges = '0';
			const observer = new window.MutationObserver( ( records ) => {
				node.dataset.testStateChanges = String(
					Number( node.dataset.testStateChanges ) + records.length
				);
			} );
			observer.observe( node, {
				attributeFilter: [ 'data-scroll-state' ],
			} );
		} );

		await page.evaluate( () => window.scrollTo( 0, 151 ) );
		await expect( root ).toHaveAttribute( 'data-scroll-state', 'scrolled' );
		await expect( host ).toHaveCSS( 'padding-top', '0px' );
		await expect( host ).toHaveCSS( 'padding-bottom', '18px' );
		await expect( row ).toHaveCSS( 'padding-top', '16px' );
		await expect
			.poll( async () => ( await root.boundingBox() ).height )
			.toBeCloseTo( initialHeight - 30 );
		await expect
			.poll( () => page.evaluate( () => window.scrollY ) )
			.toBe( 151 );
		await expect( root ).toHaveAttribute( 'data-test-state-changes', '1' );

		await page.getByRole( 'button', { name: 'Open menu' } ).focus();
		await page.keyboard.press( 'Enter' );
		await expect( page.getByRole( 'dialog' ) ).toBeVisible();
		await page.keyboard.press( 'Escape' );
		await expect( page.getByRole( 'dialog' ) ).toBeHidden();

		await page.evaluate( () => window.scrollTo( 0, 150 ) );
		await expect( root ).toHaveAttribute( 'data-scroll-state', 'initial' );
		await expect
			.poll( async () => ( await root.boundingBox() ).height )
			.toBeCloseTo( initialHeight );
		await expect( root ).toHaveAttribute( 'data-test-state-changes', '2' );
	} );
}

test( 'applies and inherits preset shadows without changing the inner shadow or mobile navigation', async ( {
	page,
} ) => {
	await page.setViewportSize( { width: 390, height: 720 } );
	const host = page.locator( '.od-hc-positioner' );
	const row = page.locator( '.od-hc-test-row' );
	const scrolledShadow =
		process.env.OD_HC_TEST_THEME === 'od-hc-test'
			? /0px 4px 8px/
			: /12px 12px 50px/;

	await page.goto( fixture( 'shadow' ) );
	await expect( host ).toHaveCSS( 'box-shadow', /6px 6px 9px/ );
	await row.evaluate( ( node ) => {
		node.style.boxShadow = 'rgb(0, 0, 0) 1px 2px 3px';
	} );
	await page.evaluate( () => window.scrollTo( 0, 80 ) );
	await expect( host ).toHaveCSS( 'box-shadow', scrolledShadow );
	await expect( row ).toHaveCSS( 'box-shadow', /1px 2px 3px/ );
	await page.getByRole( 'button', { name: 'Open menu' } ).focus();
	await page.keyboard.press( 'Enter' );
	const dialog = page.getByRole( 'dialog' );
	await expect( dialog ).toBeVisible();
	await page.keyboard.press( 'Escape' );
	await expect( dialog ).toBeHidden();

	await page.goto( fixture( 'shadow-inherit' ) );
	await page.evaluate( () => window.scrollTo( 0, 80 ) );
	await expect( page.locator( rootSelector ) ).toHaveAttribute(
		'data-scroll-state',
		'scrolled'
	);
	await expect( host ).toHaveCSS( 'box-shadow', /6px 6px 9px/ );
} );

test( 'uses the selected easing for color and blur and still honors reduced motion', async ( {
	page,
} ) => {
	await page.emulateMedia( { reducedMotion: 'no-preference' } );
	const host = page.locator( '.od-hc-positioner' );
	const backdropTransition = ( property ) =>
		host.evaluate(
			( node, name ) =>
				window
					.getComputedStyle( node, '::before' )
					.getPropertyValue( name ),
			property
		);

	await page.goto( fixture( 'scrolled' ) );
	await expect( host ).toHaveCSS(
		'transition-timing-function',
		'ease, ease'
	);
	await expect
		.poll( () => backdropTransition( 'transition-timing-function' ) )
		.toBe( 'ease' );

	await page.goto( fixture( 'easing' ) );
	await expect( host ).toHaveCSS(
		'transition-property',
		'background-color, color'
	);
	await expect( host ).toHaveCSS(
		'transition-timing-function',
		'ease-in-out, ease-in-out'
	);
	await expect
		.poll( () => backdropTransition( 'transition-property' ) )
		.toBe( 'backdrop-filter' );
	await expect
		.poll( () => backdropTransition( 'transition-timing-function' ) )
		.toBe( 'ease-in-out' );

	await page.emulateMedia( { reducedMotion: 'reduce' } );
	await expect( host ).toHaveCSS( 'transition-duration', '0s' );
	await expect
		.poll( () => backdropTransition( 'transition-duration' ) )
		.toBe( '0s' );
} );
