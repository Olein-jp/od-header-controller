<?php
/**
 * Plugin Name: OD Header Controller
 * Plugin URI: https://github.com/Olein-jp/od-header-controller
 * Description: Control the position and scroll appearance of an existing site header.
 * Version: 0.2.0
 * Requires at least: 7.1
 * Requires PHP: 7.4
 * Author: Koji Kuno
 * Author URI: https://olein-design.com
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: od-header-controller
 * Domain Path: /languages
 * Update URI: https://github.com/Olein-jp/od-header-controller
 *
 * @package OD_Header_Controller
 */

namespace OD_Header_Controller;

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/includes/render.php';

add_action( 'init', __NAMESPACE__ . '\\register_block' );

/**
 * ブロックと翻訳の読み込み先を登録する。
 */
function register_block() {
	load_plugin_textdomain( 'od-header-controller', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );

	$block_path = __DIR__ . '/build/header-controller';
	if ( ! is_readable( $block_path . '/block.json' ) ) {
		return;
	}

	$block = register_block_type(
		$block_path,
		array( 'render_callback' => __NAMESPACE__ . '\\render_header' )
	);
	if ( $block ) {
		wp_set_script_translations( $block->editor_script_handles[0], 'od-header-controller', __DIR__ . '/languages' );
	}
}
