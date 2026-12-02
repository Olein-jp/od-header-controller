<?php
/**
 * Playwright 用のページ、テンプレート、テンプレートパーツをテストサイトに用意する。
 *
 * @package OD_Header_Controller
 */

function od_hc_fixture_post( $type, $slug, $content ) {
	$theme    = get_stylesheet();
	$existing = get_posts(
		array(
			'post_type'      => $type,
			'post_status'    => 'publish',
			'name'           => $slug,
			'posts_per_page' => 1,
			'tax_query'      => 'page' === $type ? array() : array(
				array(
					'taxonomy' => 'wp_theme',
					'field'    => 'name',
					'terms'    => $theme,
				),
			),
		)
	);
	$id       = wp_insert_post(
		array(
			'ID'           => $existing[0]->ID ?? 0,
			'post_type'    => $type,
			'post_name'    => $slug,
			'post_title'   => $slug,
			'post_status'  => 'publish',
			'post_content' => wp_slash( $content ),
		),
		true
	);
	if ( is_wp_error( $id ) ) {
		throw new RuntimeException( $id->get_error_message() );
	}
	if ( 'page' !== $type ) {
		wp_set_object_terms( $id, $theme, 'wp_theme' );
	}
}

function od_hc_fixture_wrapper( $attributes, $children, $marker = '' ) {
	return '<!-- wp:od-header-controller/header-controller ' . wp_json_encode( $attributes, JSON_FORCE_OBJECT ) . ' -->'
		. '<div class="wp-block-od-header-controller-header-controller' . ( $marker ? ' ' . $marker : '' ) . '">'
		. $children
		. '</div><!-- /wp:od-header-controller/header-controller -->';
}

// テスト用サイトで、並列ブラウザーのログインセッションを分ける。
foreach ( array( 'chromium', 'firefox', 'webkit' ) as $browser ) {
	foreach ( array( 'admin-bar', 'editor', 'anchors', 'responsive' ) as $scenario ) {
		$username = 'od-hc-' . $scenario . '-' . $browser;
		if ( ! username_exists( $username ) ) {
			$user = wp_insert_user(
				array(
					'user_login' => $username,
					'user_pass'  => 'password',
					'role'       => 'administrator',
				)
			);
			if ( is_wp_error( $user ) ) {
				throw new RuntimeException( $user->get_error_message() );
			}
		}
	}
}

$navigation = '<!-- wp:navigation {"overlayMenu":"always"} -->'
	. '<!-- wp:navigation-link {"label":"Example menu link","url":"#target"} /-->'
	. '<!-- wp:navigation-link {"label":"Second menu link","url":"/"} /-->'
	. '<!-- /wp:navigation -->';
$part       = '<!-- wp:group {"className":"od-hc-test-row","style":{"spacing":{"padding":{"top":"16px","bottom":"16px"}}},"layout":{"type":"flex","justifyContent":"space-between","flexWrap":"wrap"}} -->'
	. '<div class="wp-block-group od-hc-test-row" style="padding-top:16px;padding-bottom:16px">'
	. '<!-- wp:site-title {"level":0} /-->' . $navigation
	. '</div><!-- /wp:group -->';
od_hc_fixture_post( 'wp_template_part', 'od-hc-test-header', $part );

$header = '<!-- wp:template-part {"slug":"od-hc-test-header","tagName":"header"} /-->';
$main   = '<!-- wp:group {"tagName":"main","anchor":"main","style":{"dimensions":{"minHeight":"2500px"},"color":{"background":"#dde7ee"}},"layout":{"type":"constrained"}} -->'
	. '<main id="main" class="wp-block-group has-background" style="background-color:#dde7ee;min-height:2500px">'
	. '<!-- wp:paragraph --><p><a href="#target">Jump to target</a></p><!-- /wp:paragraph -->'
	. '<!-- wp:spacer {"height":"550px"} --><div style="height:550px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->'
	. '<!-- wp:heading {"anchor":"target"} --><h2 id="target" class="wp-block-heading">Anchor target</h2><!-- /wp:heading -->'
	. '</main><!-- /wp:group -->';

$scrolled = array(
	'positionType'       => 'fixed',
	'zIndex'             => 100,
	'overlayContent'     => true,
	'scrollStateEnabled' => true,
	'scrollThreshold'    => 70,
	'initialAppearance'  => array(
		'backgroundColor' => array( 'type' => 'transparent' ),
		'textColor'       => array( 'type' => 'custom', 'value' => '#334455' ),
	),
	'scrolledAppearance' => array(
		'backgroundColor'   => array( 'type' => 'preset', 'value' => 'base' ),
		'backgroundOpacity' => 90,
		'backdropBlur'      => 12,
	),
	'transitionEnabled'  => true,
);
$padding  = array(
	'zIndex'             => 100,
	'scrollStateEnabled' => true,
	'scrollThreshold'    => 150,
	'initialAppearance'  => array( 'paddingTop' => 30, 'paddingBottom' => 18 ),
	'scrolledAppearance' => array( 'paddingTop' => 0 ),
);
$shadow   = array(
	'positionType'       => 'fixed',
	'overlayContent'     => true,
	'zIndex'             => 100,
	'scrollStateEnabled' => true,
	'initialAppearance'  => array( 'shadow' => 'preset:natural' ),
);
$shadow_preset = 'od-hc-test' === get_stylesheet() ? 'header-test' : 'deep';
$cases    = array(
	'default'          => od_hc_fixture_wrapper( array(), $header ),
	'sticky'           => od_hc_fixture_wrapper( array( 'positionType' => 'sticky', 'zIndex' => 100 ), $header ),
	'fixed'            => od_hc_fixture_wrapper( array( 'positionType' => 'fixed', 'zIndex' => 100 ), $header ),
	'fixed-bottom'     => od_hc_fixture_wrapper( array( 'positionType' => 'fixed', 'placement' => 'bottom', 'offset' => '10px', 'zIndex' => 100 ), $header ),
	'absolute'         => od_hc_fixture_wrapper( array( 'positionType' => 'absolute', 'overlayContent' => true, 'zIndex' => 100 ), $header ),
	'absolute-reserve' => od_hc_fixture_wrapper( array( 'positionType' => 'absolute', 'zIndex' => 100 ), $header ),
	'scrolled'         => od_hc_fixture_wrapper( $scrolled, $header )
		. od_hc_fixture_wrapper(
			array( 'className' => 'od-hc-second', 'scrollStateEnabled' => true, 'scrollThreshold' => 150 ),
			'<!-- wp:paragraph --><p>Second controller</p><!-- /wp:paragraph -->',
			'od-hc-second'
		),
	'padding-fixed'    => od_hc_fixture_wrapper( array( 'positionType' => 'fixed' ) + $padding, $header ),
	'padding-sticky'   => od_hc_fixture_wrapper( array( 'positionType' => 'sticky' ) + $padding, $header ),
	'shadow'           => od_hc_fixture_wrapper( array( 'scrolledAppearance' => array( 'shadow' => 'preset:' . $shadow_preset ) ) + $shadow, $header ),
	'shadow-inherit'   => od_hc_fixture_wrapper( $shadow, $header ),
	'easing'           => od_hc_fixture_wrapper( array( 'transitionEasing' => 'ease-in-out' ) + $scrolled, $header ),
	'anchor-offset'    => od_hc_fixture_wrapper(
		array( 'positionType' => 'fixed', 'zIndex' => 100, 'overlayContent' => true, 'targetOffsetEnabled' => true ),
		$header
	) . od_hc_fixture_wrapper(
		array( 'positionType' => 'fixed', 'zIndex' => 101, 'overlayContent' => true, 'targetOffsetEnabled' => true, 'offset' => '20px' ),
		'<!-- wp:paragraph --><p style="margin:0;padding:30px 0">Second fixed header</p><!-- /wp:paragraph -->'
	) . '<!-- wp:spacer {"height":"250px"} --><div style="height:250px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->',
	'responsive'       => od_hc_fixture_wrapper(
		array(
			'positionType'       => 'fixed',
			'offset'             => '12px',
			'zIndex'             => 100,
			'responsivePosition' => array(
				'tablet' => array( 'position' => 'sticky', 'offset' => '2rem' ),
				'mobile' => array( 'position' => 'default' ),
			),
		),
		$header
	),
	'responsive-inherit' => od_hc_fixture_wrapper(
		array(
			'offset'             => '14px',
			'zIndex'             => 100,
			'overlayContent'     => true,
			'responsivePosition' => array( 'mobile' => array( 'position' => 'fixed' ) ),
			'initialAppearance'  => array( 'backgroundColor' => array( 'type' => 'custom', 'value' => '#aabbcc' ) ),
		),
		$header
	),
	'direction'       => od_hc_fixture_wrapper(
		array_merge( $scrolled, array( 'className' => 'od-hc-direction-fixed', 'hideOnScroll' => true ) ),
		$header,
		'od-hc-direction-fixed'
	) . od_hc_fixture_wrapper(
		array(
			'className'          => 'od-hc-direction-sticky',
			'positionType'       => 'sticky',
			'hideOnScroll'       => true,
			'responsivePosition' => array( 'mobile' => array( 'position' => 'default' ) ),
		),
		'<!-- wp:paragraph --><p>Sticky controller</p><!-- /wp:paragraph -->',
		'od-hc-direction-sticky'
	) . od_hc_fixture_wrapper(
		array( 'className' => 'od-hc-direction-passive', 'positionType' => 'fixed', 'placement' => 'bottom', 'overlayContent' => true ),
		'<!-- wp:paragraph --><p>Always visible controller</p><!-- /wp:paragraph -->',
		'od-hc-direction-passive'
	),
	'editor'           => $header,
	'unused'           => '',
);
foreach ( $cases as $scenario => $content ) {
	$slug = 'od-hc-' . $scenario;
	od_hc_fixture_post( 'page', $slug, '' );
	$body = $main;
	if ( 'anchor-offset' === $scenario ) {
		$body = str_replace(
			array( 'Jump to target</a>', '</main>' ),
			array(
				'Jump to target</a> <button type="button" id="focus-before">Before focus</button>',
				'<!-- wp:html --><button type="button" id="focus-target">Focus target</button><!-- /wp:html --></main>',
			),
			$body
		);
	}
	od_hc_fixture_post( 'wp_template', 'page-' . $slug, $content . $body );
}
