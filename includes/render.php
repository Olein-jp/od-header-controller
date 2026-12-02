<?php
/**
 * 保存済みのラッパーにフロントエンド用の振る舞いを付ける。
 *
 * @package OD_Header_Controller
 */

namespace OD_Header_Controller;

/**
 * CSS に使用可能な色へ変換する。
 *
 * @param mixed $color 保存されている色.
 * @param bool  $allow_transparent 明示的な透明色を許可するか.
 * @return string|null
 */
function color_value( $color, $allow_transparent ) {
	if ( ! is_array( $color ) ) {
		return null;
	}
	$type  = $color['type'] ?? null;
	$value = $color['value'] ?? null;

	if ( 'transparent' === $type && $allow_transparent ) {
		return 'transparent';
	}
	if ( ! is_string( $value ) ) {
		return null;
	}
	if ( 'preset' === $type && preg_match( '/\A[a-z0-9_-]+\z/', $value ) ) {
		return 'var(--wp--preset--color--' . $value . ')';
	}

	return 'custom' === $type ? sanitize_hex_color( $value ) : null;
}

/**
 * 許可範囲内の整数を取り出す。
 *
 * @param mixed $value 検証対象.
 * @param int   $max 上限.
 * @param int   $min 下限.
 * @return int|null
 */
function bounded_integer( $value, $max, $min = 0 ) {
	return is_int( $value ) && $value >= $min && $value <= $max ? $value : null;
}

/**
 * 外観設定を CSS 変数名と値の組へ変換する。
 *
 * @param array $appearance 保存されている設定.
 * @return array
 */
function appearance_values( $appearance ) {
	$opacity = bounded_integer( $appearance['backgroundOpacity'] ?? null, 100 );
	$blur    = bounded_integer( $appearance['backdropBlur'] ?? null, 40 );

	return array_filter(
		array(
			'background-color'   => color_value( $appearance['backgroundColor'] ?? null, true ),
			'background-opacity' => null === $opacity ? null : $opacity . '%',
			'color'              => color_value( $appearance['textColor'] ?? null, false ),
			'backdrop-blur'      => null === $blur ? null : $blur . 'px',
		),
		static function ( $value ) {
			return null !== $value && '' !== $value;
		}
	);
}

/**
 * 指定された設定を保存済み HTML のルートに付与する。
 *
 * @param array  $attributes ブロック属性.
 * @param string $content コアが内部ブロックをレンダリングした後の HTML.
 * @return string
 */
function render_header( $attributes, $content ) {
	$root = new \WP_HTML_Tag_Processor( $content );
	if ( ! $root->next_tag( 'DIV' ) || ! $root->has_class( 'wp-block-od-header-controller-header-controller' ) ) {
		return $content;
	}

	$position = $attributes['positionType'] ?? 'default';
	if ( ! in_array( $position, array( 'default', 'sticky', 'fixed', 'absolute' ), true ) ) {
		$position = 'default';
	}
	$root->set_attribute( 'data-position', $position );
	$variables  = array();
	$positioned = in_array( $position, array( 'fixed', 'absolute' ), true );

	if ( 'default' !== $position ) {
		$placement = 'bottom' === ( $attributes['placement'] ?? null ) ? 'bottom' : 'top';
		$root->set_attribute( 'data-placement', $placement );

		$offset = $attributes['offset'] ?? '0px';
		if ( is_string( $offset ) && preg_match( '/\A-?(?:\d{1,6}(?:\.\d{1,4})?|\.\d{1,4})(?:px|rem|em)\z/', $offset ) ) {
			$variables['offset'] = $offset;
		}
		$z_index = bounded_integer( $attributes['zIndex'] ?? null, 2147483647, -2147483648 );
		if ( null !== $z_index ) {
			$variables['z-index'] = $z_index;
		}
	}

	if ( $positioned ) {
		$root->set_attribute( 'data-overlay', true === ( $attributes['overlayContent'] ?? false ) ? 'true' : 'false' );
	}

	if ( true === ( $attributes['targetOffsetEnabled'] ?? false ) ) {
		$root->set_attribute( 'data-od-hc-target-offset', true );
	}

	$initial        = appearance_values( $attributes['initialAppearance'] ?? array() );
	$scrolled       = array();
	$scroll_enabled = true === ( $attributes['scrollStateEnabled'] ?? false );
	if ( $scroll_enabled ) {
		$scrolled  = appearance_values( $attributes['scrolledAppearance'] ?? array() );
		$threshold = bounded_integer( $attributes['scrollThreshold'] ?? null, 1000 ) ?? 50;
		$root->set_attribute( 'data-scroll-state', 'initial' );
		$root->set_attribute( 'data-od-hc-threshold', (string) $threshold );

		if ( true === ( $attributes['transitionEnabled'] ?? false ) ) {
			$duration                         = bounded_integer( $attributes['transitionDuration'] ?? null, 2000 ) ?? 300;
			$variables['transition-duration'] = $duration . 'ms';
			$root->set_attribute( 'data-od-hc-transition', true );
		}
	}

	foreach ( array(
		'initial'  => $initial,
		'scrolled' => $scrolled,
	) as $state => $values ) {
		foreach ( $values as $name => $value ) {
			$variables[ $state . '-' . $name ] = $value;
		}
	}
	foreach ( array(
		'initial'  => $initial,
		'scrolled' => $scrolled + $initial,
	) as $state => $values ) {
		$properties = array_intersect( array( 'background-color', 'color' ), array_keys( $values ) );
		if ( $properties && ( 'initial' === $state || $scroll_enabled ) ) {
			$root->set_attribute( 'data-od-hc-' . $state, implode( ' ', $properties ) );
		}
	}

	if ( '0px' !== ( $initial['backdrop-blur'] ?? '0px' ) || '0px' !== ( $scrolled['backdrop-blur'] ?? '0px' ) ) {
		$root->set_attribute( 'data-od-hc-blur', true );
	}

	if ( $variables ) {
		$style = (string) $root->get_attribute( 'style' );
		foreach ( $variables as $name => $value ) {
			$style = rtrim( $style, "; \t\n\r" ) . ';--od-hc-' . $name . ':' . $value;
		}
		$root->set_attribute( 'style', ltrim( $style, ';' ) );
	}

	if ( ! $positioned ) {
		$root->add_class( 'od-hc-appearance' );
		return $root->get_updated_html();
	}

	// 保存時の単一 div は維持し、領域確保が必要な配置のみに内側要素を付ける.
	$wrapped = preg_replace(
		'/\A(\s*<div\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>)(.*)(<\/div>\s*)\z/is',
		'$1<div class="od-hc-positioner od-hc-appearance">$2</div>$3',
		$root->get_updated_html(),
		1
	);
	return $wrapped ?? $root->get_updated_html();
}
