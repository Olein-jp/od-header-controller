<?php
/**
 * wp-env のテスト環境で保存・レンダリング・無効化を検証する。
 *
 * @package OD_Header_Controller
 */

$block_name = 'od-header-controller/header-controller';
$registry   = WP_Block_Type_Registry::get_instance();

function od_hc_assert( $condition, $message ) {
	if ( ! $condition ) {
		throw new RuntimeException( $message ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- テスト失敗時のメッセージ。
	}
}

od_hc_assert( $registry->is_registered( $block_name ), 'ブロック未登録' );

$theme = get_stylesheet();
$part  = wp_insert_post(
	array(
		'post_type'    => 'wp_template_part',
		'post_name'    => 'od-hc-compatibility',
		'post_status'  => 'publish',
		'post_content' => '<!-- wp:site-logo /--><!-- wp:navigation {"overlayMenu":"always"} --><!-- wp:navigation-link {"label":"OD HC Menu","url":"/"} /--><!-- /wp:navigation -->',
	)
);
wp_set_object_terms( $part, $theme, 'wp_theme' );

$plugin_file = 'od-header-controller/od-header-controller.php';
$old_logo    = get_option( 'site_logo' );
$upload      = wp_upload_bits(
	'od-hc-test-logo.png',
	null,
	file_get_contents( ABSPATH . WPINC . '/images/w-logo-blue.png' )
);
od_hc_assert( ! $upload['error'], 'テスト用ロゴを保存できない' );
$logo = wp_insert_attachment(
	array(
		'guid'           => $upload['url'],
		'post_mime_type' => 'image/png',
		'post_title'     => 'OD HC test logo',
	),
	$upload['file']
);
list( $width, $height ) = wp_getimagesize( $upload['file'] );
wp_update_attachment_metadata( $logo, array( 'width' => $width, 'height' => $height ) );
update_option( 'site_logo', $logo );

$children = '<!-- wp:template-part {"slug":"od-hc-compatibility","tagName":"header"} /-->';
$saved    = '<!-- wp:' . $block_name . ' {"positionType":"fixed","zIndex":100} --><div id="od-test" class="wp-block-od-header-controller-header-controller extra">' . $children . '</div><!-- /wp:' . $block_name . ' -->';

try {
	foreach ( array( true, false, true ) as $active ) {
		if ( $active && ! $registry->is_registered( $block_name ) ) {
			activate_plugin( $plugin_file );
			OD_Header_Controller\register_block();
		} elseif ( ! $active ) {
			deactivate_plugins( $plugin_file );
			$registry->unregister( $block_name );
		}

		$html = do_blocks( $saved );
		od_hc_assert( 1 === substr_count( $html, 'id="od-test"' ), 'アンカーが重複または消失した' );
		od_hc_assert( str_contains( $html, '<header' ), 'テンプレートパーツが消失した' );
		od_hc_assert( str_contains( $html, $upload['url'] ), 'サイトロゴが消失した' );
		od_hc_assert( $active === str_contains( $html, 'data-position="fixed"' ), '配置設定が有効化の状態と一致しない' );
		od_hc_assert( 1 === substr_count( $html, '>OD HC Menu<' ), 'ナビゲーションが重複または消失した' );
	}
} finally {
	if ( ! is_plugin_active( $plugin_file ) ) {
		activate_plugin( $plugin_file );
	}
	if ( false === $old_logo ) {
		delete_option( 'site_logo' );
	} else {
		update_option( 'site_logo', $old_logo );
	}
	wp_delete_attachment( $logo, true );
	wp_delete_post( $part, true );
}

$invalid = do_blocks(
	'<!-- wp:' . $block_name . ' {"positionType":"fixed","offset":"larger","initialAppearance":{"backgroundColor":{"type":"preset","value":"base blue"},"backgroundOpacity":101,"backdropBlur":-1}} -->'
	. '<div class="wp-block-od-header-controller-header-controller"></div><!-- /wp:' . $block_name . ' -->'
);
od_hc_assert( ! str_contains( $invalid, 'style=' ), '範囲外の属性がスタイルに出力された' );
