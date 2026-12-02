<?php
/**
 * Plugin Name: OD Header Controller
 * Plugin URI: https://github.com/Olein-jp/od-header-controller
 * Description: A foundation for controlling the site header.
 * Version: 0.0.0
 * Requires at least: 5.9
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

use Inc2734\WP_GitHub_Plugin_Updater\Bootstrap;

defined( 'ABSPATH' ) || exit;

add_action( 'init', __NAMESPACE__ . '\\init' );

/**
 * 翻訳の読み込み先を登録し、GitHub Releases からの更新を有効にする。
 */
function init() {
	load_plugin_textdomain( 'od-header-controller', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );

	$autoload = __DIR__ . '/vendor/autoload.php';
	if ( ! is_readable( $autoload ) ) {
		return;
	}

	require_once $autoload;

	new Bootstrap( plugin_basename( __FILE__ ), 'Olein-jp', 'od-header-controller' );
}
