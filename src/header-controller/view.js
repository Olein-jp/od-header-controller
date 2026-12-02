import { watchScrollTargets } from './scroll-target';

const selector = '.wp-block-od-header-controller-header-controller';
const scrollHeaders = [];
const topHeaders = [];
const targetHeaders = [];
const adminBar = document.getElementById( 'wpadminbar' );
const observedHeaders = new Map();
const openMenuSelector =
	'.wp-block-navigation__responsive-container.is-menu-open';
let previousScrollY = Math.max( 0, window.scrollY );
let refreshScrollTarget;
const observer =
	typeof window.ResizeObserver === 'function'
		? new window.ResizeObserver( ( entries ) => {
				for ( const { target } of entries ) {
					if ( target === adminBar ) {
						refreshGeometry();
					} else if ( observedHeaders.has( target ) ) {
						const root = observedHeaders.get( target );
						if ( root.dataset.overlay === 'false' ) {
							updateHeight( root, target );
						}
						refreshScrollTarget?.();
					}
				}
			} )
		: null;

function setPixels( element, property, pixels ) {
	const value = `${ pixels }px`;
	if ( element.style.getPropertyValue( property ) !== value ) {
		element.style.setProperty( property, value );
	}
}

function updateHeight( root, positioner ) {
	setPixels(
		root,
		'--od-hc-header-height',
		positioner.getBoundingClientRect().height
	);
}

function updateScroll() {
	const y = window.scrollY;
	let layoutChanged = false;
	for ( const {
		root,
		threshold,
		positioner,
		changesPadding,
	} of scrollHeaders ) {
		const state = y > threshold ? 'scrolled' : 'initial';
		if ( state === root.dataset.scrollState ) {
			continue;
		}

		root.dataset.scrollState = state;
		if ( changesPadding ) {
			const positioned = root.hasAttribute( 'data-od-hc-ready' );
			const reservesSpace = root.dataset.overlay === 'false';
			if ( positioned && reservesSpace ) {
				updateHeight( root, positioner );
			}
			layoutChanged ||= ! positioned || reservesSpace;
		}
	}

	// 余白と予約領域を同じフレームで更新し、自動スクロール補正による状態の再切り替えを防ぐ。
	if ( layoutChanged && window.scrollY !== y ) {
		window.scrollTo( { top: y, behavior: 'instant' } );
	}

	if ( topHeaders.length ) {
		const visibleBottom = Math.max(
			0,
			adminBar.getBoundingClientRect().bottom
		);
		for ( const { root, positioner } of topHeaders ) {
			if ( root.dataset.position !== 'absolute' ) {
				setPixels( positioner, '--od-hc-admin-offset', visibleBottom );
			}
		}
	}
}

function updateScrollDirection() {
	const y = Math.max( 0, window.scrollY );
	if ( y === previousScrollY ) {
		return;
	}
	const scrollingDown = y > previousScrollY;
	previousScrollY = y;

	for ( const { root } of directionHeaders ) {
		if ( root.hasAttribute( 'data-od-hc-direction-active' ) ) {
			const hide =
				scrollingDown &&
				y > 0 &&
				! root.contains( root.ownerDocument.activeElement ) &&
				! root.querySelector( openMenuSelector );
			root.toggleAttribute( 'data-od-hc-direction-hidden', hide );
		}
	}
}

function refreshGeometry() {
	updateScroll();
	for ( const { root, positioner } of topHeaders ) {
		if ( root.dataset.position === 'absolute' ) {
			const adminRect = adminBar.getBoundingClientRect();
			const adminBottom =
				window.getComputedStyle( adminBar ).position === 'fixed'
					? adminRect.bottom
					: adminRect.bottom + window.scrollY;
			const origin =
				positioner.getBoundingClientRect().top +
				window.scrollY -
				parseFloat( window.getComputedStyle( positioner ).top );
			setPixels(
				positioner,
				'--od-hc-admin-offset',
				Math.max( 0, adminBottom - origin )
			);
		}
	}

	for ( const [ positioner, root ] of observedHeaders ) {
		if ( root.dataset.overlay === 'false' ) {
			updateHeight( root, positioner );
		}
	}
	refreshScrollTarget?.();
}

const headers = Array.from( document.querySelectorAll( selector ), ( root ) => {
	const { position, odHcThreshold } = root.dataset;
	const positioner = root.querySelector( ':scope > .od-hc-positioner' );
	if ( odHcThreshold !== undefined ) {
		const changesPadding = [ 'top', 'bottom' ].some( ( edge ) => {
			const scrolled = root.style.getPropertyValue(
				`--od-hc-scrolled-padding-${ edge }`
			);
			return (
				scrolled &&
				scrolled !==
					root.style.getPropertyValue(
						`--od-hc-initial-padding-${ edge }`
					)
			);
		} );
		scrollHeaders.push( {
			root,
			positioner,
			changesPadding,
			threshold: Number( odHcThreshold ),
		} );
	}
	return {
		root,
		positioner,
		basePosition: position,
		baseOffset: root.style.getPropertyValue( '--od-hc-offset' ),
		responsive: root.hasAttribute( 'data-od-hc-responsive' ),
		adjustsTargets: root.hasAttribute( 'data-od-hc-target-offset' ),
	};
} );

const directionHeaders = headers.filter( ( { root } ) =>
	root.hasAttribute( 'data-od-hc-hide-on-scroll' )
);
for ( const { root } of directionHeaders ) {
	root.addEventListener( 'focusin', () => {
		root.removeAttribute( 'data-od-hc-direction-hidden' );
	} );
}

const hasResponsiveHeaders = headers.some( ( header ) => header.responsive );
const mobile = hasResponsiveHeaders
	? window.matchMedia( '(max-width: 600px)' )
	: null;
const tablet = hasResponsiveHeaders
	? window.matchMedia( '(max-width: 782px)' )
	: null;
let currentViewport;

function applyViewport(
	{ root, positioner, basePosition, baseOffset },
	viewport
) {
	const overridePosition = root.getAttribute(
		`data-od-hc-${ viewport }-position`
	);
	const overrideOffset = root.getAttribute(
		`data-od-hc-${ viewport }-offset`
	);
	const position = overridePosition ?? basePosition;
	const positioned = position === 'fixed' || position === 'absolute';
	const { odHcPlacement, odHcOverlay } = root.dataset;

	root.dataset.position = position;
	if ( position === 'default' ) {
		delete root.dataset.placement;
	} else {
		root.dataset.placement = odHcPlacement;
	}
	if ( positioned ) {
		root.dataset.overlay = odHcOverlay;
	} else {
		delete root.dataset.overlay;
	}
	root.style.setProperty( '--od-hc-offset', overrideOffset ?? baseOffset );
	root.style.removeProperty( '--od-hc-admin-offset' );
	root.classList.toggle( 'od-hc-appearance', ! positioned );
	positioner?.style.removeProperty( '--od-hc-admin-offset' );
	positioner?.classList.toggle( 'od-hc-appearance', positioned );
}

function refreshViewport() {
	const largerViewport = tablet?.matches ? 'tablet' : 'desktop';
	const viewport = mobile?.matches ? 'mobile' : largerViewport;
	if ( currentViewport !== viewport ) {
		currentViewport = viewport;
		topHeaders.length = 0;
		targetHeaders.length = 0;

		for ( const header of headers ) {
			const { root, positioner, responsive, adjustsTargets } = header;
			if ( responsive ) {
				applyViewport( header, viewport );
			}

			const { position, placement, overlay } = root.dataset;
			const outOfFlow = position === 'fixed' || position === 'absolute';
			const ready = Boolean(
				positioner && outOfFlow && ( overlay === 'true' || observer )
			);
			const reservesSpace = ready && overlay === 'false';
			const adjusts =
				ready &&
				adjustsTargets &&
				position === 'fixed' &&
				placement === 'top';

			if ( root.hasAttribute( 'data-od-hc-hide-on-scroll' ) ) {
				const active =
					position === 'sticky' || ( position === 'fixed' && ready );
				root.toggleAttribute( 'data-od-hc-direction-active', active );
				if ( ! active ) {
					root.removeAttribute( 'data-od-hc-direction-hidden' );
				}
			}

			root.toggleAttribute( 'data-od-hc-ready', ready );
			if ( ! reservesSpace ) {
				root.style.removeProperty( '--od-hc-header-height' );
			}

			if ( observer && ( reservesSpace || adjusts ) ) {
				if ( ! observedHeaders.has( positioner ) ) {
					observedHeaders.set( positioner, root );
					observer.observe( positioner, { box: 'border-box' } );
				}
			} else if ( observedHeaders.delete( positioner ) ) {
				observer.unobserve( positioner );
			}

			if ( adjusts ) {
				targetHeaders.push( positioner );
			}
			if (
				adminBar &&
				placement === 'top' &&
				( position === 'sticky' || ready )
			) {
				topHeaders.push( {
					root,
					positioner: outOfFlow ? positioner : root,
				} );
			}
		}
	}
	refreshGeometry();
}

if ( headers.some( ( header ) => header.adjustsTargets ) ) {
	refreshScrollTarget = watchScrollTargets( targetHeaders, selector );
}

refreshViewport();
mobile?.addEventListener( 'change', refreshViewport );
tablet?.addEventListener( 'change', refreshViewport );

const watchesAdminBar =
	adminBar && ( topHeaders.length || hasResponsiveHeaders );
if ( watchesAdminBar ) {
	observer?.observe( adminBar );
}
if ( watchesAdminBar || refreshScrollTarget ) {
	window.addEventListener( 'resize', refreshGeometry );
}

if ( scrollHeaders.length || watchesAdminBar || directionHeaders.length ) {
	let frame;
	window.addEventListener(
		'scroll',
		() => {
			if ( frame === undefined ) {
				frame = window.requestAnimationFrame( () => {
					frame = undefined;
					updateScroll();
					if ( directionHeaders.length ) {
						updateScrollDirection();
					}
				} );
			}
		},
		{ passive: true }
	);
}

window.addEventListener( 'pageshow', () => {
	previousScrollY = Math.max( 0, window.scrollY );
	for ( const { root } of directionHeaders ) {
		root.removeAttribute( 'data-od-hc-direction-hidden' );
	}
	refreshViewport();
} );
