import { watchScrollTargets } from './scroll-target';

const selector = '.wp-block-od-header-controller-header-controller';
const scrollHeaders = [];
const topHeaders = [];
const adminBar = document.getElementById( 'wpadminbar' );
const observedHeaders = new Map();
const targetHeaders = [];
let refreshScrollTarget;
const observer =
	typeof window.ResizeObserver === 'function'
		? new window.ResizeObserver( ( entries ) => {
				for ( const { target } of entries ) {
					if ( target === adminBar ) {
						refreshGeometry();
					} else {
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
	for ( const { root, threshold } of scrollHeaders ) {
		const state = y > threshold ? 'scrolled' : 'initial';
		if ( state !== root.dataset.scrollState ) {
			root.dataset.scrollState = state;
		}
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

for ( const root of document.querySelectorAll( selector ) ) {
	const { position, placement, overlay, odHcThreshold } = root.dataset;
	if ( odHcThreshold !== undefined ) {
		scrollHeaders.push( { root, threshold: Number( odHcThreshold ) } );
	}

	const positioner = root.querySelector( ':scope > .od-hc-positioner' );
	if ( positioner && ( overlay === 'true' || observer ) ) {
		root.setAttribute( 'data-od-hc-ready', '' );

		const adjustsTargets =
			position === 'fixed' &&
			placement === 'top' &&
			root.hasAttribute( 'data-od-hc-target-offset' );
		if ( adjustsTargets ) {
			targetHeaders.push( positioner );
		}
		if ( observer && ( overlay === 'false' || adjustsTargets ) ) {
			observedHeaders.set( positioner, root );
			observer.observe( positioner, { box: 'border-box' } );
		}
	}

	if (
		adminBar &&
		placement === 'top' &&
		( position === 'sticky' || root.hasAttribute( 'data-od-hc-ready' ) )
	) {
		topHeaders.push( { root, positioner: positioner ?? root } );
	}
}

if ( targetHeaders.length ) {
	refreshScrollTarget = watchScrollTargets( targetHeaders, selector );
}

refreshGeometry();

if ( topHeaders.length ) {
	observer?.observe( adminBar );
}
if ( topHeaders.length || targetHeaders.length ) {
	window.addEventListener( 'resize', refreshGeometry );
}

if ( scrollHeaders.length || topHeaders.length ) {
	let frame;
	window.addEventListener(
		'scroll',
		() => {
			if ( frame === undefined ) {
				frame = window.requestAnimationFrame( () => {
					frame = undefined;
					updateScroll();
				} );
			}
		},
		{ passive: true }
	);
}

window.addEventListener( 'pageshow', refreshGeometry );
